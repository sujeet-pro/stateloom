import type {
  PersistOptions,
  PersistMiddleware,
  PersistMiddlewareAPI,
  PersistSetFn,
  PersistEnvelope,
  PersistError,
} from './types.js';
import { PERSIST_ERROR_CODE } from './types.js';
import { memoryStorage } from './storage-adapters.js';

/** Shallow merge persisted state into current state. */
function defaultMerge<T>(persisted: Partial<T>, current: T): T {
  // SAFETY: Spreading current (T) and persisted (Partial<T>) produces T structurally,
  // but the spread expression is typed as T & Partial<T> which TS doesn't collapse to T.
  return { ...current, ...persisted } as T;
}

/** Serialize an envelope to JSON. */
function defaultSerialize<T>(envelope: PersistEnvelope<T>): string {
  return JSON.stringify(envelope);
}

/** Deserialize a JSON string to an envelope. */
function defaultDeserialize<T>(value: string): PersistEnvelope<T> {
  // SAFETY: JSON.parse returns `any`. The serialized value was produced by defaultSerialize
  // which writes a PersistEnvelope<T>. Malformed input is caught by the caller.
  return JSON.parse(value) as PersistEnvelope<T>;
}

/**
 * Create a persist middleware that saves and restores store state to storage.
 *
 * Returns an object that satisfies the `Middleware<T>` contract from
 * `@stateloom/store` (structural typing) plus extended methods for
 * controlling hydration and storage.
 *
 * @param options - Persistence configuration including storage key, adapter, and options.
 * @returns A `PersistMiddleware<T>` with middleware hooks and persistence control methods.
 *
 * @example Basic usage
 * ```typescript
 * import { persist, localStorageBackend } from '@stateloom/persist';
 * import { createStore } from '@stateloom/store';
 *
 * const persistMw = persist<{ count: number }>({
 *   key: 'counter',
 *   storage: localStorageBackend(),
 * });
 *
 * const store = createStore(
 *   (set) => ({ count: 0, inc: () => set((s) => ({ count: s.count + 1 })) }),
 *   { middleware: [persistMw] },
 * );
 * ```
 *
 * @example With partialize and migration
 * ```typescript
 * const persistMw = persist<AppState>({
 *   key: 'app',
 *   storage: localStorageBackend(),
 *   partialize: (s) => ({ theme: s.theme, locale: s.locale }),
 *   version: 2,
 *   migrate: (persisted, version) => {
 *     if (version < 2) return { ...persisted, locale: 'en' };
 *     return persisted;
 *   },
 * });
 * ```
 *
 * @remarks
 * - For synchronous storage adapters (localStorage, sessionStorage), hydration
 *   happens synchronously within the `init` hook — the store has persisted state
 *   immediately after initialization.
 * - For asynchronous storage adapters (IndexedDB), `init` starts the read and
 *   returns. The store state is updated when the Promise resolves.
 * - All storage and serialization errors are caught. The store always continues
 *   working with in-memory state. Errors are reported via the `onError` callback.
 * - The extra methods (`rehydrate`, `hasHydrated`, `onHydrate`, `clearStorage`)
 *   are ignored by the store's middleware pipeline.
 */
export function persist<T>(options: PersistOptions<T>): PersistMiddleware<T> {
  const {
    key,
    storage = memoryStorage(),
    partialize,
    merge = defaultMerge,
    version = 0,
    migrate,
    serialize = defaultSerialize,
    deserialize = defaultDeserialize,
    onError,
    skipHydration = false,
  } = options;

  // --- Closed-over mutable state ---
  let api: PersistMiddlewareAPI<T> | undefined;
  let isHydrated = false;
  let isDestroyed = false;
  const hydrateCallbacks = new Set<(state: T) => void>();

  /** Report an error via the onError callback. */
  function reportError(code: PersistError['code'], message: string, cause?: unknown): void {
    onError?.({ code, message, cause });
  }

  /** Mark hydration as complete and fire registered callbacks. */
  function finishHydration(): void {
    if (isDestroyed) return;
    isHydrated = true;
    if (api === undefined) return;
    const state = api.getState();
    for (const cb of hydrateCallbacks) {
      cb(state);
    }
  }

  /** Apply persisted state to the store via the merge function. */
  function applyState(persisted: Partial<T>): void {
    if (api === undefined || isDestroyed) return;
    const current = api.getState();
    const merged = merge(persisted, current);
    api.setState(merged);
    finishHydration();
  }

  /** Process a raw value read from storage. */
  function handleStorageValue(raw: string | null): void {
    if (api === undefined || isDestroyed) return;

    if (raw === null || raw === '') {
      finishHydration();
      return;
    }

    let envelope: PersistEnvelope<Partial<T>>;
    try {
      envelope = deserialize(raw);
    } catch (err: unknown) {
      reportError(
        PERSIST_ERROR_CODE.DeserializationFailed,
        `Failed to deserialize persisted state for key "${key}"`,
        err,
      );
      finishHydration();
      return;
    }

    const persistedVersion = typeof envelope.version === 'number' ? envelope.version : 0;

    if (persistedVersion !== version && migrate !== undefined) {
      let migrationResult: Partial<T> | Promise<Partial<T>>;
      try {
        migrationResult = migrate(envelope.state, persistedVersion);
      } catch (err: unknown) {
        reportError(
          PERSIST_ERROR_CODE.MigrationFailed,
          `Migration failed for key "${key}" from version ${String(persistedVersion)} to ${String(version)}`,
          err,
        );
        finishHydration();
        return;
      }

      if (migrationResult instanceof Promise) {
        migrationResult.then(
          (migrated) => {
            applyState(migrated);
          },
          (err: unknown) => {
            reportError(
              PERSIST_ERROR_CODE.MigrationFailed,
              `Async migration failed for key "${key}" from version ${String(persistedVersion)} to ${String(version)}`,
              err,
            );
            finishHydration();
          },
        );
        return;
      }

      applyState(migrationResult);
      return;
    }

    if (persistedVersion !== version) {
      finishHydration();
      return;
    }

    applyState(envelope.state);
  }

  /** Read from storage and initiate hydration. */
  function performHydration(): void {
    if (api === undefined || isDestroyed) return;

    let result: string | null | Promise<string | null>;
    try {
      result = storage.getItem(key);
    } catch (err: unknown) {
      reportError(
        PERSIST_ERROR_CODE.StorageReadFailed,
        `Failed to read from storage for key "${key}"`,
        err,
      );
      finishHydration();
      return;
    }

    if (result instanceof Promise) {
      result.then(
        (raw) => {
          handleStorageValue(raw);
        },
        (err: unknown) => {
          reportError(
            PERSIST_ERROR_CODE.StorageReadFailed,
            `Async storage read failed for key "${key}"`,
            err,
          );
          finishHydration();
        },
      );
    } else {
      handleStorageValue(result);
    }
  }

  /** Persist the current state to storage. */
  function persistState(): void {
    if (api === undefined || isDestroyed) return;

    const state = api.getState();
    const toPersist: Partial<T> = partialize !== undefined ? partialize(state) : state;
    const envelope: PersistEnvelope<Partial<T>> = {
      state: toPersist,
      version,
    };

    let serialized: string;
    try {
      serialized = serialize(envelope);
    } catch (err: unknown) {
      reportError(
        PERSIST_ERROR_CODE.SerializationFailed,
        `Failed to serialize state for key "${key}"`,
        err,
      );
      return;
    }

    try {
      const writeResult = storage.setItem(key, serialized);
      if (writeResult instanceof Promise) {
        writeResult.catch((err: unknown) => {
          reportError(
            PERSIST_ERROR_CODE.StorageWriteFailed,
            `Async storage write failed for key "${key}"`,
            err,
          );
        });
      }
    } catch (err: unknown) {
      reportError(
        PERSIST_ERROR_CODE.StorageWriteFailed,
        `Failed to write to storage for key "${key}"`,
        err,
      );
    }
  }

  // --- Build the middleware object ---

  const middleware: PersistMiddleware<T> = {
    name: 'persist',

    init(middlewareApi: PersistMiddlewareAPI<T>): void {
      api = middlewareApi;
      if (!skipHydration) {
        performHydration();
      }
    },

    onSet(_api: PersistMiddlewareAPI<T>, next: PersistSetFn<T>, partial: Partial<T>): void {
      next(partial);
      persistState();
    },

    onDestroy(): void {
      isDestroyed = true;
      hydrateCallbacks.clear();
      api = undefined;
    },

    rehydrate(): Promise<void> {
      if (isDestroyed || api === undefined) return Promise.resolve();
      isHydrated = false;
      return new Promise<void>((resolve) => {
        const unsub = middleware.onHydrate(() => {
          unsub();
          resolve();
        });
        performHydration();
      });
    },

    hasHydrated(): boolean {
      return isHydrated;
    },

    onHydrate(callback: (state: T) => void): () => void {
      hydrateCallbacks.add(callback);
      if (isHydrated) {
        queueMicrotask(() => {
          if (api !== undefined && hydrateCallbacks.has(callback)) {
            callback(api.getState());
          }
        });
      }
      return () => {
        hydrateCallbacks.delete(callback);
      };
    },

    clearStorage(): Promise<void> {
      return Promise.resolve(storage.removeItem(key));
    },
  };

  return middleware;
}
