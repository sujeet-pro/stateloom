import { renderTodoList } from '../components/TodoList.js';
import { renderCodeBlock } from '../components/CodeBlock.js';
import stateCode from '../state/todos.ts?raw';
import componentCode from '../components/TodoList.ts?raw';

export function todoPage() {
  return {
    render(el: HTMLElement) {
      el.innerHTML = `
        <div class="sl-page-header">
          <h1>Store</h1>
          <p>A Zustand-like single-object store with built-in middleware support. This example uses the logger middleware for DevTools-style console output.</p>
          <div class="sl-badges">
            <span class="sl-badge">@stateloom/store</span>
            <span class="sl-badge sl-badge--mw">@stateloom/devtools</span>
          </div>
        </div>
        <div class="sl-demo-card" id="todo-demo"></div>
        <div id="todo-code-blocks"></div>
        <div class="sl-info-box">
          <h3>How it works</h3>
          <ul>
            <li><code>createStore(initializer, options)</code> creates a store with state and actions.</li>
            <li><code>set(updater)</code> applies partial state updates immutably.</li>
            <li><code>store.subscribe(cb)</code> notifies on every state change.</li>
            <li><code>logger()</code> middleware logs actions and diffs to the console.</li>
          </ul>
        </div>
      `;
      const demoEl = el.querySelector<HTMLDivElement>('#todo-demo');
      if (demoEl) renderTodoList(demoEl);
      const codeEl = el.querySelector<HTMLDivElement>('#todo-code-blocks');
      if (codeEl) {
        renderCodeBlock(codeEl, 'State Definition — state/todos.ts', stateCode);
        renderCodeBlock(codeEl, 'Component — TodoList.ts', componentCode);
      }
    },
  };
}
