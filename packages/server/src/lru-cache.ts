/** Node in the doubly-linked list. */
type LruNode<V> = {
  readonly key: string;
  value: V;
  expiry: number;
  prev: LruNode<V>;
  next: LruNode<V>;
};

/**
 * LRU cache with TTL support backed by a doubly-linked list and a Map.
 *
 * All operations are O(1). Sentinel head/tail nodes simplify boundary logic.
 * This is an internal data structure — not exported from the package.
 */
export class LruCache<V> {
  readonly #map: Map<string, LruNode<V>>;
  readonly #head: LruNode<V>;
  readonly #tail: LruNode<V>;
  readonly #maxEntries: number;
  readonly #ttl: number;
  readonly #onEvict: ((key: string, value: V) => void) | undefined;

  constructor(options: {
    maxEntries: number;
    ttl: number;
    onEvict?: (key: string, value: V) => void;
  }) {
    this.#map = new Map();
    this.#maxEntries = options.maxEntries;
    this.#ttl = options.ttl;
    this.#onEvict = options.onEvict;

    // SAFETY: Sentinel nodes are never accessed for their `key`/`value`/`expiry`
    // fields — they only serve as boundary markers in the doubly-linked list.
    // Casting empty objects avoids allocating unused fields.
    this.#head = {} as LruNode<V>;
    this.#tail = {} as LruNode<V>;
    this.#head.next = this.#tail;
    this.#tail.prev = this.#head;
  }

  /** Number of entries in the cache. */
  get size(): number {
    return this.#map.size;
  }

  /**
   * Insert or update an entry. Moves it to the head (most recently used).
   * If at capacity, evicts the tail (least recently used).
   */
  set(key: string, value: V): void {
    const existing = this.#map.get(key);
    if (existing !== undefined) {
      existing.value = value;
      existing.expiry = this.#computeExpiry();
      this.#detach(existing);
      this.#attachHead(existing);
      return;
    }

    if (this.#maxEntries > 0 && this.#map.size >= this.#maxEntries) {
      this.#evictTail();
    }

    // SAFETY: `prev` and `next` are set immediately by `#attachHead` on the
    // next line. The partial object is never observed before attachment.
    const node: LruNode<V> = {
      key,
      value,
      expiry: this.#computeExpiry(),
    } as LruNode<V>;
    this.#attachHead(node);
    this.#map.set(key, node);
  }

  /**
   * Retrieve an entry by key. Touches the entry (moves to head).
   * Returns `undefined` if not found.
   */
  get(key: string): V | undefined {
    const node = this.#map.get(key);
    if (node === undefined) return undefined;

    // Touch: move to head
    this.#detach(node);
    this.#attachHead(node);
    node.expiry = this.#computeExpiry();
    return node.value;
  }

  /**
   * Remove an entry by key. Fires the `onEvict` callback.
   * Returns `true` if the entry was found and removed.
   */
  delete(key: string): boolean {
    const node = this.#map.get(key);
    if (node === undefined) return false;

    this.#detach(node);
    this.#map.delete(key);
    this.#onEvict?.(key, node.value);
    return true;
  }

  /** Sweep all entries that have expired (TTL). */
  sweep(now: number): void {
    let node = this.#tail.prev;
    while (node !== this.#head) {
      const prev = node.prev;
      if (node.expiry <= now) {
        this.#detach(node);
        this.#map.delete(node.key);
        this.#onEvict?.(node.key, node.value);
      }
      node = prev;
    }
  }

  /** Remove all entries, firing `onEvict` for each. */
  clear(): void {
    let node = this.#head.next;
    while (node !== this.#tail) {
      const next = node.next;
      this.#onEvict?.(node.key, node.value);
      node = next;
    }
    this.#head.next = this.#tail;
    this.#tail.prev = this.#head;
    this.#map.clear();
  }

  /** Detach a node from the linked list. */
  #detach(node: LruNode<V>): void {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }

  /** Attach a node right after the head sentinel (most recently used). */
  #attachHead(node: LruNode<V>): void {
    node.next = this.#head.next;
    node.prev = this.#head;
    this.#head.next.prev = node;
    this.#head.next = node;
  }

  /** Evict the tail node (least recently used). */
  #evictTail(): void {
    const node = this.#tail.prev;
    if (node === this.#head) return;
    this.#detach(node);
    this.#map.delete(node.key);
    this.#onEvict?.(node.key, node.value);
  }

  /** Compute the expiry timestamp for a new/touched entry. */
  #computeExpiry(): number {
    if (this.#ttl === Infinity) return Infinity;
    return Date.now() + this.#ttl;
  }
}
