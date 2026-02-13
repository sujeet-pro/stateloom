import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  memoryStorage,
  localStorageBackend,
  sessionStorageBackend,
  cookieStorage,
  indexedDBStorage,
} from '../src/index.js';

// --- memoryStorage ---

describe('memoryStorage', () => {
  it('returns null for missing keys', () => {
    const storage = memoryStorage();
    expect(storage.getItem('nonexistent')).toBeNull();
  });

  it('roundtrips getItem/setItem/removeItem', () => {
    const storage = memoryStorage();
    void storage.setItem('key', 'value');
    expect(storage.getItem('key')).toBe('value');

    void storage.removeItem('key');
    expect(storage.getItem('key')).toBeNull();
  });

  it('overwrites existing values', () => {
    const storage = memoryStorage();
    void storage.setItem('key', 'first');
    void storage.setItem('key', 'second');
    expect(storage.getItem('key')).toBe('second');
  });

  it('creates independent instances', () => {
    const a = memoryStorage();
    const b = memoryStorage();

    void a.setItem('key', 'from-a');
    expect(b.getItem('key')).toBeNull();
  });

  it('clear removes all entries', () => {
    const storage = memoryStorage();
    void storage.setItem('a', '1');
    void storage.setItem('b', '2');

    storage.clear();

    expect(storage.getItem('a')).toBeNull();
    expect(storage.getItem('b')).toBeNull();
  });
});

// --- localStorageBackend ---

describe('localStorageBackend', () => {
  let mockStorage: Record<string, string>;

  beforeEach(() => {
    mockStorage = {};
    vi.stubGlobal('localStorage', {
      getItem: vi.fn((key: string) => mockStorage[key] ?? null),
      setItem: vi.fn((key: string, value: string) => {
        mockStorage[key] = value;
      }),
      removeItem: vi.fn((key: string) => {
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
        delete mockStorage[key];
      }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads and writes via globalThis.localStorage', () => {
    const storage = localStorageBackend();

    void storage.setItem('key', 'value');
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(globalThis.localStorage.setItem).toHaveBeenCalledWith('key', 'value');

    const result = storage.getItem('key');
    expect(result).toBe('value');
  });

  it('removes items from localStorage', () => {
    const storage = localStorageBackend();
    mockStorage['key'] = 'value';

    void storage.removeItem('key');
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(globalThis.localStorage.removeItem).toHaveBeenCalledWith('key');
  });

  it('returns null for missing keys', () => {
    const storage = localStorageBackend();
    expect(storage.getItem('nonexistent')).toBeNull();
  });

  it('catches errors when localStorage throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    });

    const storage = localStorageBackend();

    expect(storage.getItem('key')).toBeNull();
    expect(() => storage.setItem('key', 'value')).not.toThrow();
    expect(() => storage.removeItem('key')).not.toThrow();
  });
});

// --- sessionStorageBackend ---

describe('sessionStorageBackend', () => {
  let mockStorage: Record<string, string>;

  beforeEach(() => {
    mockStorage = {};
    vi.stubGlobal('sessionStorage', {
      getItem: vi.fn((key: string) => mockStorage[key] ?? null),
      setItem: vi.fn((key: string, value: string) => {
        mockStorage[key] = value;
      }),
      removeItem: vi.fn((key: string) => {
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
        delete mockStorage[key];
      }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads and writes via globalThis.sessionStorage', () => {
    const storage = sessionStorageBackend();

    void storage.setItem('key', 'value');
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(globalThis.sessionStorage.setItem).toHaveBeenCalledWith('key', 'value');

    const result = storage.getItem('key');
    expect(result).toBe('value');
  });

  it('removes items from sessionStorage', () => {
    const storage = sessionStorageBackend();
    mockStorage['key'] = 'value';

    void storage.removeItem('key');
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(globalThis.sessionStorage.removeItem).toHaveBeenCalledWith('key');
  });

  it('returns null for missing keys', () => {
    const storage = sessionStorageBackend();
    expect(storage.getItem('nonexistent')).toBeNull();
  });

  it('catches errors when sessionStorage throws', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    });

    const storage = sessionStorageBackend();

    expect(storage.getItem('key')).toBeNull();
    expect(() => storage.setItem('key', 'value')).not.toThrow();
    expect(() => storage.removeItem('key')).not.toThrow();
  });
});

// --- cookieStorage ---

describe('cookieStorage', () => {
  let cookieJar: string;
  let mockDocument: { cookie: string };

  beforeEach(() => {
    cookieJar = '';
    mockDocument = // SAFETY: Object.create(null) returns a plain object; typed for the cookie property added via defineProperty.
      Object.create(null) as { cookie: string };
    Object.defineProperty(mockDocument, 'cookie', {
      get: () => cookieJar,
      set: (value: string) => {
        // Simulate browser cookie jar: parse and merge
        const [nameValue] = value.split(';');
        if (nameValue === undefined) return;
        const eqIdx = nameValue.indexOf('=');
        if (eqIdx === -1) return;
        const name = nameValue.slice(0, eqIdx);
        const val = nameValue.slice(eqIdx + 1);

        // Check if max-age=0 (delete)
        if (value.includes('max-age=0')) {
          const cookies = cookieJar
            .split(';')
            .map((c) => c.trim())
            .filter((c) => !c.startsWith(name + '='));
          cookieJar = cookies.join('; ');
          return;
        }

        // Add or update
        const cookies = cookieJar
          .split(';')
          .map((c) => c.trim())
          .filter((c) => c !== '' && !c.startsWith(name + '='));
        cookies.push(`${name}=${val}`);
        cookieJar = cookies.join('; ');
      },
      configurable: true,
    });
    vi.stubGlobal('document', mockDocument);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads correct cookie by key', () => {
    cookieJar = 'foo=bar; mykey=myvalue; other=thing';
    const storage = cookieStorage();

    expect(storage.getItem('mykey')).toBe('myvalue');
  });

  it('returns null for missing cookie', () => {
    cookieJar = 'foo=bar';
    const storage = cookieStorage();

    expect(storage.getItem('nonexistent')).toBeNull();
  });

  it('writes cookie with attributes', () => {
    const storage = cookieStorage({
      maxAge: 3600,
      sameSite: 'lax',
      secure: true,
      domain: 'example.com',
    });

    void storage.setItem('key', 'value');
    expect(storage.getItem('key')).toBe('value');
  });

  it('removes cookie by setting max-age=0', () => {
    cookieJar = 'key=value';
    const storage = cookieStorage();

    void storage.removeItem('key');
    expect(storage.getItem('key')).toBeNull();
  });

  it('handles URL encoding', () => {
    const storage = cookieStorage();

    void storage.setItem('my key', 'my value=test');
    expect(storage.getItem('my key')).toBe('my value=test');
  });

  it('handles missing document gracefully', () => {
    // Override document with a mock that throws on cookie access
    const throwingDoc = // SAFETY: Object.create(null) returns a plain object; typed for the cookie property added via defineProperty.
      Object.create(null) as { cookie: string };
    Object.defineProperty(throwingDoc, 'cookie', {
      get: () => {
        throw new Error('No document');
      },
      set: () => {
        throw new Error('No document');
      },
      configurable: true,
    });
    vi.stubGlobal('document', throwingDoc);

    const storage = cookieStorage();

    expect(storage.getItem('key')).toBeNull();
    expect(() => storage.setItem('key', 'value')).not.toThrow();
    expect(() => storage.removeItem('key')).not.toThrow();
  });
});

// --- indexedDBStorage ---

describe('indexedDBStorage', () => {
  let mockData: Map<string, unknown>;
  let mockObjectStore: {
    get: ReturnType<typeof vi.fn>;
    put: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  // SAFETY: All `null as X | null` casts below type mock IDB request properties.
  // The initial value is always null; the cast tells TS the property may hold X later.
  beforeEach(() => {
    mockData = new Map();

    mockObjectStore = {
      get: vi.fn((key: string) => {
        const request = {
          result: mockData.get(key),
          error: null as DOMException | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
        };
        queueMicrotask(() => request.onsuccess?.());
        return request;
      }),
      put: vi.fn((value: string, key: string) => {
        mockData.set(key, value);
        const request = {
          result: undefined,
          error: null as DOMException | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
        };
        queueMicrotask(() => request.onsuccess?.());
        return request;
      }),
      delete: vi.fn((key: string) => {
        mockData.delete(key);
        const request = {
          result: undefined,
          error: null as DOMException | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
        };
        queueMicrotask(() => request.onsuccess?.());
        return request;
      }),
    };

    const mockDB = {
      objectStoreNames: {
        contains: () => true,
      },
      transaction: () => ({
        objectStore: () => mockObjectStore,
      }),
      createObjectStore: vi.fn(),
    };

    vi.stubGlobal('indexedDB', {
      open: vi.fn(() => {
        const request = {
          result: mockDB,
          error: null as DOMException | null,
          onupgradeneeded: null as (() => void) | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
        };
        queueMicrotask(() => request.onsuccess?.());
        return request;
      }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('async getItem returns stored value', async () => {
    mockData.set('key', 'stored-value');

    const storage = indexedDBStorage();
    const result = await storage.getItem('key');

    expect(result).toBe('stored-value');
  });

  it('async getItem returns null for missing key', async () => {
    const storage = indexedDBStorage();
    const result = await storage.getItem('nonexistent');

    expect(result).toBeNull();
  });

  it('async setItem stores a value', async () => {
    const storage = indexedDBStorage();
    await storage.setItem('key', 'value');

    expect(mockData.get('key')).toBe('value');
  });

  it('async removeItem deletes a value', async () => {
    mockData.set('key', 'value');

    const storage = indexedDBStorage();
    await storage.removeItem('key');

    expect(mockData.has('key')).toBe(false);
  });

  it('creates DB on first use and caches connection', async () => {
    const storage = indexedDBStorage({
      dbName: 'test-db',
      storeName: 'test-store',
    });

    await storage.getItem('a');
    await storage.getItem('b');

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(indexedDB.open).toHaveBeenCalledTimes(1);
  });

  it('handles setItem error', async () => {
    // Override put to trigger onerror
    mockObjectStore.put = vi.fn(() => {
      const request = {
        result: undefined,
        error: new DOMException('Write failed'),
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
      };
      queueMicrotask(() => request.onerror?.());
      return request;
    });

    const storage = indexedDBStorage();
    await expect(storage.setItem('key', 'value')).rejects.toThrow('Write failed');
  });

  it('handles removeItem error', async () => {
    // Override delete to trigger onerror
    mockObjectStore.delete = vi.fn(() => {
      const request = {
        result: undefined,
        error: new DOMException('Delete failed'),
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
      };
      queueMicrotask(() => request.onerror?.());
      return request;
    });

    const storage = indexedDBStorage();
    await expect(storage.removeItem('key')).rejects.toThrow('Delete failed');
  });

  it('handles getItem error', async () => {
    // Override get to trigger onerror
    mockObjectStore.get = vi.fn(() => {
      const request = {
        result: undefined,
        error: new DOMException('Read failed'),
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
      };
      queueMicrotask(() => request.onerror?.());
      return request;
    });

    const storage = indexedDBStorage();
    await expect(storage.getItem('key')).rejects.toThrow('Read failed');
  });

  it('creates object store on upgrade when missing', async () => {
    const createObjectStore = vi.fn();
    const mockDB2 = {
      objectStoreNames: {
        contains: () => false,
      },
      transaction: () => ({
        objectStore: () => mockObjectStore,
      }),
      createObjectStore,
    };

    vi.stubGlobal('indexedDB', {
      open: vi.fn(() => {
        const request = {
          result: mockDB2,
          error: null as DOMException | null,
          onupgradeneeded: null as (() => void) | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
        };
        queueMicrotask(() => {
          request.onupgradeneeded?.();
          request.onsuccess?.();
        });
        return request;
      }),
    });

    const storage = indexedDBStorage({ storeName: 'custom-store' });
    await storage.getItem('key');

    expect(createObjectStore).toHaveBeenCalledWith('custom-store');
  });

  it('handles IDB open error with DOMException', async () => {
    vi.stubGlobal('indexedDB', {
      open: vi.fn(() => {
        const request = {
          result: null,
          error: new DOMException('IDB error'),
          onupgradeneeded: null as (() => void) | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
        };
        queueMicrotask(() => request.onerror?.());
        return request;
      }),
    });

    const storage = indexedDBStorage();
    await expect(storage.getItem('key')).rejects.toThrow('IDB error');
  });

  it('handles IDB open error with null error (fallback message)', async () => {
    vi.stubGlobal('indexedDB', {
      open: vi.fn(() => {
        const request = {
          result: null,
          error: null as DOMException | null,
          onupgradeneeded: null as (() => void) | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
        };
        queueMicrotask(() => request.onerror?.());
        return request;
      }),
    });

    const storage = indexedDBStorage();
    await expect(storage.getItem('key')).rejects.toThrow('IndexedDB request failed');
  });

  it('handles setItem with null error', async () => {
    mockObjectStore.put = vi.fn(() => {
      const request = {
        result: undefined,
        error: null as DOMException | null,
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
      };
      queueMicrotask(() => request.onerror?.());
      return request;
    });

    const storage = indexedDBStorage();
    await expect(storage.setItem('key', 'value')).rejects.toThrow('IndexedDB request failed');
  });

  it('handles removeItem with null error', async () => {
    mockObjectStore.delete = vi.fn(() => {
      const request = {
        result: undefined,
        error: null as DOMException | null,
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
      };
      queueMicrotask(() => request.onerror?.());
      return request;
    });

    const storage = indexedDBStorage();
    await expect(storage.removeItem('key')).rejects.toThrow('IndexedDB request failed');
  });

  it('handles getItem with null error', async () => {
    mockObjectStore.get = vi.fn(() => {
      const request = {
        result: undefined,
        error: null as DOMException | null,
        onsuccess: null as (() => void) | null,
        onerror: null as (() => void) | null,
      };
      queueMicrotask(() => request.onerror?.());
      return request;
    });

    const storage = indexedDBStorage();
    await expect(storage.getItem('key')).rejects.toThrow('IndexedDB request failed');
  });

  it('returns null for non-string values', async () => {
    mockData.set('key', 42);

    const storage = indexedDBStorage();
    const result = await storage.getItem('key');

    expect(result).toBeNull();
  });
});
