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
 * Listener callback for store state changes.
 *
 * @typeParam T - The store state type.
 */
export type Listener<T> = (state: T, prevState: T) => void;

/**
 * Public set function supporting partial objects and updater functions.
 *
 * @typeParam T - The store state type.
 */
type SetStateFn<T> = (partial: Partial<T> | ((state: T) => Partial<T>)) => void;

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
// Public API types
// ---------------------------------------------------------------------------

/**
 * Metadata provided to `onStateChange` after each state update.
 *
 * @typeParam T - The store state type.
 */
export type StateChangeMetadata<T> = {
  /** Store middleware name (`"telemetry"`). */
  readonly name: string;

  /** Previous state before the update. */
  readonly prevState: T;

  /** New state after the update. */
  readonly nextState: T;

  /** The partial state object that was applied. */
  readonly partial: Partial<T>;

  /** ISO 8601 timestamp when the state change was committed. */
  readonly timestamp: string;

  /** Duration of the state transition in milliseconds. */
  readonly durationMs: number;

  /** Monotonically increasing counter of total state changes (including filtered). */
  readonly changeCount: number;
};

/**
 * Metadata provided to `onInit` when the store initializes.
 */
export type InitMetadata = {
  /** Store middleware name (`"telemetry"`). */
  readonly name: string;

  /** ISO 8601 timestamp when initialization occurred. */
  readonly timestamp: string;
};

/**
 * Metadata provided to `onSubscribe` when a new subscription is added.
 */
export type SubscriptionMetadata = {
  /** Store middleware name (`"telemetry"`). */
  readonly name: string;

  /** Total number of subscriptions observed since creation. */
  readonly totalSubscriptions: number;

  /** ISO 8601 timestamp when the subscription occurred. */
  readonly timestamp: string;
};

/**
 * Error context provided to the `onError` callback.
 *
 * @typeParam T - The store state type.
 */
export type ErrorContext<T> = {
  /** The error that was caught. */
  readonly error: unknown;

  /** Which callback threw the error. */
  readonly source: 'onStateChange' | 'onInit' | 'onSubscribe' | 'filter';

  /** Current store state at the time of the error (if available). */
  readonly state: T | undefined;
};

/**
 * Configuration options for the telemetry middleware.
 *
 * All callbacks are optional. When omitted, that hook is simply not invoked.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * import { telemetry } from '@stateloom/telemetry';
 *
 * const t = telemetry<MyState>({
 *   onStateChange: (meta) => console.log('Changed:', meta.durationMs),
 *   onError: (ctx) => console.error('Telemetry error:', ctx.error),
 * });
 * ```
 */
export type TelemetryOptions<T> = {
  /**
   * Called after each state change (unless filtered or disabled).
   *
   * @param metadata - Details about the state transition.
   */
  readonly onStateChange?: (metadata: StateChangeMetadata<T>) => void;

  /**
   * Called when the store initializes (unless disabled).
   *
   * @param initialState - The store's initial state.
   * @param metadata - Initialization metadata.
   */
  readonly onInit?: (initialState: T, metadata: InitMetadata) => void;

  /**
   * Called when a new subscription is added (unless disabled).
   *
   * @param metadata - Subscription metadata.
   */
  readonly onSubscribe?: (metadata: SubscriptionMetadata) => void;

  /**
   * Called when any telemetry callback throws an error.
   *
   * If `onError` itself throws, the error is swallowed silently.
   * Telemetry must never crash the application.
   *
   * @param context - Error details including source and state.
   */
  readonly onError?: (context: ErrorContext<T>) => void;

  /**
   * Predicate to control which state changes trigger `onStateChange`.
   *
   * When provided, `onStateChange` fires only when `filter` returns `true`.
   * The `changeCount` still increments regardless of filter results.
   *
   * @param prevState - State before the change.
   * @param nextState - State after the change.
   * @param partial - The partial that was applied.
   * @returns `true` to fire `onStateChange`, `false` to skip.
   */
  readonly filter?: (prevState: T, nextState: T, partial: Partial<T>) => boolean;
};

/**
 * Telemetry middleware instance with runtime enable/disable controls.
 *
 * Structurally compatible with `Middleware<T>` from `@stateloom/store`,
 * so it can be passed directly in a store's `middleware` array.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * import { telemetry } from '@stateloom/telemetry';
 * import type { TelemetryMiddleware } from '@stateloom/telemetry';
 * import { createStore } from '@stateloom/store';
 *
 * interface AppState { count: number }
 *
 * const t: TelemetryMiddleware<AppState> = telemetry<AppState>({
 *   onStateChange: (meta) => console.log(meta.durationMs),
 * });
 *
 * const store = createStore(
 *   (set) => ({ count: 0 }),
 *   { middleware: [t] },
 * );
 *
 * t.setEnabled(false); // pause telemetry
 * ```
 */
export type TelemetryMiddleware<T> = {
  /** Unique name identifying this middleware (`"telemetry"`). */
  readonly name: string;

  /**
   * Called once after the store is fully initialized.
   *
   * @param api - The store API for reading/writing state.
   */
  readonly init: (api: MiddlewareAPI<T>) => void;

  /**
   * Intercept a state update to measure and report telemetry.
   *
   * @param api - The store API for reading state.
   * @param next - Pass control to the next middleware or the raw set.
   * @param partial - The resolved partial state being applied.
   */
  readonly onSet: (api: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>) => void;

  /**
   * Track subscriptions and optionally fire the `onSubscribe` callback.
   *
   * @param api - The store API.
   * @param listener - The original listener to wrap.
   * @returns The listener (unchanged).
   */
  readonly onSubscribe: (api: MiddlewareAPI<T>, listener: Listener<T>) => Listener<T>;

  /**
   * Called when the store is destroyed. Resets internal counters.
   *
   * @param api - The store API.
   */
  readonly onDestroy: (api: MiddlewareAPI<T>) => void;

  /**
   * Enable or disable telemetry at runtime.
   *
   * When disabled, `next()` is still called (state updates are never blocked),
   * but telemetry callbacks are skipped. Counters continue to increment.
   *
   * @param enabled - `true` to enable, `false` to disable.
   */
  setEnabled(enabled: boolean): void;

  /**
   * Check whether telemetry is currently enabled.
   *
   * @returns `true` if telemetry callbacks are active, `false` if paused.
   */
  isEnabled(): boolean;
};
