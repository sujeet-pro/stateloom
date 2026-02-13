<script lang="ts">
  import { todoState$ } from './stores/todo-store';

  let newText = '';

  $: state = $todoState$;
  $: filteredTodos = (() => {
    switch (state.filter) {
      case 'active':
        return state.todos.filter((t) => !t.done);
      case 'completed':
        return state.todos.filter((t) => t.done);
      default:
        return state.todos;
    }
  })();

  function addTodo() {
    const text = newText.trim();
    if (text) {
      state.addTodo(text);
      newText = '';
    }
  }

  const filters = ['all', 'active', 'completed'] as const;
</script>

<div class="card">
  <h2>Todo List (store + devtools + persist)</h2>
  <form on:submit|preventDefault={addTodo} class="todo-input">
    <input bind:value={newText} placeholder="Add a todo..." />
    <button type="submit">Add</button>
  </form>
  <div class="filter-group">
    {#each filters as f}
      <button
        class:active={state.filter === f}
        on:click={() => state.setFilter(f)}
      >
        {f}
      </button>
    {/each}
  </div>
  <ul class="todo-list">
    {#each filteredTodos as todo (todo.id)}
      <li>
        <label class:done={todo.done}>
          <input
            type="checkbox"
            checked={todo.done}
            on:change={() => state.toggleTodo(todo.id)}
          />
          {todo.text}
        </label>
        <button class="remove" on:click={() => state.removeTodo(todo.id)}>
          x
        </button>
      </li>
    {/each}
  </ul>
  {#if filteredTodos.length === 0}
    <p class="empty">No todos to show.</p>
  {/if}
</div>
