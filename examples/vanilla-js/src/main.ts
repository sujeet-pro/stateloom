import { route, startRouter } from './router.js';
import { renderSidebar } from './components/Sidebar.js';
import { homePage } from './pages/HomePage.js';
import { counterPage } from './pages/CounterPage.js';
import { todoPage } from './pages/TodoPage.js';
import { profilePage } from './pages/ProfilePage.js';
import { settingsPage } from './pages/SettingsPage.js';

const sidebarEl = document.querySelector<HTMLElement>('#sidebar');
const contentEl = document.querySelector<HTMLElement>('#content');

if (!sidebarEl || !contentEl) throw new Error('Missing layout elements');

renderSidebar(sidebarEl);

route('/', homePage);
route('/counter', counterPage);
route('/todos', todoPage);
route('/profile', profilePage);
route('/settings', settingsPage);

startRouter(contentEl, sidebarEl);
