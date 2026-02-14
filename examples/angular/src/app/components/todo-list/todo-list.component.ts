import { Component, type Signal as AngularSignal } from '@angular/core';
import { injectStore } from '@stateloom/angular';
import { todoStore } from '../../state/todos.js';
import { CodeBlockComponent } from '../code-block/code-block.component';
import { CODE_SNIPPETS } from '../../code-snippets';

type Todo = {
  readonly id: number;
  readonly text: string;
  readonly done: boolean;
};

/**
 * Todo list component demonstrating:
 * - `injectStore` with selector for Angular DI-style store consumption
 * - Selector memoization (items signal only updates when items change)
 * - Persist + devtools middleware composition
 */
@Component({
  selector: 'app-todo-list',
  standalone: true,
  imports: [CodeBlockComponent],
  template: `
    <div class="sl-page-header">
      <h1>Store</h1>
      <p>Zustand-like single-object store with middleware composition.</p>
      <div class="sl-badges">
        <span class="sl-badge">&#64;stateloom/store</span>
        <span class="sl-badge">&#64;stateloom/angular</span>
        <span class="sl-badge sl-badge--mw">devtools</span>
        <span class="sl-badge sl-badge--mw">persist</span>
      </div>
    </div>

    <div class="sl-demo-card">
      <h2>Live Demo</h2>
      <p><em>Open Redux DevTools to see state changes in real time.</em></p>
      <div>
        <input #todoInput placeholder="Add a todo..." />
        <button (click)="addTodo(todoInput.value); todoInput.value = ''">Add</button>
      </div>
      <ul>
        @for (todo of items(); track todo.id) {
          <li [class.done]="todo.done">
            <span (click)="toggle(todo.id)" style="cursor: pointer">
              {{ todo.done ? '✓' : '○' }} {{ todo.text }}
            </span>
            <button (click)="remove(todo.id)">×</button>
          </li>
        }
      </ul>
      <p>Total: {{ itemCount() }}</p>
    </div>

    <app-code-block title="State — state/todos.ts" [code]="snippets.todosState" />
    <app-code-block title="Component — todo-list.component.ts" [code]="snippets.todosComponent" />

    <div class="sl-info-box">
      <h3>How it works</h3>
      <ul>
        <li>
          <code>createStore()</code> creates a Zustand-like store with actions defined inside the
          initializer.
        </li>
        <li>
          <code>injectStore(store, selector)</code> selects a slice of state and returns an Angular
          signal.
        </li>
        <li>
          Middleware like <code>devtools</code>, <code>logger</code>, and
          <code>persist</code> compose via the middleware array.
        </li>
        <li>
          Selectors are memoized — the items signal only updates when the items array changes.
        </li>
      </ul>
    </div>
  `,
})
export class TodoListComponent {
  readonly snippets = CODE_SNIPPETS;

  /** Select only items from the store — avoids re-render on nextId changes. */
  readonly items: AngularSignal<readonly Todo[]> = injectStore(todoStore, (s) => s.items);

  /** Derived: count of items. */
  readonly itemCount: AngularSignal<number> = injectStore(todoStore, (s) => s.items.length);

  addTodo(text: string): void {
    if (text.trim()) {
      todoStore.getState().add(text.trim());
    }
  }

  toggle(id: number): void {
    todoStore.getState().toggle(id);
  }

  remove(id: number): void {
    todoStore.getState().remove(id);
  }
}
