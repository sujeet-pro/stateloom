import { HashRouter, Route } from '@solidjs/router';
import { Layout } from './Layout';
import { HomePage } from './pages/HomePage';
import { CounterPage } from './pages/CounterPage';
import { TodoPage } from './pages/TodoPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <HashRouter root={Layout}>
      <Route path="/" component={HomePage} />
      <Route path="/counter" component={CounterPage} />
      <Route path="/todos" component={TodoPage} />
      <Route path="/profile" component={ProfilePage} />
      <Route path="/settings" component={SettingsPage} />
    </HashRouter>
  );
}
