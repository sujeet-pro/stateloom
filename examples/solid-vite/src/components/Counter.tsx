import { useSignal } from '@stateloom/solid';
import { count, doubled, increment, decrement, reset } from '../stores/counter';

export function Counter() {
  const countVal = useSignal(count);
  const doubledVal = useSignal(doubled);

  return (
    <div class="card">
      <h2>Counter (signal + computed)</h2>
      <p>
        Count: <strong>{countVal()}</strong>
      </p>
      <p>
        Doubled: <strong>{doubledVal()}</strong>
      </p>
      <div class="button-group">
        <button onClick={decrement}>-</button>
        <button onClick={reset}>Reset</button>
        <button onClick={increment}>+</button>
      </div>
    </div>
  );
}
