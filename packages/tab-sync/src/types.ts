/**
 * Message format sent across the BroadcastChannel.
 *
 * @typeParam T - The store state type.
 */
export type BroadcastMessage<T> = {
  /** Unique identifier of the sending tab (used for loop prevention). */
  readonly senderId: string;

  /** Timestamp when the message was created (`Date.now()`). */
  readonly timestamp: number;

  /** Partial state payload to merge into the receiving store. */
  readonly state: Partial<T>;
};

/**
 * Custom conflict resolution function.
 *
 * Receives the incoming partial state from another tab and the current
 * local state, and returns the partial state to actually apply.
 *
 * @typeParam T - The store state type.
 *
 * @param incoming - The partial state received from the remote tab.
 * @param current - The current local store state.
 * @returns The resolved partial state to apply.
 *
 * @example
 * ```typescript
 * const resolver: ConflictResolver<AppState> = (incoming, current) => ({
 *   ...incoming,
 *   // Keep local count if it's higher
 *   count: Math.max(incoming.count ?? current.count, current.count),
 * });
 * ```
 */
export type ConflictResolver<T> = (incoming: Partial<T>, current: T) => Partial<T>;

/**
 * Conflict resolution strategy for incoming broadcast messages.
 *
 * - `'last-write-wins'` — Always apply incoming state (default).
 * - `'timestamp'` — Only apply if the incoming message has a newer timestamp.
 * - `ConflictResolver<T>` — Custom function for merge logic.
 *
 * @typeParam T - The store state type.
 */
export type ConflictResolution<T> = 'last-write-wins' | 'timestamp' | ConflictResolver<T>;

/**
 * Configuration options for the `broadcast()` middleware factory.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * const options: BroadcastOptions<AppState> = {
 *   channel: 'app-state',
 *   filter: (state) => ({ theme: state.theme }),
 *   conflictResolution: 'last-write-wins',
 * };
 * ```
 */
export type BroadcastOptions<T> = {
  /**
   * Name of the BroadcastChannel to use.
   *
   * All stores using the same channel name will synchronize state.
   */
  readonly channel: string;

  /**
   * Optional filter to select which fields to broadcast.
   *
   * When provided, only the returned subset of the full state is sent
   * to other tabs after each local update. Without a filter, the raw
   * partial from `setState` is broadcast directly.
   *
   * @param state - The full store state after the update.
   * @returns A partial state containing only the fields to synchronize.
   */
  readonly filter?: (state: T) => Partial<T>;

  /**
   * Strategy for resolving conflicts when receiving state from other tabs.
   *
   * @defaultValue `'last-write-wins'`
   */
  readonly conflictResolution?: ConflictResolution<T>;
};
