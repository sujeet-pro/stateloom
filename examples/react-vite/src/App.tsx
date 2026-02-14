import { Routes, Route } from 'react-router-dom';
import { Layout } from './Layout.js';
import { HomePage } from './pages/HomePage.js';
import { CounterPage } from './pages/CounterPage.js';
import { TodoPage } from './pages/TodoPage.js';
import { ProfilePage } from './pages/ProfilePage.js';
import { SettingsPage } from './pages/SettingsPage.js';
import { DevToolsPage } from './pages/DevToolsPage.js';
import { PersistPage } from './pages/PersistPage.js';
import { HistoryPage } from './pages/HistoryPage.js';
import { ImmerPage } from './pages/ImmerPage.js';
import { TabSyncPage } from './pages/TabSyncPage.js';
import { TelemetryPage } from './pages/TelemetryPage.js';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="counter" element={<CounterPage />} />
        <Route path="todos" element={<TodoPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="devtools" element={<DevToolsPage />} />
        <Route path="persist" element={<PersistPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="immer" element={<ImmerPage />} />
        <Route path="tab-sync" element={<TabSyncPage />} />
        <Route path="telemetry" element={<TelemetryPage />} />
      </Route>
    </Routes>
  );
}
