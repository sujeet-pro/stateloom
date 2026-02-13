import { useSignal } from '@stateloom/react';
import { batch } from '@stateloom/core';
import { count, doubled } from '../state/counter.js';

/**
 * Counter component demonstrating useSignal with signals and computed.
 */
export function Counter() {
  const value = useSignal(count);
  const double = useSignal(doubled);

  return (
    <section>
      <h2>Counter (useSignal + Computed + Batch)</h2>
      <p>
        Count: <span className="value">{value}</span>
      </p>
      <p>Doubled: {double}</p>
      <div>
        <button
          onClick={() => {
            count.set(value - 1);
          }}
        >
          -1
        </button>
        <button
          onClick={() => {
            count.set(value + 1);
          }}
        >
          +1
        </button>
        <button
          onClick={() => {
            batch(() => {
              for (let i = 0; i < 5; i++) {
                count.set(count.get() + 1);
              }
            });
          }}
        >
          +5 (batched)
        </button>
        <button
          onClick={() => {
            count.set(0);
          }}
        >
          Reset
        </button>
      </div>
    </section>
  );
}
