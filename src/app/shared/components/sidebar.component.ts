import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar">
      <div class="sidebar__logo">
        <span class="sidebar__logo-dot"></span>
        expanse
      </div>

      <nav class="sidebar__nav">
        @for (item of navItems; track item.path) {
          <a class="nav-item"
             [routerLink]="item.path"
             routerLinkActive="active"
             [routerLinkActiveOptions]="{ exact: item.exact }">
            <span class="nav-item__icon">{{ item.icon }}</span>
            <span>{{ item.label }}</span>
          </a>
        }
      </nav>

      <div class="sidebar__footer">
        <div class="sidebar__footer-title">Expanse Tracker</div>
        <div>Angular· 2025</div>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      background: var(--surface);
      border-right: 1px solid var(--border);
      padding: 30px 18px;
      display: flex; flex-direction: column; gap: 4px;
      position: sticky; top: 0; height: 100vh;
      width: 240px; flex-shrink: 0;
    }

    .sidebar__logo {
      font-family: var(--font-display);
      font-size: 22px; font-weight: 800;
      color: var(--accent);
      display: flex; align-items: center; gap: 10px;
      margin-bottom: 32px;
      letter-spacing: -0.5px;
    }

    .sidebar__logo-dot {
      width: 8px; height: 8px;
      border-radius: 50%;
      background: var(--accent);
      animation: pulse 2.2s infinite;
      flex-shrink: 0;
    }

    .sidebar__nav { display: flex; flex-direction: column; gap: 2px; }

    .nav-item {
      display: flex; align-items: center; gap: 12px;
      padding: 10px 14px; border-radius: 10px;
      cursor: pointer; transition: var(--transition);
      font-size: 13px; color: var(--muted);
      border: 1px solid transparent;
      text-decoration: none;

      &:hover { background: var(--card); color: var(--text); }

      &.active {
        background: var(--accent-dim);
        border-color: rgba(0,229,195,0.2);
        color: var(--accent);
      }
    }
    .nav-item__icon { font-size: 15px; width: 20px; text-align: center; }

    .sidebar__footer {
      margin-top: auto;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      font-size: 11px;
      color: var(--muted);
      line-height: 1.8;
      .sidebar__footer-title { color: var(--text-secondary); font-size: 12px; }
    }
  `]
})
export class SidebarComponent {
  navItems = [
    { path: '/',            icon: '◈', label: 'Dashboard',    exact: true },
    { path: '/transactions',icon: '≡', label: 'Transactions', exact: false },
    { path: '/analytics',   icon: '◉', label: 'Analytics',    exact: false },
    { path: '/budget',      icon: '◎', label: 'Budgets',      exact: false },
  ];
}
