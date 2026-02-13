import { Component, type Signal as AngularSignal } from '@angular/core';
import { toAngularSignal, toObservable } from '@stateloom/angular';
import type { Observable } from 'rxjs';
import { count, doubled, increment, decrement, reset } from '../../state/counter.js';

/**
 * Counter component demonstrating:
 * - `toAngularSignal`: bridging StateLoom signals to Angular signals
 * - `toObservable`: bridging StateLoom signals to RxJS Observables
 * - Angular signals in templates via `()` invocation
 * - RxJS Observable integration via `async` pipe
 */
@Component({
  selector: 'app-counter',
  standalone: true,
  template: `
    <section>
      <h2>Counter (toAngularSignal + toObservable)</h2>
      <p>Count (Angular signal): {{ countSig() }}</p>
      <p>Doubled (Angular signal): {{ doubledSig() }}</p>
      <div>
        <button (click)="onDecrement()">-1</button>
        <button (click)="onIncrement()">+1</button>
        <button (click)="onReset()">Reset</button>
      </div>
    </section>
  `,
})
export class CounterComponent {
  /** StateLoom signal bridged to an Angular signal via toAngularSignal. */
  readonly countSig: AngularSignal<number> = toAngularSignal(count);
  readonly doubledSig: AngularSignal<number> = toAngularSignal(doubled);

  /** RxJS Observable for consumers that prefer streams. */
  readonly count$: Observable<number> = toObservable(count);

  onIncrement(): void {
    increment();
  }

  onDecrement(): void {
    decrement();
  }

  onReset(): void {
    reset();
  }
}
