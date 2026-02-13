<script lang="ts">
  import Counter from './lib/Counter.svelte';
  import TodoList from './lib/TodoList.svelte';
  import UserProfile from './lib/UserProfile.svelte';
  import ProxyState from './lib/ProxyState.svelte';
</script>

<div class="app">
  <h1>StateLoom + Svelte</h1>
  <p class="subtitle">
    Demonstrating signal, computed, store, atom, and proxy paradigms with Svelte
    store contract.
  </p>
  <Counter />
  <TodoList />
  <UserProfile />
  <ProxyState />
</div>

<style>
  :global(:root) {
    font-family: system-ui, -apple-system, sans-serif;
    line-height: 1.6;
    color: #213547;
    background: #f8f9fa;
  }

  :global(.app) {
    max-width: 640px;
    margin: 0 auto;
    padding: 2rem 1rem;
  }

  :global(h1) {
    text-align: center;
    margin-bottom: 0.25rem;
  }

  :global(.subtitle) {
    text-align: center;
    color: #666;
    margin-bottom: 2rem;
  }

  :global(.card) {
    background: #fff;
    border-radius: 8px;
    padding: 1.5rem;
    margin-bottom: 1.5rem;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  }

  :global(.card h2) {
    margin-top: 0;
    font-size: 1.1rem;
    color: #333;
    border-bottom: 1px solid #eee;
    padding-bottom: 0.5rem;
  }

  :global(.button-group) {
    display: flex;
    gap: 0.5rem;
  }

  :global(button) {
    padding: 0.4rem 0.8rem;
    border: 1px solid #ddd;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
    font-size: 0.9rem;
  }

  :global(button:hover) {
    background: #f0f0f0;
  }

  :global(button.active) {
    background: #213547;
    color: #fff;
    border-color: #213547;
  }

  :global(input[type='text']),
  :global(input:not([type])) {
    padding: 0.4rem 0.6rem;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 0.9rem;
  }

  :global(.todo-input) {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }

  :global(.todo-input input) {
    flex: 1;
  }

  :global(.filter-group) {
    display: flex;
    gap: 0.25rem;
    margin-bottom: 0.75rem;
  }

  :global(.filter-group button) {
    font-size: 0.8rem;
    text-transform: capitalize;
  }

  :global(.todo-list) {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  :global(.todo-list li) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.3rem 0;
    border-bottom: 1px solid #f0f0f0;
  }

  :global(.todo-list label.done) {
    text-decoration: line-through;
    color: #999;
  }

  :global(.remove) {
    border: none;
    background: none;
    color: #e74c3c;
    font-weight: bold;
    cursor: pointer;
    padding: 0.2rem 0.4rem;
  }

  :global(.empty) {
    color: #999;
    font-style: italic;
  }

  :global(.form-group) {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-bottom: 1rem;
  }

  :global(.form-group label) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  :global(.settings-grid) {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  :global(.settings-grid > div) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  :global(.snapshot) {
    background: #f5f5f5;
    padding: 0.75rem;
    border-radius: 4px;
    font-size: 0.8rem;
    overflow: auto;
  }
</style>
