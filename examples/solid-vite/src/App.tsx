import { Counter } from './components/Counter';
import { TodoList } from './components/TodoList';
import { UserProfile } from './components/UserProfile';
import { ProxyState } from './components/ProxyState';

export function App() {
  return (
    <div class="app">
      <h1>StateLoom + Solid</h1>
      <p class="subtitle">
        Demonstrating signal, computed, store, atom, and proxy paradigms with fine-grained
        reactivity.
      </p>
      <Counter />
      <TodoList />
      <UserProfile />
      <ProxyState />
    </div>
  );
}
