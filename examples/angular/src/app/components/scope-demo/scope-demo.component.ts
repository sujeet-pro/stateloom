import { Component, type WritableSignal, signal as angularSignal } from '@angular/core';
import { createScope, signal, serializeScope } from '@stateloom/core';
import { injectScope } from '@stateloom/angular';

/** Shared global signal for demonstrating scope isolation. */
const sharedCount = signal(0);

/**
 * Scope demo component demonstrating:
 * - `provideStateloomScope` / `injectScope`: Angular DI scope access
 * - `createScope`: creating isolated scopes
 * - `serializeScope`: serializing scoped state for SSR transfer
 * - Scope isolation: scoped values don't affect the global signal
 */
@Component({
  selector: 'app-scope-demo',
  standalone: true,
  template: `
    <section>
      <h2>Scope Isolation Demo</h2>
      <p><em>Scopes prevent state leakage between concurrent SSR requests.</em></p>

      <div>
        <h3>Global Signal</h3>
        <p>Value: {{ globalValue() }}</p>
        <button (click)="incrementGlobal()">Increment Global</button>
      </div>

      <div>
        <h3>Injected Scope (from provideStateloomScope)</h3>
        <p>Scope available: {{ hasScope() ? 'Yes' : 'No' }}</p>
      </div>

      <div>
        <h3>Isolated Scope A</h3>
        <p>Value: {{ scopeAValue() }}</p>
        <button (click)="incrementScopeA()">Increment Scope A</button>
        <p>
          Serialized: <code>{{ scopeASerialized() }}</code>
        </p>
      </div>

      <div>
        <h3>Isolated Scope B (forked from A)</h3>
        <p>Value: {{ scopeBValue() }}</p>
        <button (click)="incrementScopeB()">Increment Scope B</button>
        <p>
          Serialized: <code>{{ scopeBSerialized() }}</code>
        </p>
      </div>

      <p>
        <strong>Note:</strong> Incrementing Scope A or B does not affect the global signal, and vice
        versa. Scope B inherits from A but can diverge.
      </p>
    </section>
  `,
})
export class ScopeDemoComponent {
  /** The injected scope from provideStateloomScope in app.config.ts. */
  private readonly injectedScope = injectScope();

  /** Two isolated scopes for demonstration. */
  private readonly scopeA = createScope();
  private readonly scopeB = this.scopeA.fork();

  readonly hasScope: WritableSignal<boolean> = angularSignal(this.injectedScope !== undefined);
  readonly globalValue: WritableSignal<number> = angularSignal(sharedCount.get());
  readonly scopeAValue: WritableSignal<number> = angularSignal(0);
  readonly scopeBValue: WritableSignal<number> = angularSignal(0);
  readonly scopeASerialized: WritableSignal<string> = angularSignal('{}');
  readonly scopeBSerialized: WritableSignal<string> = angularSignal('{}');

  incrementGlobal(): void {
    sharedCount.set(sharedCount.get() + 1);
    this.globalValue.set(sharedCount.get());
  }

  incrementScopeA(): void {
    const current = this.scopeA.get(sharedCount);
    this.scopeA.set(sharedCount, current + 1);
    this.refreshScopeA();
    this.refreshScopeB();
  }

  incrementScopeB(): void {
    const current = this.scopeB.get(sharedCount);
    this.scopeB.set(sharedCount, current + 1);
    this.refreshScopeB();
  }

  private refreshScopeA(): void {
    this.scopeAValue.set(this.scopeA.get(sharedCount));
    this.scopeASerialized.set(JSON.stringify(serializeScope(this.scopeA)));
  }

  private refreshScopeB(): void {
    this.scopeBValue.set(this.scopeB.get(sharedCount));
    this.scopeBSerialized.set(JSON.stringify(serializeScope(this.scopeB)));
  }
}
