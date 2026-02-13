<script setup lang="ts">
import { ref, computed as vueComputed } from 'vue';
import { useStore } from '@stateloom/vue';
import { todoStore } from '../stores/todo-store';

const state = useStore(todoStore);
const newTodoText = ref('');

const filteredTodos = vueComputed(() => {
  const s = state.value;
  switch (s.filter) {
    case 'active':
      return s.todos.filter((t) => !t.done);
    case 'completed':
      return s.todos.filter((t) => t.done);
    default:
      return s.todos;
  }
});

function addTodo() {
  const text = newTodoText.value.trim();
  if (text) {
    state.value.addTodo(text);
    newTodoText.value = '';
  }
}
</script>

<template>
  <div class="card">
    <h2>Todo List (store + devtools + persist)</h2>
    <form @submit.prevent="addTodo" class="todo-input">
      <input v-model="newTodoText" placeholder="Add a todo..." />
      <button type="submit">Add</button>
    </form>
    <div class="filter-group">
      <button
        v-for="f in ['all', 'active', 'completed'] as const"
        :key="f"
        :class="{ active: state.filter === f }"
        @click="state.setFilter(f)"
      >
        {{ f }}
      </button>
    </div>
    <ul class="todo-list">
      <li v-for="todo in filteredTodos" :key="todo.id">
        <label :class="{ done: todo.done }">
          <input type="checkbox" :checked="todo.done" @change="state.toggleTodo(todo.id)" />
          {{ todo.text }}
        </label>
        <button class="remove" @click="state.removeTodo(todo.id)">x</button>
      </li>
    </ul>
    <p v-if="filteredTodos.length === 0" class="empty">No todos to show.</p>
  </div>
</template>
