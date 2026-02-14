import { Component, type Signal as AngularSignal } from '@angular/core';
import { toAngularSignal, fromObservable } from '@stateloom/angular';
import { interval, map, startWith } from 'rxjs';
import { nameAtom, ageAtom, emailAtom, summaryAtom } from '../../state/user.js';
import { CodeBlockComponent } from '../code-block/code-block.component';
import { CODE_SNIPPETS } from '../../code-snippets';

/**
 * User profile component demonstrating:
 * - `toAngularSignal` with atoms
 * - `fromObservable`: bridging an RxJS Observable into a StateLoom Subscribable
 * - `toObservable` + RxJS operators: deriving streams from StateLoom sources
 */
@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [CodeBlockComponent],
  template: `
    <div class="sl-page-header">
      <h1>Atom</h1>
      <p>Jotai-like bottom-up atoms with derived computations and RxJS interop.</p>
      <div class="sl-badges">
        <span class="sl-badge">&#64;stateloom/atom</span>
        <span class="sl-badge">&#64;stateloom/angular</span>
      </div>
    </div>

    <div class="sl-demo-card">
      <h2>Live Demo</h2>
      <div>
        <label
          >Name:
          <input [value]="name()" (input)="onNameChange($event)" />
        </label>
      </div>
      <div>
        <label
          >Age:
          <input type="number" [value]="age()" (input)="onAgeChange($event)" />
        </label>
      </div>
      <div>
        <label
          >Email:
          <input [value]="email()" (input)="onEmailChange($event)" />
        </label>
      </div>
      <p><strong>Summary:</strong> {{ summary() }}</p>
      <p><strong>Uptime (fromObservable):</strong> {{ uptime() }}s</p>
    </div>

    <app-code-block title="State — state/user.ts" [code]="snippets.userState" />
    <app-code-block title="Component — user-profile.component.ts" [code]="snippets.userComponent" />

    <div class="sl-info-box">
      <h3>How it works</h3>
      <ul>
        <li><code>atom()</code> creates independent reactive atoms — each holds a single value.</li>
        <li>
          <code>derived()</code> computes values from multiple atoms, re-evaluating when
          dependencies change.
        </li>
        <li>
          <code>toAngularSignal()</code> bridges atoms to Angular signals for template binding.
        </li>
        <li>
          <code>fromObservable()</code> converts an RxJS Observable into a StateLoom Subscribable,
          enabling bidirectional interop.
        </li>
      </ul>
    </div>
  `,
})
export class UserProfileComponent {
  readonly snippets = CODE_SNIPPETS;

  /** Atom values bridged to Angular signals. */
  readonly name: AngularSignal<string> = toAngularSignal(nameAtom);
  readonly age: AngularSignal<number> = toAngularSignal(ageAtom);
  readonly email: AngularSignal<string> = toAngularSignal(emailAtom);
  readonly summary: AngularSignal<string> = toAngularSignal(summaryAtom);

  /**
   * Demonstrates fromObservable: converting an RxJS stream into a
   * StateLoom Subscribable, then bridging it to an Angular signal.
   */
  readonly uptime: AngularSignal<number> = toAngularSignal(
    fromObservable(
      interval(1000).pipe(
        startWith(0),
        map((n) => n + 1),
      ),
      0,
    ),
  );

  onNameChange(event: Event): void {
    nameAtom.set((event.target as HTMLInputElement).value);
  }

  onAgeChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(value)) {
      ageAtom.set(value);
    }
  }

  onEmailChange(event: Event): void {
    emailAtom.set((event.target as HTMLInputElement).value);
  }
}
