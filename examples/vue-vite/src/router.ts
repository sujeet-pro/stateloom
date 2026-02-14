import { createRouter, createWebHashHistory } from 'vue-router';
import HomePage from './pages/HomePage.vue';
import CounterPage from './pages/CounterPage.vue';
import TodoPage from './pages/TodoPage.vue';
import ProfilePage from './pages/ProfilePage.vue';
import SettingsPage from './pages/SettingsPage.vue';

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: HomePage },
    { path: '/counter', component: CounterPage },
    { path: '/todos', component: TodoPage },
    { path: '/profile', component: ProfilePage },
    { path: '/settings', component: SettingsPage },
  ],
});
