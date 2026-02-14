<script lang="ts">
  import Layout from './Layout.svelte';
  import { currentRoute } from './router';
  import HomePage from './pages/HomePage.svelte';
  import CounterPage from './pages/CounterPage.svelte';
  import TodoPage from './pages/TodoPage.svelte';
  import ProfilePage from './pages/ProfilePage.svelte';
  import SettingsPage from './pages/SettingsPage.svelte';
</script>

<Layout>
  {#if $currentRoute === '/'}
    <HomePage />
  {:else if $currentRoute === '/counter'}
    <CounterPage />
  {:else if $currentRoute === '/todos'}
    <TodoPage />
  {:else if $currentRoute === '/profile'}
    <ProfilePage />
  {:else if $currentRoute === '/settings'}
    <SettingsPage />
  {:else}
    <HomePage />
  {/if}
</Layout>
