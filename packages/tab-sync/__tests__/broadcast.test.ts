import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createStore } from '@stateloom/store';
import { broadcast } from '../src/index.js';
import type { BroadcastMessage } from '../src/index.js';

// ---------------------------------------------------------------------------
// MockBroadcastChannel — simulates cross-tab delivery synchronously
// ---------------------------------------------------------------------------

type MessageHandler = (event: MessageEvent) => void;

/** Registry of all open channels keyed by channel name. */
const channelRegistry = new Map<string, Set<MockBroadcastChannel>>();

class MockBroadcastChannel {
  readonly name: string;
  onmessage: MessageHandler | null = null;

  constructor(name: string) {
    this.name = name;
    if (!channelRegistry.has(name)) {
      channelRegistry.set(name, new Set());
    }
    const channels = channelRegistry.get(name);
    // SAFETY: We just ensured the key exists with the `has` check and `set` above.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    channels!.add(this);
  }

  postMessage(data: unknown): void {
    const peers = channelRegistry.get(this.name);
    if (peers === undefined) return;

    for (const peer of peers) {
      if (peer === this) continue;
      // SAFETY: Only `data` is accessed from the MessageEvent; other fields are unused.
      peer.onmessage?.({ data } as MessageEvent);
    }
  }

  close(): void {
    const peers = channelRegistry.get(this.name);
    if (peers !== undefined) {
      peers.delete(this);
      if (peers.size === 0) {
        channelRegistry.delete(this.name);
      }
    }
    this.onmessage = null;
  }
}

// ---------------------------------------------------------------------------
// Test state shape
// ---------------------------------------------------------------------------

type TestState = {
  count: number;
  theme: string;
  increment: () => void;
};

function createTestStore(
  channelName: string,
  opts?: {
    filter?: (state: TestState) => Partial<TestState>;
    conflictResolution?:
      | 'last-write-wins'
      | 'timestamp'
      | ((incoming: Partial<TestState>, current: TestState) => Partial<TestState>);
  },
) {
  return createStore<TestState>(
    (set) => ({
      count: 0,
      theme: 'light',
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
    }),
    {
      middleware: [
        broadcast({
          channel: channelName,
          ...(opts?.filter !== undefined && { filter: opts.filter }),
          ...(opts?.conflictResolution !== undefined && {
            conflictResolution: opts.conflictResolution,
          }),
        }),
      ],
    },
  );
}

// ---------------------------------------------------------------------------
// Setup / Teardown
// ---------------------------------------------------------------------------

let originalBroadcastChannel: typeof globalThis.BroadcastChannel;

beforeEach(() => {
  channelRegistry.clear();
  originalBroadcastChannel = globalThis.BroadcastChannel;
  // SAFETY: MockBroadcastChannel implements the same interface as BroadcastChannel for testing.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any
  globalThis.BroadcastChannel = MockBroadcastChannel as any;
});

afterEach(() => {
  channelRegistry.clear();
  globalThis.BroadcastChannel = originalBroadcastChannel;
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('broadcast middleware', () => {
  it('has middleware name "tab-sync"', () => {
    const mw = broadcast<TestState>({ channel: 'test' });
    expect(mw.name).toBe('tab-sync');
  });

  it('syncs setState across two stores on the same channel', () => {
    const store1 = createTestStore('sync-basic');
    const store2 = createTestStore('sync-basic');

    store1.setState({ count: 42 });

    expect(store2.getState().count).toBe(42);
  });

  it('syncs actions (via creator set function) across stores', () => {
    const store1 = createTestStore('sync-actions');
    const store2 = createTestStore('sync-actions');

    store1.getState().increment();

    expect(store1.getState().count).toBe(1);
    expect(store2.getState().count).toBe(1);
  });

  it('supports bidirectional synchronization', () => {
    const store1 = createTestStore('sync-bidi');
    const store2 = createTestStore('sync-bidi');

    store1.setState({ count: 10 });
    expect(store2.getState().count).toBe(10);

    store2.setState({ theme: 'dark' });
    expect(store1.getState().theme).toBe('dark');
  });

  it('prevents broadcast loops (no re-broadcast of incoming state)', () => {
    const store1 = createTestStore('sync-loop');
    const store2 = createTestStore('sync-loop');

    // Spy on all channels to count postMessage calls
    const channels = channelRegistry.get('sync-loop');
    expect(channels).toBeDefined();
    // SAFETY: We just asserted channels is defined; the two stores registered on this channel.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const spies = [...channels!].map((ch) => vi.spyOn(ch, 'postMessage'));

    store1.setState({ count: 99 });

    // Store1's channel should have called postMessage once (the outgoing broadcast)
    // Store2's channel should NOT have called postMessage (no re-broadcast)
    const totalCalls = spies.reduce((sum, spy) => sum + spy.mock.calls.length, 0);
    expect(totalCalls).toBe(1);
    expect(store2.getState().count).toBe(99);
  });

  it('applies field-level filtering — only filtered fields are broadcast', () => {
    const store1 = createTestStore('sync-filter', {
      filter: (state) => ({ theme: state.theme }),
    });
    const store2 = createTestStore('sync-filter');

    store1.setState({ count: 100, theme: 'dark' });

    // Only theme should sync (count is filtered out)
    expect(store2.getState().theme).toBe('dark');
    expect(store2.getState().count).toBe(0); // unchanged
  });

  describe('conflict resolution', () => {
    it('last-write-wins always applies incoming state', () => {
      const store1 = createTestStore('sync-lww', {
        conflictResolution: 'last-write-wins',
      });
      const store2 = createTestStore('sync-lww', {
        conflictResolution: 'last-write-wins',
      });

      store1.setState({ count: 5 });
      expect(store2.getState().count).toBe(5);

      store2.setState({ count: 10 });
      expect(store1.getState().count).toBe(10);
    });

    it('timestamp resolution — newer wins, older rejected', () => {
      let now = 1000;
      vi.spyOn(Date, 'now').mockImplementation(() => now);

      const store1 = createTestStore('sync-ts', {
        conflictResolution: 'timestamp',
      });
      const store2 = createTestStore('sync-ts', {
        conflictResolution: 'timestamp',
      });

      // Send from store1 at t=1000
      now = 1000;
      store1.setState({ count: 10 });
      expect(store2.getState().count).toBe(10);

      // Now manually send an older message to store2's channel
      // by posting directly with an old timestamp
      const channelSet = channelRegistry.get('sync-ts');
      expect(channelSet).toBeDefined();
      // SAFETY: We just asserted channelSet is defined; two stores registered on 'sync-ts'.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const channels = [...channelSet!];
      const store2Channel = channels[1];
      expect(store2Channel).toBeDefined();

      const oldMessage: BroadcastMessage<TestState> = {
        senderId: 'external-tab',
        timestamp: 500, // older than 1000
        state: { count: 999 },
      };

      // SAFETY: Only `data` is accessed from the MessageEvent; other fields are unused.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      store2Channel!.onmessage?.({ data: oldMessage } as MessageEvent);

      // Should be rejected — count stays at 10
      expect(store2.getState().count).toBe(10);

      vi.restoreAllMocks();
    });

    it('custom conflict resolver function', () => {
      const resolver = (incoming: Partial<TestState>, current: TestState): Partial<TestState> => ({
        ...incoming,
        // Keep the higher count
        count: Math.max(incoming.count ?? 0, current.count),
      });

      const store1 = createTestStore('sync-custom', {
        conflictResolution: resolver,
      });
      const store2 = createTestStore('sync-custom', {
        conflictResolution: resolver,
      });

      store2.setState({ count: 50 });

      // Store1 has count=0, incoming has count=50 → max(50, 0) = 50
      expect(store1.getState().count).toBe(50);

      store1.setState({ count: 30 });

      // Store2 has count=50, incoming has count=30 → max(30, 50) = 50
      expect(store2.getState().count).toBe(50);
    });
  });

  it('degrades gracefully when BroadcastChannel is unavailable', () => {
    // SAFETY: Simulating an environment where BroadcastChannel is unavailable (e.g. SSR).
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any
    globalThis.BroadcastChannel = undefined as any;

    expect(() => {
      const store = createStore<TestState>(
        (set) => ({
          count: 0,
          theme: 'light',
          increment: () => {
            set((s) => ({ count: s.count + 1 }));
          },
        }),
        {
          middleware: [broadcast({ channel: 'no-bc' })],
        },
      );

      store.setState({ count: 1 });
      expect(store.getState().count).toBe(1);
      store.destroy();
    }).not.toThrow();
  });

  it('closes the channel on destroy', () => {
    const store = createTestStore('sync-destroy');
    const channels = channelRegistry.get('sync-destroy');
    expect(channels?.size).toBe(1);

    store.destroy();

    // Channel should be closed (removed from registry)
    const remaining = channelRegistry.get('sync-destroy');
    expect(remaining === undefined || remaining.size === 0).toBe(true);
  });

  it('does not broadcast after destroy', () => {
    const store1 = createTestStore('sync-post-destroy');
    const store2 = createTestStore('sync-post-destroy');

    store1.destroy();

    // Manually send a message to store1's former channel — nothing should happen
    const channels = [...(channelRegistry.get('sync-post-destroy') ?? [])];
    expect(channels.length).toBe(1); // only store2 remains

    // Store2 sends an update; store1 is destroyed and shouldn't receive it
    store2.setState({ count: 77 });
    expect(store1.getState().count).toBe(0); // unchanged
  });

  it('isolates messages between different channel names', () => {
    const storeA = createTestStore('channel-a');
    const storeB = createTestStore('channel-b');

    storeA.setState({ count: 42 });

    // Different channel — should not receive
    expect(storeB.getState().count).toBe(0);
  });

  it('ignores malformed messages', () => {
    const store = createTestStore('sync-malformed');

    const channelSet = channelRegistry.get('sync-malformed');
    expect(channelSet).toBeDefined();
    // SAFETY: We just asserted channelSet is defined; the store registered on 'sync-malformed'.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const channels = [...channelSet!];
    const ch = channels[0];
    expect(ch).toBeDefined();

    /* eslint-disable @typescript-eslint/no-non-null-assertion */
    // SAFETY: Only `data` is accessed from the MessageEvent; other fields are unused.
    // Non-object
    ch!.onmessage?.({ data: 'garbage' } as MessageEvent);
    expect(store.getState().count).toBe(0);

    // Null
    ch!.onmessage?.({ data: null } as MessageEvent);
    expect(store.getState().count).toBe(0);

    // Missing fields
    ch!.onmessage?.({ data: { senderId: 'x' } } as MessageEvent);
    expect(store.getState().count).toBe(0);

    // state is null
    ch!.onmessage?.({
      data: { senderId: 'x', timestamp: 1, state: null },
    } as MessageEvent);
    expect(store.getState().count).toBe(0);
    /* eslint-enable @typescript-eslint/no-non-null-assertion */
  });

  it('synchronizes three stores on the same channel', () => {
    const store1 = createTestStore('sync-three');
    const store2 = createTestStore('sync-three');
    const store3 = createTestStore('sync-three');

    store1.setState({ count: 7 });

    expect(store2.getState().count).toBe(7);
    expect(store3.getState().count).toBe(7);
  });

  it('generates fallback sender ID when crypto.randomUUID is unavailable', () => {
    // crypto is a getter-only global in modern Node, so use stubGlobal
    vi.stubGlobal('crypto', { randomUUID: undefined });

    expect(() => {
      const store1 = createTestStore('sync-fallback-id');
      const store2 = createTestStore('sync-fallback-id');

      store1.setState({ count: 33 });
      expect(store2.getState().count).toBe(33);

      store1.destroy();
      store2.destroy();
    }).not.toThrow();

    vi.unstubAllGlobals();
  });
});
