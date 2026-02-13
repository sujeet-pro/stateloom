// ---- Dirty state flags ----

/** Consumer is up-to-date — no recomputation needed. */
export const CLEAN = 0;
/** Consumer may be dirty — needs source version check before recomputing. */
export const MAYBE_DIRTY = 1;
/** Consumer is definitely dirty — must recompute on next read. */
export const DIRTY = 2;

// ---- Bitwise scheduling flags ----

/** Effect has been queued for execution and should not be re-queued. */
export const NOTIFIED = 4;
/** Effect has been permanently disposed and should never run again. */
export const DISPOSED = 8;

// ---- Dependency link ----

/**
 * Shared node between a source and a consumer.
 *
 * Each Link participates in two doubly-linked lists simultaneously:
 *   1. The source's subscriber list (`prevSub` / `nextSub`)
 *   2. The consumer's dependency list (`prevDep` / `nextDep`)
 *
 * This allows O(1) add/remove without `Set` allocation overhead.
 * During re-evaluation, existing links are reused to avoid garbage creation.
 *
 * @internal
 */
export type Link = {
  source: SourceNode;
  consumer: ConsumerNode;
  /** Previous link in the source's subscriber list. */
  prevSub: Link | undefined;
  /** Next link in the source's subscriber list. */
  nextSub: Link | undefined;
  /** Previous link in the consumer's dependency list. */
  prevDep: Link | undefined;
  /** Next link in the consumer's dependency list. */
  nextDep: Link | undefined;
  /** Source version when this link was last validated. */
  version: number;
};

// ---- Source node ----

/**
 * Base for signal and computed (things that can be depended on).
 * Maintains a doubly-linked subscriber list.
 *
 * @internal
 */
export type SourceNode = {
  /** First link in the subscriber list. */
  firstSub: Link | undefined;
  /** Last link in the subscriber list. */
  lastSub: Link | undefined;
  /** Monotonically increasing version, bumped on each value change. */
  version: number;
};

// ---- Consumer node ----

/**
 * Base for computed and effect (things that track dependencies).
 * Maintains a doubly-linked dependency list and dirty state flags.
 *
 * @internal
 */
export type ConsumerNode = {
  /** First link in the dependency list. */
  firstDep: Link | undefined;
  /** Last link in the dependency list. */
  lastDep: Link | undefined;
  /** Bitwise flags: combination of CLEAN, MAYBE_DIRTY, DIRTY, NOTIFIED, DISPOSED. */
  flags: number;
  /** Called when transitioning from CLEAN to dirty during propagation. */
  notify(): void;
};

// ---- Refreshable source (computed) ----

/**
 * A source node that can be refreshed (pull-based recomputation).
 * Used by computed nodes that lazily recompute when read.
 *
 * @internal
 */
export type RefreshableSource = {
  /** Recompute the source's value if stale. */
  refresh(): void;
} & SourceNode;

/** Type guard for RefreshableSource. */
function isRefreshable(source: SourceNode): source is RefreshableSource {
  // SAFETY: Type guard narrows SourceNode to RefreshableSource by checking
  // for the presence of the `refresh` method. The cast is needed to access
  // the property for the runtime check.
  return typeof (source as RefreshableSource).refresh === 'function';
}

// =========================================================================
// Tracking context
// =========================================================================

/** Saved tracking frame for nested computed/effect evaluations. */
type TrackingFrame = {
  readonly consumer: ConsumerNode | undefined;
  readonly oldHead: Link | undefined;
  readonly oldCursor: Link | undefined;
};

/** The consumer currently being evaluated. */
let currentConsumer: ConsumerNode | undefined;
/** Head of the old dependency chain during re-evaluation. */
let oldHead: Link | undefined;
/** Cursor into the old dependency chain for fast-path reuse. */
let oldCursor: Link | undefined;
/** Stack of saved tracking frames for nested evaluations. */
const trackingStack: TrackingFrame[] = [];

/**
 * Begin dependency tracking for a consumer.
 *
 * Saves the previous context (for nested tracking) and prepares
 * to recycle existing dependency links. Call `endTracking()` when
 * the evaluation is complete.
 *
 * @param consumer - The consumer node being evaluated.
 *
 * @internal
 */
export function startTracking(consumer: ConsumerNode): void {
  trackingStack.push({ consumer: currentConsumer, oldHead, oldCursor });

  currentConsumer = consumer;
  oldHead = consumer.firstDep;
  oldCursor = consumer.firstDep;
  consumer.firstDep = undefined;
  consumer.lastDep = undefined;
}

/**
 * Record a dependency on `source` for the current consumer.
 *
 * Reuses existing links when possible: if the cursor matches the
 * source (same-order access), the link is spliced from the old chain
 * and appended in O(1). Otherwise, falls back to a linear search
 * of the old chain, and finally creates a new link if not found.
 *
 * @param source - The source node being read.
 *
 * @internal
 */
export function track(source: SourceNode): void {
  if (currentConsumer === undefined) return;

  // Fast path: cursor matches this source
  if (oldCursor?.source === source) {
    const link = oldCursor;
    oldCursor = link.nextDep;
    spliceFromOldChain(link);
    appendDep(currentConsumer, link);
    link.version = source.version;
    return;
  }

  // Slow path: search old chain
  let search = oldHead;
  while (search !== undefined) {
    if (search.source === source) {
      if (search === oldCursor) {
        oldCursor = search.nextDep;
      }
      spliceFromOldChain(search);
      appendDep(currentConsumer, search);
      search.version = source.version;
      return;
    }
    search = search.nextDep;
  }

  // Not found: create new link and subscribe to source
  const link: Link = {
    source,
    consumer: currentConsumer,
    prevSub: undefined,
    nextSub: undefined,
    prevDep: undefined,
    nextDep: undefined,
    version: source.version,
  };

  appendDep(currentConsumer, link);
  addSub(source, link);
}

/**
 * Finish dependency tracking. Removes stale dependencies remaining
 * in the old chain and restores the previous tracking context.
 *
 * @param consumer - The consumer that was being evaluated.
 *
 * @internal
 */
export function endTracking(consumer: ConsumerNode): void {
  // Remove stale deps remaining in old chain
  let stale = oldHead;
  while (stale !== undefined) {
    const next = stale.nextDep;
    removeSub(stale);
    stale.prevDep = undefined;
    stale.nextDep = undefined;
    stale = next;
  }

  consumer.flags = CLEAN;

  // Restore previous context
  const frame = trackingStack.pop();
  if (frame !== undefined) {
    currentConsumer = frame.consumer;
    oldHead = frame.oldHead;
    oldCursor = frame.oldCursor;
  } else {
    currentConsumer = undefined;
    oldHead = undefined;
    oldCursor = undefined;
  }
}

// =========================================================================
// Link list operations
// =========================================================================

/** Remove `link` from the old deps chain during tracking. */
function spliceFromOldChain(link: Link): void {
  const prev = link.prevDep;
  const next = link.nextDep;

  if (prev !== undefined) {
    prev.nextDep = next;
  } else {
    oldHead = next;
  }

  if (next !== undefined) {
    next.prevDep = prev;
  }

  link.prevDep = undefined;
  link.nextDep = undefined;
}

/** Append `link` to the consumer's dependency list tail. */
function appendDep(consumer: ConsumerNode, link: Link): void {
  link.prevDep = consumer.lastDep;
  link.nextDep = undefined;

  if (consumer.lastDep !== undefined) {
    consumer.lastDep.nextDep = link;
  } else {
    consumer.firstDep = link;
  }
  consumer.lastDep = link;
}

/** Append `link` to the source's subscriber list tail. */
function addSub(source: SourceNode, link: Link): void {
  link.prevSub = source.lastSub;
  link.nextSub = undefined;

  if (source.lastSub !== undefined) {
    source.lastSub.nextSub = link;
  } else {
    source.firstSub = link;
  }
  source.lastSub = link;
}

/** Remove `link` from its source's subscriber list. */
function removeSub(link: Link): void {
  const prev = link.prevSub;
  const next = link.nextSub;

  if (prev !== undefined) {
    prev.nextSub = next;
  } else {
    link.source.firstSub = next;
  }

  if (next !== undefined) {
    next.prevSub = prev;
  } else {
    link.source.lastSub = prev;
  }

  link.prevSub = undefined;
  link.nextSub = undefined;
}

/**
 * Disconnect a consumer from all its sources.
 *
 * Removes every link in the consumer's dependency list from the
 * corresponding source's subscriber list. Used by `effect.dispose()`.
 *
 * @param consumer - The consumer to disconnect.
 *
 * @internal
 */
export function removeAllDeps(consumer: ConsumerNode): void {
  let link = consumer.firstDep;
  while (link !== undefined) {
    const next = link.nextDep;
    removeSub(link);
    link.prevDep = undefined;
    link.nextDep = undefined;
    link = next;
  }
  consumer.firstDep = undefined;
  consumer.lastDep = undefined;
}

// =========================================================================
// Dirty propagation
// =========================================================================

/**
 * Propagate change notifications from a source to all its subscribers.
 *
 * Marks direct subscribers as DIRTY and calls their `notify()` method.
 * If a subscriber is already MAYBE_DIRTY, upgrades it to DIRTY without
 * re-notifying.
 *
 * @param source - The source node that changed.
 *
 * @internal
 */
export function propagateChange(source: SourceNode): void {
  let link = source.firstSub;
  while (link !== undefined) {
    const consumer = link.consumer;
    const prevFlags = consumer.flags & (DIRTY | MAYBE_DIRTY);

    if (prevFlags === 0) {
      // Was CLEAN -> mark DIRTY and notify
      consumer.flags |= DIRTY;
      consumer.notify();
    } else if (!(prevFlags & DIRTY)) {
      // Was MAYBE_DIRTY -> upgrade to DIRTY (no re-notify needed)
      consumer.flags = (consumer.flags & ~MAYBE_DIRTY) | DIRTY;
    }
    link = link.nextSub;
  }
}

/**
 * Propagate MAYBE_DIRTY downstream from a computed source.
 *
 * Called by computed nodes when they are notified of upstream changes.
 * MAYBE_DIRTY indicates that a source *might* have changed — the consumer
 * must check source versions before deciding to recompute.
 *
 * @param source - The computed source propagating uncertainty.
 *
 * @internal
 */
export function propagateMaybeDirty(source: SourceNode): void {
  let link = source.firstSub;
  while (link !== undefined) {
    const consumer = link.consumer;

    if ((consumer.flags & (DIRTY | MAYBE_DIRTY)) === 0) {
      consumer.flags |= MAYBE_DIRTY;
      consumer.notify();
    }
    link = link.nextSub;
  }
}

/**
 * Walk a consumer's dependency list and check whether any source has
 * actually changed.
 *
 * For computed sources, calls `refresh()` to ensure they are up-to-date
 * before comparing versions. This is the "pull" phase of the hybrid algorithm.
 *
 * @param consumer - The consumer to check.
 * @returns `true` if at least one source version has changed.
 *
 * @internal
 */
export function checkSourcesChanged(consumer: ConsumerNode): boolean {
  let link = consumer.firstDep;
  while (link !== undefined) {
    const source = link.source;

    if (isRefreshable(source)) {
      source.refresh();
    }

    if (source.version !== link.version) {
      return true;
    }
    link = link.nextDep;
  }
  return false;
}

// =========================================================================
// Batch management
// =========================================================================

/** Nesting depth of active batches. */
let batchDepth = 0;

/**
 * Increment the batch depth counter.
 *
 * @internal
 */
export function startBatch(): void {
  batchDepth++;
}

/**
 * Decrement the batch depth counter. When the outermost batch ends
 * (depth reaches 0), flushes all pending notifications and effects.
 *
 * @internal
 */
export function endBatch(): void {
  batchDepth--;
  if (batchDepth === 0) {
    flushNotifications();
    flushEffects();
  }
}

/**
 * Check whether code is executing inside a batch.
 *
 * @returns `true` if inside a `batch()` call.
 *
 * @internal
 */
export function isBatching(): boolean {
  return batchDepth > 0;
}

// =========================================================================
// Subscriber notification queue (synchronous callbacks from .subscribe())
// =========================================================================

/** Queue of pending subscriber notification callbacks. */
const pendingNotifications: (() => void)[] = [];

/**
 * Either run `fn` immediately (non-batched) or queue it for batch flush.
 *
 * Subscriber notifications (`.subscribe()` callbacks) use this to defer
 * during batches while remaining synchronous outside of batches.
 *
 * @param fn - The notification callback to execute or queue.
 *
 * @internal
 */
export function queueNotification(fn: () => void): void {
  if (batchDepth > 0) {
    pendingNotifications.push(fn);
  } else {
    fn();
  }
}

/** Flush all pending subscriber notifications. Processes in order. */
function flushNotifications(): void {
  // Process in order; new notifications added during flush are appended
  while (pendingNotifications.length > 0) {
    const batch = pendingNotifications.splice(0);
    for (const fn of batch) {
      fn();
    }
  }
}

// =========================================================================
// Effect scheduling
// =========================================================================

/**
 * A consumer node that can be scheduled for execution.
 * Effects implement this interface so the scheduler can call `run()`.
 *
 * @internal
 */
export type RunnableConsumer = {
  /** Execute the effect body with dependency tracking. */
  run(): void;
} & ConsumerNode;

/** Queue of effects pending execution. */
const pendingEffects: RunnableConsumer[] = [];
/** Whether effects are currently being flushed. */
let isFlushing = false;
/** Whether a microtask has been scheduled to flush effects. */
let isFlushScheduled = false;

/**
 * Schedule an effect for execution.
 *
 * Uses `queueMicrotask` when outside a batch; defers to batch flush
 * otherwise. Deduplicates via the NOTIFIED flag — an effect that is
 * already scheduled will not be queued again.
 *
 * @param consumer - The effect to schedule.
 *
 * @internal
 */
export function scheduleEffect(consumer: RunnableConsumer): void {
  if (consumer.flags & NOTIFIED) return;
  if (consumer.flags & DISPOSED) return;
  consumer.flags |= NOTIFIED;
  pendingEffects.push(consumer);

  if (batchDepth === 0 && !isFlushScheduled && !isFlushing) {
    isFlushScheduled = true;
    queueMicrotask(() => {
      isFlushScheduled = false;
      flushEffects();
    });
  }
}

/**
 * Flush all pending effects. Supports effects that schedule more effects
 * during their execution (processes until the queue is empty).
 */
function flushEffects(): void {
  if (isFlushing) return;
  isFlushing = true;

  // Use splice to support effects that schedule more effects during flush
  while (pendingEffects.length > 0) {
    const batch = pendingEffects.splice(0);
    for (const consumer of batch) {
      if (!(consumer.flags & DISPOSED)) {
        consumer.flags &= ~NOTIFIED;
        consumer.run();
      }
    }
  }

  isFlushing = false;
}
