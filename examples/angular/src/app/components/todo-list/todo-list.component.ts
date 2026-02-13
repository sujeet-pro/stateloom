import { Component, type Signal as AngularSignal } from '@angular/core';
import { injectStore } from '@stateloom/angular';
import { todoStore } from '../../state/todos.js';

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
  template: `
    <section>
      <h2>Todos (injectStore + Persist + Devtools)</h2>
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
    </section>
  `,
})
export class TodoListComponent {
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
