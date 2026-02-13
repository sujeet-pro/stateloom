import { describe, it, expect, vi, afterEach } from 'vitest';
import { expectTypeOf } from 'vitest';
import { createStore } from '@stateloom/store';
import type { Middleware } from '@stateloom/store';
import { devtools, inspect, clearInspectors, InspectEventType } from '../src/index.js';
import type { DevtoolsConnection, DevtoolsMessage, ReduxDevtoolsExtension } from '../src/types.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type CounterState = {
  count: number;
  name: string;
  increment: () => void;
  setName: (n: string) => void;
};

/** Creates a mock Redux DevTools Extension connection. */
function createMockConnection(): DevtoolsConnection & {
  init: ReturnType<typeof vi.fn>;
  send: ReturnType<typeof vi.fn>;
  subscribe: ReturnType<typeof vi.fn>;
  _listeners: ((message: DevtoolsMessage) => void)[];
  _dispatch: (message: DevtoolsMessage) => void;
} {
  const listeners: ((message: DevtoolsMessage) => void)[] = [];
  return {
    init: vi.fn(),
    send: vi.fn(),
    subscribe: vi.fn((listener: (message: DevtoolsMessage) => void) => {
      listeners.push(listener);
      return () => {
        const idx = listeners.indexOf(listener);
        if (idx >= 0) listeners.splice(idx, 1);
      };
    }),
    _listeners: listeners,
    _dispatch(message: DevtoolsMessage) {
      for (const l of listeners) l(message);
    },
  };
}

/** Install a mock Redux DevTools Extension on window. */
function installMockExtension() {
  const mockConn = createMockConnection();
  const ext: ReduxDevtoolsExtension = {
    connect: vi.fn(() => mockConn),
  };
  // SAFETY: globalThis is typed as Record to access the dynamic extension property.
  (globalThis as Record<string, unknown>)['__REDUX_DEVTOOLS_EXTENSION__'] = ext;
  return { ext, mockConn };
}

/** Remove the mock Redux DevTools Extension from window. */
function uninstallMockExtension() {
  // SAFETY: globalThis is typed as Record to delete the dynamic extension property.
  delete (globalThis as Record<string, unknown>)['__REDUX_DEVTOOLS_EXTENSION__'];
}

function setup(options?: Parameters<typeof devtools>[0]) {
  const { ext, mockConn } = installMockExtension();
  const dt = devtools<CounterState>(options);
  const store = createStore<CounterState>(
    (set) => ({
      count: 0,
      name: 'test',
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
      setName: (n: string) => {
        set({ name: n });
      },
    }),
    { middleware: [dt] },
  );
  return { dt, store, ext, mockConn };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('devtools', () => {
  afterEach(() => {
    uninstallMockExtension();
    clearInspectors();
  });

  // --- Connection lifecycle ---

  it('connects to the extension on init', () => {
    const { ext, mockConn } = setup();

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(ext.connect).toHaveBeenCalledWith({ name: 'StateLoom Store' });
    expect(mockConn.init).toHaveBeenCalledWith(expect.objectContaining({ count: 0, name: 'test' }));
  });

  it('uses custom name for the connection', () => {
    const { ext } = setup({ name: 'MyStore' });

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(ext.connect).toHaveBeenCalledWith({ name: 'MyStore' });
  });

  it('subscribes to extension messages', () => {
    const { mockConn } = setup();
    expect(mockConn.subscribe).toHaveBeenCalledOnce();
  });

  it('disconnects from extension on destroy', () => {
    const { store, mockConn } = setup();
    store.destroy();

    // After destroy, connection is cleaned up (unsub was called).
    // The listener array should be empty.
    expect(mockConn._listeners).toHaveLength(0);
  });

  // --- State sends ---

  it('sends state updates to the extension', () => {
    const { store, mockConn } = setup();

    store.getState().increment();

    expect(mockConn.send).toHaveBeenCalledWith(
      { type: 'set:count' },
      expect.objectContaining({ count: 1 }),
    );
  });

  it('derives action names from partial keys', () => {
    const { store, mockConn } = setup();

    store.setState({ count: 5, name: 'updated' });

    expect(mockConn.send).toHaveBeenCalledWith(
      { type: 'set:count,name' },
      expect.objectContaining({ count: 5, name: 'updated' }),
    );
  });

  it('uses custom actionName function', () => {
    const { store, mockConn } = setup({
      actionName: () => 'MY_ACTION',
    });

    store.getState().increment();

    expect(mockConn.send).toHaveBeenCalledWith(
      { type: 'MY_ACTION' },
      expect.objectContaining({ count: 1 }),
    );
  });

  // --- Time travel ---

  it('handles JUMP_TO_STATE', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'JUMP_TO_STATE' },
      state: JSON.stringify({ count: 42, name: 'jumped' }),
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    expect(store.getState().count).toBe(42);
    expect(store.getState().name).toBe('jumped');
  });

  it('handles JUMP_TO_STATE with payload.state', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'JUMP_TO_STATE', state: JSON.stringify({ count: 7, name: 'payload' }) },
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    expect(store.getState().count).toBe(7);
  });

  it('handles JUMP_TO_ACTION', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'JUMP_TO_ACTION', actionId: 0 },
      state: JSON.stringify({ count: 0, name: 'test' }),
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    expect(store.getState().count).toBe(0);
  });

  it('does not re-send to extension during time travel (isTimeTraveling guard)', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    const sendCountBefore = mockConn.send.mock.calls.length;

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'JUMP_TO_STATE' },
      state: JSON.stringify({ count: 99, name: 'test' }),
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    // No new send call during time travel
    expect(mockConn.send.mock.calls.length).toBe(sendCountBefore);
  });

  it('handles RESET by restoring initial state', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1
    store.getState().increment(); // count: 2

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'RESET' },
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    expect(store.getState().count).toBe(0);
    // Should re-init the connection with the initial state
    expect(mockConn.init).toHaveBeenLastCalledWith(expect.objectContaining({ count: 0 }));
  });

  it('handles COMMIT by re-initializing with current state', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'COMMIT' },
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    expect(mockConn.init).toHaveBeenLastCalledWith(expect.objectContaining({ count: 1 }));
  });

  it('handles ROLLBACK by reverting to the committed state', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'ROLLBACK' },
      state: JSON.stringify({ count: 0, name: 'test' }),
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    expect(store.getState().count).toBe(0);
    expect(mockConn.init).toHaveBeenLastCalledWith(expect.objectContaining({ count: 0 }));
  });

  it('handles IMPORT_STATE with nextLiftedState', () => {
    const { store, mockConn } = setup();

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: {
        type: 'IMPORT_STATE',
        nextLiftedState: {
          computedStates: [
            { state: { count: 10, name: 'first' } },
            { state: { count: 20, name: 'last' } },
          ],
        },
      },
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    expect(store.getState().count).toBe(20);
    expect(store.getState().name).toBe('last');
  });

  it('ignores IMPORT_STATE without nextLiftedState', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'IMPORT_STATE' },
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    // State unchanged
    expect(store.getState().count).toBe(1);
  });

  it('ignores malformed JSON in JUMP_TO_STATE', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'JUMP_TO_STATE' },
      state: '{invalid json}',
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    // State unchanged
    expect(store.getState().count).toBe(1);
  });

  it('ignores JUMP_TO_STATE without state', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'JUMP_TO_STATE' },
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    // State unchanged
    expect(store.getState().count).toBe(1);
  });

  it('ignores ROLLBACK without state', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'ROLLBACK' },
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    // State unchanged
    expect(store.getState().count).toBe(1);
  });

  it('ignores malformed JSON in ROLLBACK', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'ROLLBACK' },
      state: 'not json',
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    expect(store.getState().count).toBe(1);
  });

  it('ignores non-DISPATCH messages', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'ACTION',
      payload: { type: 'JUMP_TO_STATE' },
      state: JSON.stringify({ count: 0 }),
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    // State unchanged
    expect(store.getState().count).toBe(1);
  });

  it('ignores unknown payload types', () => {
    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'UNKNOWN_TYPE' },
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    expect(store.getState().count).toBe(1);
  });

  // --- SSR safety ---

  it('is SSR-safe (no-op when window is undefined)', () => {
    uninstallMockExtension();
    // The devtools middleware should not throw when no extension is available
    const dt = devtools<CounterState>();
    const store = createStore<CounterState>(
      (set) => ({
        count: 0,
        name: 'test',
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
        setName: (n: string) => {
          set({ name: n });
        },
      }),
      { middleware: [dt] },
    );

    // State updates should still work
    store.getState().increment();
    expect(store.getState().count).toBe(1);

    store.destroy();
  });

  // --- Disabled mode ---

  it('does not connect when enabled is false', () => {
    const { ext, mockConn } = installMockExtension();
    const dt = devtools<CounterState>({ enabled: false });
    const store = createStore<CounterState>(
      (set) => ({
        count: 0,
        name: 'test',
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
        setName: (n: string) => {
          set({ name: n });
        },
      }),
      { middleware: [dt] },
    );

    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(ext.connect).not.toHaveBeenCalled();

    store.getState().increment();
    expect(mockConn.send).not.toHaveBeenCalled();
    expect(store.getState().count).toBe(1);

    store.destroy();
    uninstallMockExtension();
  });

  // --- Middleware metadata ---

  it('has middleware name "devtools"', () => {
    const dt = devtools();
    expect(dt.name).toBe('devtools');
  });

  // --- Inspect integration ---

  it('emits init inspect event on connection', () => {
    const cb = vi.fn();
    inspect(cb);

    setup();

    expect(cb).toHaveBeenCalledWith(
      expect.objectContaining({
        type: InspectEventType.INIT,
        storeName: 'StateLoom Store',
      }),
    );
  });

  it('emits set inspect events on state changes', () => {
    const cb = vi.fn();
    inspect(cb);

    const { store } = setup();
    cb.mockClear();

    store.getState().increment();

    expect(cb).toHaveBeenCalledWith(
      expect.objectContaining({
        type: InspectEventType.SET,
        storeName: 'StateLoom Store',
        action: 'set:count',
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        state: expect.objectContaining({ count: 1 }),
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        prevState: expect.objectContaining({ count: 0 }),
      }),
    );
  });

  it('emits destroy inspect event on store destroy', () => {
    const cb = vi.fn();
    inspect(cb);

    const { store } = setup();
    cb.mockClear();

    store.destroy();

    expect(cb).toHaveBeenCalledWith(
      expect.objectContaining({
        type: InspectEventType.DESTROY,
        storeName: 'StateLoom Store',
      }),
    );
  });

  it('does not emit inspect events during time travel', () => {
    const cb = vi.fn();
    inspect(cb);

    const { store, mockConn } = setup();
    store.getState().increment(); // count: 1
    cb.mockClear();

    mockConn._dispatch({
      type: 'DISPATCH',
      payload: { type: 'JUMP_TO_STATE' },
      state: JSON.stringify({ count: 42, name: 'jumped' }),
      // SAFETY: Test fixture — partial DevtoolsMessage object satisfies the fields the handler reads.
    } as DevtoolsMessage);

    // During time travel, onSet skips both send and emitInspectEvent
    expect(cb).not.toHaveBeenCalledWith(expect.objectContaining({ type: InspectEventType.SET }));
  });

  it('does not emit inspect events when disabled', () => {
    const cb = vi.fn();
    inspect(cb);

    installMockExtension();
    const dt = devtools<CounterState>({ enabled: false });
    const store = createStore<CounterState>(
      (set) => ({
        count: 0,
        name: 'test',
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
        setName: (n: string) => {
          set({ name: n });
        },
      }),
      { middleware: [dt] },
    );

    expect(cb).not.toHaveBeenCalled();

    store.getState().increment();
    expect(cb).not.toHaveBeenCalled();

    store.destroy();
    uninstallMockExtension();
  });

  // --- Subscribe returning an object with unsubscribe ---

  it('handles connection.subscribe returning an object with unsubscribe()', () => {
    const unsubFn = vi.fn();
    const mockConn = createMockConnection();
    // Override subscribe to return an object
    mockConn.subscribe.mockImplementation((listener: (message: DevtoolsMessage) => void) => {
      mockConn._listeners.push(listener);
      return { unsubscribe: unsubFn };
    });

    const ext: ReduxDevtoolsExtension = {
      connect: vi.fn(() => mockConn),
    };
    // SAFETY: globalThis is typed as Record to set the dynamic extension property for testing.
    (globalThis as Record<string, unknown>)['__REDUX_DEVTOOLS_EXTENSION__'] = ext;

    const dt = devtools<CounterState>();
    const store = createStore<CounterState>(
      (set) => ({
        count: 0,
        name: 'test',
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
        setName: (n: string) => {
          set({ name: n });
        },
      }),
      { middleware: [dt] },
    );

    store.destroy();
    expect(unsubFn).toHaveBeenCalledOnce();
  });
});

// ---------------------------------------------------------------------------
// Type compatibility
// ---------------------------------------------------------------------------

describe('devtools type compatibility', () => {
  it('is structurally compatible with Middleware<T>', () => {
    const dt = devtools<{ count: number }>();
    expectTypeOf(dt).toExtend<Middleware<{ count: number }>>();
  });
});
