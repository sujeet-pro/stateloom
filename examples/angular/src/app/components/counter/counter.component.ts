import { Component, type Signal as AngularSignal } from '@angular/core';
import { toAngularSignal, toObservable } from '@stateloom/angular';
import type { Observable } from 'rxjs';
import { count, doubled, increment, decrement, reset } from '../../state/counter.js';
import { CodeBlockComponent } from '../code-block/code-block.component';
import { CODE_SNIPPETS } from '../../code-snippets';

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
  imports: [CodeBlockComponent],
  template: `
    <div class="sl-page-header">
      <h1>Signals & Computed</h1>
      <p>Reactive primitives with signal() and computed() bridged to Angular signals.</p>
      <div class="sl-badges">
        <span class="sl-badge">&#64;stateloom/core</span>
        <span class="sl-badge">&#64;stateloom/angular</span>
      </div>
    </div>

    <div class="sl-demo-card">
      <h2>Live Demo</h2>
      <p>Count (Angular signal): {{ countSig() }}</p>
      <p>Doubled (Angular signal): {{ doubledSig() }}</p>
      <div>
        <button (click)="onDecrement()">-1</button>
        <button (click)="onIncrement()">+1</button>
        <button (click)="onReset()">Reset</button>
      </div>
    </div>

    <app-code-block title="State — state/counter.ts" [code]="snippets.counterState" />
    <app-code-block title="Component — counter.component.ts" [code]="snippets.counterComponent" />

    <div class="sl-info-box">
      <h3>How it works</h3>
      <ul>
        <li><code>signal(0)</code> creates a reactive primitive holding the count value.</li>
        <li>
          <code>computed(() => count.get() * 2)</code> derives a doubled value that updates
          automatically.
        </li>
        <li>
          <code>toAngularSignal()</code> bridges StateLoom signals to Angular's signal system for
          template binding.
        </li>
        <li>
          <code>toObservable()</code> converts any StateLoom signal into an RxJS Observable for
          stream-based consumers.
        </li>
      </ul>
    </div>
  `,
})
export class CounterComponent {
  readonly snippets = CODE_SNIPPETS;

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
