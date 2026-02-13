import { Counter } from '@/components/Counter';

export default function CounterPage() {
  return (
    <div>
      <p style={{ color: '#666', marginBottom: '1rem' }}>
        Demonstrates <code>useSignal</code> with core signals and computed values. All state
        management happens client-side.
      </p>
      <Counter />
    </div>
  );
}
