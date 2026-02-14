import { TodoList } from '../components/TodoList';
import { CodeBlock } from '../components/CodeBlock';
import stateCode from '../stores/todo-store.ts?raw';
import componentCode from '../components/TodoList.tsx?raw';

export function TodoPage() {
  return (
    <div>
      <div class="sl-page-header">
        <h1>Store (Zustand-style)</h1>
        <p>
          A single-object store with actions, middleware composition, Redux DevTools integration,
          and persistence.
        </p>
        <div class="sl-badges">
          <span class="sl-badge">@stateloom/store</span>
          <span class="sl-badge">@stateloom/solid</span>
          <span class="sl-badge sl-badge--mw">@stateloom/devtools</span>
          <span class="sl-badge sl-badge--mw">@stateloom/persist</span>
        </div>
      </div>

      <div class="sl-demo-card">
        <TodoList />
      </div>

      <CodeBlock title="State Definition — stores/todo-store.ts" code={stateCode} />
      <CodeBlock title="Component — TodoList.tsx" code={componentCode} />

      <div class="sl-info-box">
        <h3>How it works</h3>
        <ul>
          <li>
            <code>createStore(initializer, options)</code> creates a Zustand-style store with
            actions and middleware.
          </li>
          <li>
            <code>useStore(store)</code> subscribes a Solid component to the store's reactive state.
          </li>
          <li>
            Middleware like <code>devtools</code> and <code>persist</code> compose around setState
            via lifecycle hooks.
          </li>
        </ul>
      </div>
    </div>
  );
}
