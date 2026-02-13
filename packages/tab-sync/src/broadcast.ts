import type { Middleware } from '@stateloom/store';
import type { BroadcastMessage, BroadcastOptions } from './types.js';

/**
 * Type guard that validates an unknown value is a well-formed {@link BroadcastMessage}.
 *
 * @param data - The value to validate (typically from `MessageEvent.data`).
 * @returns `true` if the value matches the `BroadcastMessage` shape.
 */
function isBroadcastMessage<T>(data: unknown): data is BroadcastMessage<T> {
  if (typeof data !== 'object' || data === null) return false;
  // SAFETY: We just verified `data` is a non-null object, so indexing as Record<string, unknown> is sound.
  const msg = data as Record<string, unknown>;
  return (
    typeof msg['senderId'] === 'string' &&
    typeof msg['timestamp'] === 'number' &&
    typeof msg['state'] === 'object' &&
    msg['state'] !== null
  );
}

/**
 * Generate a unique sender ID for loop prevention.
 *
 * Prefers `crypto.randomUUID()` but falls back to `Math.random()`
 * for environments where the Crypto API is unavailable.
 */
function generateSenderId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `fallback-${Math.random().toString(36).slice(2)}`;
}

/**
 * Create a cross-tab state synchronization middleware via `BroadcastChannel`.
 *
 * Broadcasts local state updates to other tabs on the same channel and
 * applies incoming updates from remote tabs into the local store.
 *
 * @typeParam T - The store state type.
 *
 * @param options - Configuration for the broadcast channel, filtering, and conflict resolution.
 * @returns A `Middleware<T>` that can be passed to `createStore`.
 *
 * @example Basic usage
 * ```typescript
 * import { createStore } from '@stateloom/store';
 * import { broadcast } from '@stateloom/tab-sync';
 *
 * const store = createStore(
 *   (set) => ({
 *     theme: 'light' as 'light' | 'dark',
 *     count: 0,
 *     setTheme: (t: 'light' | 'dark') => set({ theme: t }),
 *   }),
 *   {
 *     middleware: [broadcast({ channel: 'my-app' })],
 *   },
 * );
 * ```
 *
 * @example With filtering and conflict resolution
 * ```typescript
 * import { createStore } from '@stateloom/store';
 * import { broadcast } from '@stateloom/tab-sync';
 *
 * const store = createStore(
 *   (set) => ({
 *     theme: 'light' as const,
 *     locale: 'en',
 *     count: 0,
 *     setTheme: (t: string) => set({ theme: t }),
 *   }),
 *   {
 *     middleware: [
 *       broadcast({
 *         channel: 'app-state',
 *         filter: (state) => ({ theme: state.theme, locale: state.locale }),
 *         conflictResolution: 'timestamp',
 *       }),
 *     ],
 *   },
 * );
 * ```
 *
 * @remarks
 * - When `BroadcastChannel` is not available (e.g. SSR or older browsers),
 *   the middleware degrades gracefully to a no-op.
 * - Loop prevention uses a per-instance sender ID and an `isApplyingRemote`
 *   flag to prevent re-broadcasting state received from other tabs.
 * - The `filter` option controls what is sent, not what is received. Incoming
 *   state is always applied as-is (after conflict resolution).
 * - With `'timestamp'` conflict resolution, messages with an older timestamp
 *   than the most recently applied remote update are silently dropped.
 */
export function broadcast<T extends Record<string, unknown>>(
  options: BroadcastOptions<T>,
): Middleware<T> {
  const { channel: channelName, filter, conflictResolution = 'last-write-wins' } = options;

  let channel: BroadcastChannel | undefined;
  let isApplyingRemote = false;
  let lastAppliedTimestamp = 0;
  const senderId = generateSenderId();

  return {
    name: 'tab-sync',

    init(api) {
      if (typeof BroadcastChannel === 'undefined') return;

      channel = new BroadcastChannel(channelName);

      channel.onmessage = (event: MessageEvent) => {
        if (!isBroadcastMessage<T>(event.data)) return;

        const msg = event.data;

        // Loop prevention: ignore our own messages
        if (msg.senderId === senderId) return;

        // Apply conflict resolution
        let stateToApply: Partial<T>;

        if (conflictResolution === 'timestamp') {
          if (msg.timestamp <= lastAppliedTimestamp) return;
          lastAppliedTimestamp = msg.timestamp;
          stateToApply = msg.state;
        } else if (typeof conflictResolution === 'function') {
          stateToApply = conflictResolution(msg.state, api.getState());
        } else {
          // last-write-wins (default)
          stateToApply = msg.state;
        }

        isApplyingRemote = true;
        try {
          api.setState(stateToApply);
        } finally {
          isApplyingRemote = false;
        }
      };
    },

    onSet(api, next, partial) {
      next(partial);

      if (isApplyingRemote || channel === undefined) return;

      const payload: Partial<T> = filter !== undefined ? filter(api.getState()) : partial;

      const message: BroadcastMessage<T> = {
        senderId,
        timestamp: Date.now(),
        state: payload,
      };

      channel.postMessage(message);
    },

    onDestroy() {
      if (channel !== undefined) {
        channel.close();
        channel = undefined;
      }
    },
  };
}
