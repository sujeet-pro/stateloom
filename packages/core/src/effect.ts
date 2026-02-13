import {
  type ConsumerNode,
  type RunnableConsumer,
  DIRTY,
  MAYBE_DIRTY,
  DISPOSED,
  startTracking,
  endTracking,
  removeAllDeps,
  checkSourcesChanged,
  scheduleEffect,
} from './graph.js';

/**
 * Effect implementation. Implements `RunnableConsumer` so the
 * graph scheduler can invoke `run()` during effect flushing.
 * Public graph fields (`firstDep`, `lastDep`, `flags`) are
 * required by the graph algorithm.
 */
class EffectImpl implements RunnableConsumer {
  readonly #fn: () => (() => void) | undefined;
  #cleanup: (() => void) | undefined;

  // Consumer node (public fields for graph access)
  firstDep: ConsumerNode['firstDep'];
  lastDep: ConsumerNode['lastDep'];
  flags: number;

  constructor(fn: () => (() => void) | undefined) {
    this.#fn = fn;
    this.#cleanup = undefined;
    this.firstDep = undefined;
    this.lastDep = undefined;
    this.flags = DIRTY;

    // Execute synchronously on creation
    this.run();
  }

  /** Schedule this effect for re-execution when a dependency changes. */
  notify(): void {
    scheduleEffect(this);
  }

  /**
   * Execute the effect body. Handles three states:
   * - DISPOSED: no-op
   * - MAYBE_DIRTY: check if sources actually changed first
   * - DIRTY: always re-execute
   */
  run(): void {
    if (this.flags & DISPOSED) return;

    const dirtyFlags = this.flags & (DIRTY | MAYBE_DIRTY);
    if (dirtyFlags === 0) return;

    // If MAYBE_DIRTY, check whether sources actually changed
    if (dirtyFlags === MAYBE_DIRTY) {
      if (!checkSourcesChanged(this)) {
        this.flags &= ~MAYBE_DIRTY;
        return;
      }
    }

    // Run cleanup from previous execution
    this.#runCleanup();

    startTracking(this);
    let result: (() => void) | undefined;
    try {
      result = this.#fn();
    } catch (err) {
      endTracking(this);
      throw err;
    }
    endTracking(this);

    if (typeof result === 'function') {
      this.#cleanup = result;
    }
  }

  /** Execute the cleanup function from the previous run, if any. */
  #runCleanup(): void {
    const cleanup = this.#cleanup;
    if (cleanup !== undefined) {
      this.#cleanup = undefined;
      cleanup();
    }
  }

  /** Permanently stop this effect and release all dependencies. */
  dispose(): void {
    if (this.flags & DISPOSED) return;
    this.flags |= DISPOSED;
    this.#runCleanup();
    removeAllDeps(this);
  }
}

/**
 * Create a side-effect that auto-tracks dependencies and re-runs when they change.
 *
 * The effect runs synchronously on creation. Each `signal.set()` call wraps
 * its propagation in an internal batch, so effects also re-execute **synchronously**
 * at the end of the `set()` call. When inside an explicit `batch()`, re-execution
 * is deferred until the outermost batch completes.
 *
 * If `fn` returns a function, it is treated as a cleanup function called
 * before each re-execution and on dispose.
 *
 * @param fn - The effect function. Called immediately on creation, then
 *   re-executed synchronously whenever a tracked dependency changes via
 *   `signal.set()`. May return a cleanup function that runs before the next
 *   execution and when the effect is disposed.
 * @returns A dispose function that stops the effect permanently and runs
 *   the final cleanup.
 *
 * @example Basic effect
 * ```typescript
 * import { signal, effect } from '@stateloom/core';
 *
 * const count = signal(0);
 *
 * const dispose = effect(() => {
 *   console.log('Count is:', count.get());
 * });
 * // Console: "Count is: 0" (runs immediately)
 *
 * count.set(1);
 * // Console: "Count is: 1" (re-runs on next microtask)
 *
 * dispose(); // Stop the effect
 * ```
 *
 * @example With cleanup
 * ```typescript
 * import { signal, effect } from '@stateloom/core';
 *
 * const url = signal('/api/data');
 *
 * const dispose = effect(() => {
 *   const controller = new AbortController();
 *   fetch(url.get(), { signal: controller.signal });
 *
 *   return () => controller.abort(); // cleanup: cancel in-flight request
 * });
 * ```
 *
 * @remarks
 * - The initial run is synchronous. Re-executions are also synchronous — they run
 *   at the end of the triggering `signal.set()` call (which wraps in an internal batch).
 * - Inside an explicit `batch()`, effect re-execution is deferred until the outermost
 *   batch completes.
 * - **Important**: Without `batch()`, each `signal.set()` triggers immediate effect
 *   re-execution. If you update multiple related signals, use `batch()` to avoid
 *   effects seeing intermediate states.
 * - Effects track dependencies dynamically — if a branch is not taken, dependencies
 *   in that branch are not tracked.
 * - `dispose()` is idempotent — calling it multiple times has no additional effect.
 * - Errors thrown in `fn` propagate to the caller.
 *
 * @see {@link signal} for reactive values that effects can depend on
 * @see {@link computed} for derived values (prefer over effects for pure derivations)
 * @see {@link batch} for coalescing writes that trigger effect re-execution
 */
export function effect(fn: () => (() => void) | undefined): () => void {
  const impl = new EffectImpl(fn);
  return () => {
    impl.dispose();
  };
}
