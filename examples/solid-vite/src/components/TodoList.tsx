import { createSignal } from 'solid-js';
import { useStore } from '@stateloom/solid';
import { todoStore } from '../stores/todo-store';

export function TodoList() {
  const state = useStore(todoStore);
  const [newText, setNewText] = createSignal('');

  const filteredTodos = () => {
    const s = state();
    switch (s.filter) {
      case 'active':
        return s.todos.filter((t) => !t.done);
      case 'completed':
        return s.todos.filter((t) => t.done);
      default:
        return s.todos;
    }
  };

  function addTodo(e: Event) {
    e.preventDefault();
    const text = newText().trim();
    if (text) {
      state().addTodo(text);
      setNewText('');
    }
  }

  return (
    <div class="card">
      <h2>Todo List (store + devtools + persist)</h2>
      <form onSubmit={addTodo} class="todo-input">
        <input
          value={newText()}
          onInput={(e) => setNewText(e.currentTarget.value)}
          placeholder="Add a todo..."
        />
        <button type="submit">Add</button>
      </form>
      <div class="filter-group">
        {(['all', 'active', 'completed'] as const).map((f) => (
          <button
            classList={{ active: state().filter === f }}
            onClick={() => {
              state().setFilter(f);
            }}
          >
            {f}
          </button>
        ))}
      </div>
      <ul class="todo-list">
        {filteredTodos().map((todo) => (
          <li>
            <label classList={{ done: todo.done }}>
              <input
                type="checkbox"
                checked={todo.done}
                onChange={() => {
                  state().toggleTodo(todo.id);
                }}
              />
              {todo.text}
            </label>
            <button
              class="remove"
              onClick={() => {
                state().removeTodo(todo.id);
              }}
            >
              x
            </button>
          </li>
        ))}
      </ul>
      {filteredTodos().length === 0 && <p class="empty">No todos to show.</p>}
    </div>
  );
}
