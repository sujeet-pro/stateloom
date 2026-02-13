/**
 * Synchronous or asynchronous storage adapter contract.
 *
 * Implementations can be either synchronous (localStorage, sessionStorage)
 * or asynchronous (IndexedDB, remote). The persist middleware detects
 * which variant is in use via `instanceof Promise` on the return value
 * of `getItem`.
 *
 * @example Sync adapter
 * ```typescript
 * const adapter: StorageAdapter = {
 *   getItem: (key) => localStorage.getItem(key),
 *   setItem: (key, value) => localStorage.setItem(key, value),
 *   removeItem: (key) => localStorage.removeItem(key),
 * };
 * ```
 *
 * @example Async adapter
 * ```typescript
 * const adapter: StorageAdapter = {
 *   getItem: async (key) => await db.get(key),
 *   setItem: async (key, value) => { await db.set(key, value); },
 *   removeItem: async (key) => { await db.delete(key); },
 * };
 * ```
 */
export type StorageAdapter = {
  /**
   * Read a value from storage.
   *
   * @param key - The storage key.
   * @returns The stored string, or `null` if not found. May be a Promise for async adapters.
   */
  getItem(key: string): string | null | Promise<string | null>;

  /**
   * Write a value to storage.
   *
   * @param key - The storage key.
   * @param value - The serialized string to store.
   */
  setItem(key: string, value: string): void | Promise<void>;

  /**
   * Remove a value from storage.
   *
   * @param key - The storage key to remove.
   */
  removeItem(key: string): void | Promise<void>;
};

/**
 * Extended memory storage adapter with a `clear` method.
 *
 * @see {@link StorageAdapter} for the base contract
 */
export type MemoryStorageAdapter = {
  /** Remove all entries from the in-memory store. */
  clear(): void;
} & StorageAdapter;

/**
 * Envelope wrapping persisted state with version metadata.
 *
 * @typeParam T - The (possibly partialized) state type.
 */
export type PersistEnvelope<T> = {
  /** The persisted state data. */
  readonly state: T;
  /** Schema version for migration support. */
  readonly version: number;
};

/**
 * Error codes emitted by the persist middleware.
 *
 * @example
 * ```typescript
 * import { PERSIST_ERROR_CODE } from '@stateloom/persist';
 *
 * if (error.code === PERSIST_ERROR_CODE.StorageReadFailed) {
 *   console.warn('Storage unavailable, using in-memory state');
 * }
 * ```
 */
export const PERSIST_ERROR_CODE = {
  StorageReadFailed: 'StorageReadFailed',
  StorageWriteFailed: 'StorageWriteFailed',
  SerializationFailed: 'SerializationFailed',
  DeserializationFailed: 'DeserializationFailed',
  MigrationFailed: 'MigrationFailed',
} as const;

/**
 * Union of all persist error code strings.
 */
export type PersistErrorCode = (typeof PERSIST_ERROR_CODE)[keyof typeof PERSIST_ERROR_CODE];

/**
 * Error descriptor emitted via the `onError` callback.
 *
 * @example
 * ```typescript
 * const middleware = persist({
 *   key: 'app',
 *   onError: (err: PersistError) => {
 *     console.error(`[${err.code}] ${err.message}`, err.cause);
 *   },
 * });
 * ```
 */
export type PersistError = {
  /** Machine-readable error code. */
  readonly code: PersistErrorCode;
  /** Human-readable error message. */
  readonly message: string;
  /** Original error, if available. */
  readonly cause?: unknown;
};

/**
 * Listener callback for store state changes.
 *
 * Structural match for `Listener<T>` from `@stateloom/store`.
 *
 * @typeParam T - The store state type.
 */
export type PersistListener<T> = (state: T, prevState: T) => void;

/**
 * Store API surface exposed to middleware hooks.
 *
 * Structural match for `MiddlewareAPI<T>` from `@stateloom/store`.
 * TypeScript structural typing ensures this is compatible without
 * requiring a runtime import of the store package.
 *
 * @typeParam T - The store state type.
 */
export type PersistMiddlewareAPI<T> = {
  /** Read the current store state. */
  getState(): T;

  /** Update the store state via the full middleware chain. */
  setState(partial: Partial<T> | ((state: T) => Partial<T>)): void;

  /** Read the original state returned by the creator function. */
  getInitialState(): T;

  /** Subscribe to state changes. */
  subscribe(listener: PersistListener<T>): () => void;
};

/**
 * Internal set function used within the middleware chain.
 *
 * Structural match for `SetFn<T>` from `@stateloom/store`.
 *
 * @typeParam T - The store state type.
 */
export type PersistSetFn<T> = (partial: Partial<T>) => void;

/**
 * Configuration options for the persist middleware.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * const options: PersistOptions<AppState> = {
 *   key: 'app-state',
 *   storage: localStorageBackend(),
 *   partialize: (s) => ({ theme: s.theme, locale: s.locale }),
 *   version: 2,
 *   migrate: (persisted, version) => {
 *     if (version < 2) return { ...persisted, locale: 'en' };
 *     return persisted;
 *   },
 * };
 * ```
 */
export type PersistOptions<T> = {
  /** Unique key identifying this store in storage. */
  readonly key: string;

  /** Storage backend. Defaults to `memoryStorage()`. */
  readonly storage?: StorageAdapter;

  /**
   * Extract a subset of state to persist. By default, the entire state is persisted.
   *
   * @param state - The current store state.
   * @returns The partial state to persist.
   */
  readonly partialize?: (state: T) => Partial<T>;

  /**
   * Merge persisted state with current state. Defaults to shallow merge.
   *
   * @param persisted - The persisted partial state.
   * @param current - The current store state.
   * @returns The merged state.
   */
  readonly merge?: (persisted: Partial<T>, current: T) => T;

  /** Schema version. Defaults to 0. */
  readonly version?: number;

  /**
   * Migration function called when persisted version differs from current.
   *
   * @param persisted - The persisted state.
   * @param version - The version of the persisted state.
   * @returns The migrated state, optionally as a Promise.
   */
  readonly migrate?: (persisted: Partial<T>, version: number) => Partial<T> | Promise<Partial<T>>;

  /**
   * Custom serializer. Defaults to `JSON.stringify`.
   *
   * @param value - The envelope to serialize.
   * @returns The serialized string.
   */
  readonly serialize?: (value: PersistEnvelope<Partial<T>>) => string;

  /**
   * Custom deserializer. Defaults to `JSON.parse`.
   *
   * @param value - The serialized string.
   * @returns The deserialized envelope.
   */
  readonly deserialize?: (value: string) => PersistEnvelope<Partial<T>>;

  /**
   * Error callback invoked when storage, serialization, or migration fails.
   *
   * @param error - The error descriptor.
   */
  readonly onError?: (error: PersistError) => void;

  /** Skip automatic hydration on init. Use `rehydrate()` to hydrate manually. */
  readonly skipHydration?: boolean;
};

/**
 * Extended middleware type returned by `persist()`.
 *
 * Includes the standard middleware hooks plus persistence control methods.
 * The extra methods are ignored by the store's middleware pipeline but
 * accessible to consumers who hold a reference to the middleware object.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * const persistMw = persist<AppState>({ key: 'app' });
 *
 * const store = createStore(creator, { middleware: [persistMw] });
 *
 * // Extended API
 * await persistMw.rehydrate();
 * persistMw.hasHydrated();
 * const unsub = persistMw.onHydrate((state) => console.log(state));
 * await persistMw.clearStorage();
 * ```
 */
export type PersistMiddleware<T> = {
  /** Middleware name. Always `"persist"`. */
  readonly name: string;

  /** Called once after the store is fully initialized. */
  readonly init?: (api: PersistMiddlewareAPI<T>) => void;

  /** Intercept a state update. Persists state after the update propagates. */
  readonly onSet?: (
    api: PersistMiddlewareAPI<T>,
    next: PersistSetFn<T>,
    partial: Partial<T>,
  ) => void;

  /** Called when the store is destroyed. Cleans up internal state. */
  readonly onDestroy?: (api: PersistMiddlewareAPI<T>) => void;

  /**
   * Re-read state from storage and merge it into the store.
   *
   * @returns A Promise that resolves when hydration is complete.
   */
  rehydrate(): Promise<void>;

  /**
   * Check whether hydration has completed.
   *
   * @returns `true` if hydration has finished (success or failure).
   */
  hasHydrated(): boolean;

  /**
   * Register a callback for when hydration completes.
   *
   * If hydration has already completed, the callback fires asynchronously
   * via `queueMicrotask`.
   *
   * @param callback - Invoked with the current state after hydration.
   * @returns An unsubscribe function.
   */
  onHydrate(callback: (state: T) => void): () => void;

  /**
   * Remove the persisted state from storage.
   *
   * @returns A Promise that resolves when the key is removed.
   */
  clearStorage(): Promise<void>;
};

/**
 * Options for the `cookieStorage` adapter.
 *
 * @example
 * ```typescript
 * const storage = cookieStorage({
 *   maxAge: 60 * 60 * 24 * 7,
 *   path: '/',
 *   sameSite: 'lax',
 *   secure: true,
 * });
 * ```
 */
export type CookieStorageOptions = {
  /** Cookie max-age in seconds. */
  readonly maxAge?: number;
  /** Cookie path. Defaults to `"/"`. */
  readonly path?: string;
  /** SameSite attribute. */
  readonly sameSite?: 'strict' | 'lax' | 'none';
  /** Secure flag. */
  readonly secure?: boolean;
  /** Cookie domain. */
  readonly domain?: string;
};

/**
 * Options for the `indexedDBStorage` adapter.
 *
 * @example
 * ```typescript
 * const storage = indexedDBStorage({
 *   dbName: 'my-app',
 *   storeName: 'state',
 *   dbVersion: 1,
 * });
 * ```
 */
export type IndexedDBStorageOptions = {
  /** Database name. Defaults to `"stateloom-persist"`. */
  readonly dbName?: string;
  /** Object store name. Defaults to `"keyval"`. */
  readonly storeName?: string;
  /** Database version. Defaults to `1`. */
  readonly dbVersion?: number;
};
