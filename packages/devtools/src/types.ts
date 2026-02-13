// ---------------------------------------------------------------------------
// Local structural declarations matching @stateloom/store types.
// No runtime dependency on store — these are structurally compatible.
// ---------------------------------------------------------------------------

/**
 * Internal set function used within the middleware chain.
 *
 * Unlike the public `SetStateFn`, this always receives a resolved
 * `Partial<T>` — updater functions are resolved before entering the chain.
 *
 * @typeParam T - The store state type.
 */
export type SetFn<T> = (partial: Partial<T>) => void;

/**
 * Public set function supporting partial objects and updater functions.
 *
 * @typeParam T - The store state type.
 */
type SetStateFn<T> = (partial: Partial<T> | ((state: T) => Partial<T>)) => void;

/**
 * Listener callback for store state changes.
 *
 * @typeParam T - The store state type.
 */
type Listener<T> = (state: T, prevState: T) => void;

/**
 * API surface exposed to middleware hooks.
 *
 * Structurally matches `MiddlewareAPI<T>` from `@stateloom/store`.
 *
 * @typeParam T - The store state type.
 */
export type MiddlewareAPI<T> = {
  /** Read the current store state. */
  getState(): T;

  /** Update the store state via the full middleware chain. */
  setState: SetStateFn<T>;

  /** Read the original state returned by the creator function. */
  getInitialState(): T;

  /** Subscribe to state changes. */
  subscribe(listener: Listener<T>): () => void;
};

// ---------------------------------------------------------------------------
// Redux DevTools Extension protocol types
// ---------------------------------------------------------------------------

/**
 * A message received from the Redux DevTools Extension.
 *
 * @remarks
 * The `payload.type` field determines the action:
 * - `JUMP_TO_STATE` / `JUMP_TO_ACTION` — time-travel to a specific state
 * - `RESET` — restore to initial state
 * - `COMMIT` — make current state the new base
 * - `ROLLBACK` — revert to the last committed state
 * - `IMPORT_STATE` — replace the full state history
 */
export type DevtoolsMessage = {
  /** The message type (always `"DISPATCH"` for actions we handle). */
  readonly type: string;
  /** Payload describing the specific dispatch action. */
  readonly payload: {
    /** The dispatch action type. */
    readonly type: string;
    /** Serialized state for JUMP_TO_STATE. */
    readonly state?: string;
    /** Index for JUMP_TO_ACTION. */
    readonly actionId?: number;
    /** Committed states for IMPORT_STATE. */
    readonly nextLiftedState?: {
      readonly computedStates: readonly { readonly state: unknown }[];
    };
  };
  /** Serialized state (used by JUMP_TO_STATE). */
  readonly state?: string;
};

/**
 * A connection to the Redux DevTools Extension.
 *
 * Returned by `window.__REDUX_DEVTOOLS_EXTENSION__.connect()`.
 */
export type DevtoolsConnection = {
  /** Send the initial state to the extension. */
  init(state: unknown): void;
  /** Send a state update with an action label. */
  send(action: string | { type: string }, state: unknown): void;
  /** Subscribe to messages from the extension (time-travel, reset, etc.). */
  subscribe(listener: (message: DevtoolsMessage) => void): (() => void) | { unsubscribe(): void };
};

/**
 * The global Redux DevTools Extension interface.
 *
 * Available on `window.__REDUX_DEVTOOLS_EXTENSION__` when the extension is
 * installed.
 */
export type ReduxDevtoolsExtension = {
  /** Open a connection to the extension for a specific store. */
  connect(options?: { name?: string }): DevtoolsConnection;
};

// ---------------------------------------------------------------------------
// Public option types
// ---------------------------------------------------------------------------

/**
 * Configuration options for the devtools middleware.
 *
 * @example
 * ```typescript
 * import { devtools } from '@stateloom/devtools';
 *
 * const dt = devtools({ name: 'MyStore', enabled: true });
 * ```
 */
export type DevtoolsOptions = {
  /**
   * Display name in the Redux DevTools Extension panel.
   *
   * @defaultValue `"StateLoom Store"`
   */
  readonly name?: string;

  /**
   * Whether the middleware is enabled.
   *
   * Set to `false` to disable devtools in production.
   *
   * @defaultValue `true`
   */
  readonly enabled?: boolean;

  /**
   * Custom function to derive the action name from a partial state update.
   *
   * When provided, this overrides the default action name inference
   * (`"set:key1,key2"`).
   *
   * @param partial - The partial state being applied.
   * @returns A string action name.
   */
  readonly actionName?: (partial: Record<string, unknown>) => string;
};

/**
 * A console-like interface for dependency injection in logger tests.
 *
 * @example
 * ```typescript
 * import { logger } from '@stateloom/devtools';
 *
 * const mockLogger: LoggerInterface = {
 *   log: vi.fn(),
 *   group: vi.fn(),
 *   groupCollapsed: vi.fn(),
 *   groupEnd: vi.fn(),
 * };
 *
 * const l = logger({ logger: mockLogger });
 * ```
 */
export type LoggerInterface = {
  /** Log a message. */
  log(...args: unknown[]): void;
  /** Start an expanded group. */
  group(...args: unknown[]): void;
  /** Start a collapsed group. */
  groupCollapsed(...args: unknown[]): void;
  /** End the current group. */
  groupEnd(): void;
};

/**
 * Configuration options for the logger middleware.
 *
 * @example
 * ```typescript
 * import { logger } from '@stateloom/devtools';
 *
 * const l = logger({ collapsed: false, diff: true });
 * ```
 */
export type LoggerOptions = {
  /**
   * Display name for the logger output.
   *
   * @defaultValue `"StateLoom"`
   */
  readonly name?: string;

  /**
   * Whether to use collapsed console groups.
   *
   * @defaultValue `true`
   */
  readonly collapsed?: boolean;

  /**
   * Whether to show a shallow diff of changed keys.
   *
   * @defaultValue `false`
   */
  readonly diff?: boolean;

  /**
   * Whether the logger is enabled.
   *
   * @defaultValue `true`
   */
  readonly enabled?: boolean;

  /**
   * Custom console-like logger for dependency injection.
   *
   * @defaultValue `console`
   */
  readonly logger?: LoggerInterface;

  /**
   * Custom function to derive the action name from a partial state update.
   *
   * @param partial - The partial state being applied.
   * @returns A string action name.
   */
  readonly actionName?: (partial: Record<string, unknown>) => string;
};

// ---------------------------------------------------------------------------
// Middleware return types
// ---------------------------------------------------------------------------

/**
 * Devtools middleware instance.
 *
 * Structurally compatible with `Middleware<T>` from `@stateloom/store`,
 * so it can be passed directly in a store's `middleware` array.
 *
 * @typeParam T - The store state type.
 */
export type DevtoolsMiddleware<T> = {
  /** Unique name identifying this middleware (`"devtools"`). */
  readonly name: string;

  /** Called once after the store is fully initialized. */
  readonly init: (api: MiddlewareAPI<T>) => void;

  /** Intercept a state update to send actions to the extension. */
  readonly onSet: (api: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>) => void;

  /** Called when the store is destroyed. Disconnects from the extension. */
  readonly onDestroy: (api: MiddlewareAPI<T>) => void;
};

/**
 * Logger middleware instance.
 *
 * Structurally compatible with `Middleware<T>` from `@stateloom/store`,
 * so it can be passed directly in a store's `middleware` array.
 *
 * @typeParam T - The store state type.
 */
export type LoggerMiddleware<T> = {
  /** Unique name identifying this middleware (`"logger"`). */
  readonly name: string;

  /** Intercept a state update to log prev/next state. */
  readonly onSet: (api: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>) => void;
};

// ---------------------------------------------------------------------------
// Inspect types
// ---------------------------------------------------------------------------

/**
 * Event types emitted by the inspect system.
 *
 * Uses `as const` object pattern instead of enums.
 */
export const InspectEventType = {
  SET: 'set',
  INIT: 'init',
  DESTROY: 'destroy',
} as const;

/** Union of all inspect event type values. */
export type InspectEventTypeValue = (typeof InspectEventType)[keyof typeof InspectEventType];

/**
 * An event emitted to inspect callbacks.
 *
 * @example
 * ```typescript
 * import { inspect } from '@stateloom/devtools';
 *
 * inspect((event) => {
 *   if (event.type === 'set') {
 *     console.log(event.storeName, event.action, event.state);
 *   }
 * });
 * ```
 */
export type InspectEvent = {
  /** The event type. */
  readonly type: InspectEventTypeValue;
  /** The store name (from devtools options). */
  readonly storeName: string;
  /** The action name (for `"set"` events). */
  readonly action?: string;
  /** The current state snapshot. */
  readonly state: unknown;
  /** The previous state (for `"set"` events). */
  readonly prevState?: unknown;
  /** Timestamp of the event. */
  readonly timestamp: number;
};

/**
 * Callback registered with `inspect()`.
 *
 * @param event - The inspect event payload.
 */
export type InspectCallback = (event: InspectEvent) => void;
