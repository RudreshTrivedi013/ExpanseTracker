import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './shared/components/sidebar.component';
import { ToastComponent } from './shared/components/toast.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, ToastComponent],
  template: `
    <div class="app-shell">
      <!-- Ambient background effects -->
      <div class="bg-orb bg-orb--teal"></div>
      <div class="bg-orb bg-orb--purple"></div>

      <app-sidebar></app-sidebar>

      <main class="app-main">
        <router-outlet></router-outlet>
      </main>
    </div>

    <app-toast></app-toast>
  `,
  styles: [`
    .app-shell {
      display: flex;
      min-height: 100vh;
      position: relative;
      z-index: 1;
    }

    .bg-orb {
      position: fixed;
      border-radius: 50%;
      pointer-events: none;
      z-index: 0;
      filter: blur(60px);
      &--teal {
        top: -30%; left: -10%;
        width: 600px; height: 600px;
        background: radial-gradient(circle, rgba(0,229,195,0.05) 0%, transparent 70%);
      }
      &--purple {
        bottom: -25%; right: -8%;
        width: 500px; height: 500px;
        background: radial-gradient(circle, rgba(124,92,252,0.06) 0%, transparent 70%);
      }
    }

    .app-main {
      flex: 1;
      padding: 36px 40px;
      overflow-y: auto;
      position: relative;
      z-index: 1;
      min-width: 0;
    }
  `]
})
export class AppComponent {}
