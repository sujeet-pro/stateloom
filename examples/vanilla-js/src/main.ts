import { renderCounter } from './components/Counter.js';
import { renderTodoList } from './components/TodoList.js';
import { renderUserProfile } from './components/UserProfile.js';
import { renderProxyState } from './components/ProxyState.js';

const counterEl = document.querySelector<HTMLDivElement>('#counter');
const todoEl = document.querySelector<HTMLDivElement>('#todo');
const profileEl = document.querySelector<HTMLDivElement>('#profile');
const proxyEl = document.querySelector<HTMLDivElement>('#proxy-state');

if (!counterEl) throw new Error('Missing #counter');
if (!todoEl) throw new Error('Missing #todo');
if (!profileEl) throw new Error('Missing #profile');
if (!proxyEl) throw new Error('Missing #proxy-state');

renderCounter(counterEl);
renderTodoList(todoEl);
renderUserProfile(profileEl);
renderProxyState(proxyEl);
