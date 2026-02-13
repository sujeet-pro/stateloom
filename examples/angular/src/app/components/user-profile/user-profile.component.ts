import { Component, type Signal as AngularSignal } from '@angular/core';
import { toAngularSignal, fromObservable } from '@stateloom/angular';
import { interval, map, startWith } from 'rxjs';
import { nameAtom, ageAtom, emailAtom, summaryAtom } from '../../state/user.js';

/**
 * User profile component demonstrating:
 * - `toAngularSignal` with atoms
 * - `fromObservable`: bridging an RxJS Observable into a StateLoom Subscribable
 * - `toObservable` + RxJS operators: deriving streams from StateLoom sources
 */
@Component({
  selector: 'app-user-profile',
  standalone: true,
  template: `
    <section>
      <h2>User Profile (Atoms + RxJS Interop)</h2>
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
    </section>
  `,
})
export class UserProfileComponent {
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
