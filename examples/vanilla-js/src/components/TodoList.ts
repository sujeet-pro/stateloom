import { todoStore } from '../state/todos.js';

/**
 * Render the todo list section.
 * Demonstrates: createStore with logger middleware.
 */
export function renderTodoList(root: HTMLElement): void {
  root.innerHTML = `
    <section>
      <h2>Todo List (Store + Logger Middleware)</h2>
      <div>
        <input id="todo-input" type="text" placeholder="Add a todo..." />
        <button id="todo-add-btn">Add</button>
      </div>
      <ul id="todo-list"></ul>
      <p id="todo-summary"></p>
    </section>
  `;

  const input = root.querySelector<HTMLInputElement>('#todo-input');
  if (!input) throw new Error('Missing #todo-input');
  const listEl = root.querySelector<HTMLUListElement>('#todo-list');
  if (!listEl) throw new Error('Missing #todo-list');
  const summaryEl = root.querySelector<HTMLParagraphElement>('#todo-summary');
  if (!summaryEl) throw new Error('Missing #todo-summary');

  const renderItems = (): void => {
    const { items } = todoStore.getState();
    listEl.innerHTML = '';
    for (const item of items) {
      const li = document.createElement('li');
      li.className = item.done ? 'done' : '';

      const span = document.createElement('span');
      span.textContent = item.text;
      span.style.cursor = 'pointer';
      span.addEventListener('click', () => {
        todoStore.getState().toggle(item.id);
      });

      const removeBtn = document.createElement('button');
      removeBtn.textContent = 'x';
      removeBtn.style.fontSize = '0.75rem';
      removeBtn.style.padding = '0.25rem 0.5rem';
      removeBtn.addEventListener('click', () => {
        todoStore.getState().remove(item.id);
      });

      li.appendChild(span);
      li.appendChild(removeBtn);
      listEl.appendChild(li);
    }

    const total = items.length;
    const done = items.filter((i) => i.done).length;
    summaryEl.textContent = `${String(done)}/${String(total)} completed`;
  };

  todoStore.subscribe(renderItems);
  renderItems();

  const addTodo = (): void => {
    const text = input.value.trim();
    if (text === '') return;
    todoStore.getState().add(text);
    input.value = '';
  };

  root.querySelector('#todo-add-btn')?.addEventListener('click', addTodo);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTodo();
  });
}
