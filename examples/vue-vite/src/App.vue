<script setup lang="ts">
import Counter from './components/Counter.vue';
import TodoList from './components/TodoList.vue';
import UserProfile from './components/UserProfile.vue';
import ProxyState from './components/ProxyState.vue';
</script>

<template>
  <div class="app">
    <h1>StateLoom + Vue</h1>
    <p class="subtitle">Demonstrating signal, computed, store, atom, and proxy paradigms.</p>
    <Counter />
    <TodoList />
    <UserProfile />
    <ProxyState />
  </div>
</template>

<style>
:root {
  font-family:
    system-ui,
    -apple-system,
    sans-serif;
  line-height: 1.6;
  color: #213547;
  background: #f8f9fa;
}

.app {
  max-width: 640px;
  margin: 0 auto;
  padding: 2rem 1rem;
}

h1 {
  text-align: center;
  margin-bottom: 0.25rem;
}

.subtitle {
  text-align: center;
  color: #666;
  margin-bottom: 2rem;
}

.card {
  background: #fff;
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.card h2 {
  margin-top: 0;
  font-size: 1.1rem;
  color: #333;
  border-bottom: 1px solid #eee;
  padding-bottom: 0.5rem;
}

.button-group {
  display: flex;
  gap: 0.5rem;
}

button {
  padding: 0.4rem 0.8rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  font-size: 0.9rem;
}

button:hover {
  background: #f0f0f0;
}

button.active {
  background: #213547;
  color: #fff;
  border-color: #213547;
}

input[type='text'],
input:not([type]) {
  padding: 0.4rem 0.6rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 0.9rem;
}

.todo-input {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.todo-input input {
  flex: 1;
}

.filter-group {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 0.75rem;
}

.filter-group button {
  font-size: 0.8rem;
  text-transform: capitalize;
}

.todo-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.todo-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.3rem 0;
  border-bottom: 1px solid #f0f0f0;
}

.todo-list label.done {
  text-decoration: line-through;
  color: #999;
}

.remove {
  border: none;
  background: none;
  color: #e74c3c;
  font-weight: bold;
  cursor: pointer;
  padding: 0.2rem 0.4rem;
}

.empty {
  color: #999;
  font-style: italic;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.form-group label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.settings-grid {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.settings-grid > div {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.snapshot {
  background: #f5f5f5;
  padding: 0.75rem;
  border-radius: 4px;
  font-size: 0.8rem;
  overflow: auto;
}
</style>
