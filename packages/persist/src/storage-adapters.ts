import type {
  StorageAdapter,
  MemoryStorageAdapter,
  CookieStorageOptions,
  IndexedDBStorageOptions,
} from './types.js';

/**
 * Create a localStorage-backed storage adapter.
 *
 * Wraps `globalThis.localStorage` with try/catch for resilience in
 * environments where localStorage is unavailable (private browsing,
 * SSR, quota exceeded).
 *
 * @returns A synchronous `StorageAdapter` backed by localStorage.
 *
 * @example
 * ```typescript
 * import { persist, localStorageBackend } from '@stateloom/persist';
 *
 * const middleware = persist({
 *   key: 'app-state',
 *   storage: localStorageBackend(),
 * });
 * ```
 */
export function localStorageBackend(): StorageAdapter {
  return {
    getItem(key: string): string | null {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key: string, value: string): void {
      try {
        localStorage.setItem(key, value);
      } catch {
        /* quota exceeded or private browsing */
      }
    },
    removeItem(key: string): void {
      try {
        localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

/**
 * Create a sessionStorage-backed storage adapter.
 *
 * Wraps `globalThis.sessionStorage` with try/catch for resilience in
 * environments where sessionStorage is unavailable.
 *
 * @returns A synchronous `StorageAdapter` backed by sessionStorage.
 *
 * @example
 * ```typescript
 * import { persist, sessionStorageBackend } from '@stateloom/persist';
 *
 * const middleware = persist({
 *   key: 'session-state',
 *   storage: sessionStorageBackend(),
 * });
 * ```
 */
export function sessionStorageBackend(): StorageAdapter {
  return {
    getItem(key: string): string | null {
      try {
        return sessionStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key: string, value: string): void {
      try {
        sessionStorage.setItem(key, value);
      } catch {
        /* quota exceeded or private browsing */
      }
    },
    removeItem(key: string): void {
      try {
        sessionStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

/**
 * Create a cookie-backed storage adapter.
 *
 * Reads and writes `document.cookie` with URL encoding for safe storage.
 * Suitable for SSR-compatible persistence of small data (auth tokens, preferences).
 *
 * @param options - Cookie attribute configuration.
 * @returns A synchronous `StorageAdapter` backed by cookies.
 *
 * @example
 * ```typescript
 * import { persist, cookieStorage } from '@stateloom/persist';
 *
 * const middleware = persist({
 *   key: 'auth-token',
 *   storage: cookieStorage({ maxAge: 86400, secure: true, sameSite: 'lax' }),
 * });
 * ```
 */
export function cookieStorage(options?: CookieStorageOptions): StorageAdapter {
  const maxAge = options?.maxAge;
  const path = options?.path ?? '/';
  const sameSite = options?.sameSite;
  const secure = options?.secure;
  const domain = options?.domain;

  return {
    getItem(key: string): string | null {
      try {
        const cookies = document.cookie.split(';');
        const encodedKey = encodeURIComponent(key);
        for (const cookie of cookies) {
          const trimmed = cookie.trim();
          if (trimmed.startsWith(encodedKey + '=')) {
            return decodeURIComponent(trimmed.slice(encodedKey.length + 1));
          }
        }
        return null;
      } catch {
        return null;
      }
    },
    setItem(key: string, value: string): void {
      try {
        let cookie = `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
        cookie += `; path=${path}`;
        if (maxAge !== undefined) cookie += `; max-age=${String(maxAge)}`;
        if (sameSite !== undefined) cookie += `; samesite=${sameSite}`;
        if (secure === true) cookie += '; secure';
        if (domain !== undefined) cookie += `; domain=${domain}`;
        document.cookie = cookie;
      } catch {
        /* ignore */
      }
    },
    removeItem(key: string): void {
      try {
        document.cookie = `${encodeURIComponent(key)}=; max-age=0; path=${path}`;
      } catch {
        /* ignore */
      }
    },
  };
}

/**
 * Create an IndexedDB-backed storage adapter.
 *
 * Lazily opens the database on first use and caches the connection.
 * All operations return Promises, so the persist middleware handles
 * this adapter via the async hydration path.
 *
 * @param options - Database configuration.
 * @returns An asynchronous `StorageAdapter` backed by IndexedDB.
 *
 * @example
 * ```typescript
 * import { persist, indexedDBStorage } from '@stateloom/persist';
 *
 * const middleware = persist({
 *   key: 'large-state',
 *   storage: indexedDBStorage({ dbName: 'my-app', storeName: 'state' }),
 * });
 * ```
 */
export function indexedDBStorage(options?: IndexedDBStorageOptions): StorageAdapter {
  const dbName = options?.dbName ?? 'stateloom-persist';
  const objectStoreName = options?.storeName ?? 'keyval';
  const dbVersion = options?.dbVersion ?? 1;

  let dbPromise: Promise<IDBDatabase> | undefined;

  /** Lazily open or return the cached IDB connection. */
  function getDB(): Promise<IDBDatabase> {
    if (dbPromise !== undefined) return dbPromise;

    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(dbName, dbVersion);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(objectStoreName)) {
          db.createObjectStore(objectStoreName);
        }
      };
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        reject(request.error ?? new Error('IndexedDB request failed'));
      };
    });

    return dbPromise;
  }

  return {
    async getItem(key: string): Promise<string | null> {
      const db = await getDB();
      return new Promise<string | null>((resolve, reject) => {
        const tx = db.transaction(objectStoreName, 'readonly');
        const store = tx.objectStore(objectStoreName);
        const request = store.get(key);
        request.onsuccess = () => {
          const result: unknown = request.result;
          resolve(typeof result === 'string' ? result : null);
        };
        request.onerror = () => {
          reject(request.error ?? new Error('IndexedDB request failed'));
        };
      });
    },

    async setItem(key: string, value: string): Promise<void> {
      const db = await getDB();
      return new Promise<void>((resolve, reject) => {
        const tx = db.transaction(objectStoreName, 'readwrite');
        const store = tx.objectStore(objectStoreName);
        const request = store.put(value, key);
        request.onsuccess = () => {
          resolve();
        };
        request.onerror = () => {
          reject(request.error ?? new Error('IndexedDB request failed'));
        };
      });
    },

    async removeItem(key: string): Promise<void> {
      const db = await getDB();
      return new Promise<void>((resolve, reject) => {
        const tx = db.transaction(objectStoreName, 'readwrite');
        const store = tx.objectStore(objectStoreName);
        const request = store.delete(key);
        request.onsuccess = () => {
          resolve();
        };
        request.onerror = () => {
          reject(request.error ?? new Error('IndexedDB request failed'));
        };
      });
    },
  };
}

/**
 * Create an in-memory storage adapter backed by a `Map`.
 *
 * Each call returns an independent instance. Useful for testing
 * and SSR environments where persistent storage is unavailable.
 *
 * @returns A synchronous `MemoryStorageAdapter` with a bonus `clear()` method.
 *
 * @example
 * ```typescript
 * import { persist, memoryStorage } from '@stateloom/persist';
 *
 * const storage = memoryStorage();
 * const middleware = persist({ key: 'test', storage });
 *
 * // After tests:
 * storage.clear();
 * ```
 */
export function memoryStorage(): MemoryStorageAdapter {
  const store = new Map<string, string>();

  return {
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    clear(): void {
      store.clear();
    },
  };
}
