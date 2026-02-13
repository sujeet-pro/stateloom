'use client';

import { useSignal } from '@stateloom/react';
import { count, doubled, increment, decrement, reset } from '@/state/counter';

/**
 * Client-side counter component.
 * Demonstrates: useSignal with signals and computed values.
 */
export function Counter() {
  const value = useSignal(count);
  const doubleValue = useSignal(doubled);

  return (
    <section style={sectionStyle}>
      <h2>Counter</h2>
      <p>
        Count: <strong>{value}</strong>
      </p>
      <p>
        Doubled: <strong>{doubleValue}</strong>
      </p>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button onClick={decrement} style={buttonStyle}>
          -1
        </button>
        <button onClick={increment} style={buttonStyle}>
          +1
        </button>
        <button onClick={reset} style={buttonStyle}>
          Reset
        </button>
      </div>
    </section>
  );
}

const sectionStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e0e0e0',
  borderRadius: '8px',
  padding: '1.5rem',
  marginBottom: '1.5rem',
};

const buttonStyle: React.CSSProperties = {
  padding: '0.4rem 0.8rem',
  border: '1px solid #ccc',
  borderRadius: '4px',
  background: '#fff',
  cursor: 'pointer',
};
