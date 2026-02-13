'use client';

import { useState } from 'react';
import { useStore } from '@stateloom/react/store';
import { todoStore } from '@/state/todos';

/**
 * Client-side todo list component.
 * Demonstrates: useStore with selectors, persist middleware.
 */
export function TodoList() {
  const [inputValue, setInputValue] = useState('');
  const items = useStore(todoStore, (s) => s.items);
  const { add, toggle, remove } = todoStore.getState();

  function handleAdd() {
    const text = inputValue.trim();
    if (text) {
      add(text);
      setInputValue('');
    }
  }

  return (
    <section style={sectionStyle}>
      <h2>Todos (Store + Persist)</h2>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <input
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAdd();
          }}
          placeholder="Add a todo..."
          style={inputStyle}
        />
        <button onClick={handleAdd} style={buttonStyle}>
          Add
        </button>
      </div>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {items.map((todo) => (
          <li
            key={todo.id}
            style={{ padding: '0.4rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <span
              onClick={() => {
                toggle(todo.id);
              }}
              style={{
                cursor: 'pointer',
                textDecoration: todo.done ? 'line-through' : 'none',
                opacity: todo.done ? 0.6 : 1,
              }}
            >
              {todo.done ? '\u2713' : '\u25CB'} {todo.text}
            </span>
            <button
              onClick={() => {
                remove(todo.id);
              }}
              style={buttonStyle}
            >
              &times;
            </button>
          </li>
        ))}
      </ul>
      <p>Total: {items.length}</p>
    </section>
  );
}

const sectionStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #e0e0e0',
  borderRadius: '8px',
  padding: '1.5rem',
  marginBottom: '1.5rem',
};

const buttonStyle: React.CSSProperties = {
  padding: '0.4rem 0.8rem',
  border: '1px solid #ccc',
  borderRadius: '4px',
  background: '#fff',
  cursor: 'pointer',
};

const inputStyle: React.CSSProperties = {
  padding: '0.4rem 0.6rem',
  border: '1px solid #ccc',
  borderRadius: '4px',
  flex: 1,
};
