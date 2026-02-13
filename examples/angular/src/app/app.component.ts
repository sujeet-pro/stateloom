import { Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';

/**
 * Root application component with navigation between demo pages.
 * Demonstrates: provideStateloomScope for DI-based scope management.
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <h1>StateLoom + Angular</h1>
    <nav>
      <a routerLink="/counter">Counter</a>
      <a routerLink="/todos">Todos</a>
      <a routerLink="/user">User Profile</a>
      <a routerLink="/settings">Settings</a>
      <a routerLink="/scope">Scope</a>
      <a routerLink="/tab-sync">Tab Sync</a>
    </nav>
    <router-outlet />
  `,
})
export class AppComponent {}
