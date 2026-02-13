import { Counter } from './components/Counter.js';
import { TodoList } from './components/TodoList.js';
import { UserProfile } from './components/UserProfile.js';
import { ProxyState } from './components/ProxyState.js';

export function App() {
  return (
    <>
      <h1>StateLoom - React + Vite</h1>
      <p>All four paradigms with React hooks: useSignal, useStore, useAtom, useSnapshot.</p>
      <Counter />
      <TodoList />
      <UserProfile />
      <ProxyState />
    </>
  );
}
