import type { Routes } from '@angular/router';
import { HomeComponent } from './components/home/home.component';
import { CounterComponent } from './components/counter/counter.component';
import { TodoListComponent } from './components/todo-list/todo-list.component';
import { UserProfileComponent } from './components/user-profile/user-profile.component';
import { ProxySettingsComponent } from './components/proxy-settings/proxy-settings.component';
import { ScopeDemoComponent } from './components/scope-demo/scope-demo.component';
import { TabSyncComponent } from './components/tab-sync/tab-sync.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'counter', component: CounterComponent },
  { path: 'todos', component: TodoListComponent },
  { path: 'user', component: UserProfileComponent },
  { path: 'settings', component: ProxySettingsComponent },
  { path: 'scope', component: ScopeDemoComponent },
  { path: 'tab-sync', component: TabSyncComponent },
];
