import { useState } from 'react';
import { useStore } from '@stateloom/react/store';
import { todoStore } from '../state/todos.js';

/**
 * Todo list component demonstrating useStore with persist + devtools middleware.
 */
export function TodoList() {
  const { items, add, toggle, remove } = useStore(todoStore);
  const [text, setText] = useState('');

  const handleAdd = () => {
    const trimmed = text.trim();
    if (trimmed === '') return;
    add(trimmed);
    setText('');
  };

  const done = items.filter((i) => i.done).length;

  return (
    <section>
      <h2>Todo List (useStore + Logger + Persist)</h2>
      <div>
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAdd();
          }}
          placeholder="Add a todo..."
        />
        <button onClick={handleAdd}>Add</button>
      </div>
      <ul>
        {items.map((item) => (
          <li key={item.id} className={item.done ? 'done' : ''}>
            <span
              style={{ cursor: 'pointer' }}
              onClick={() => {
                toggle(item.id);
              }}
            >
              {item.text}
            </span>
            <button
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
              onClick={() => {
                remove(item.id);
              }}
            >
              x
            </button>
          </li>
        ))}
      </ul>
      <p>
        {done}/{items.length} completed
      </p>
    </section>
  );
}
