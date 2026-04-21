import { Component, EventEmitter, Output, inject } from '@angular/core';
import { RouterLink }   from '@angular/router';
import { AuthService }  from '../../../core/services/auth.service';

@Component({
  selector: 'app-user-menu',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="user-menu-box glassmorphism fade-in">
      <div class="menu-header">
        <div class="menu-avatar">
          @if (auth.currentUser()?.avatarUrl) {
            <img [src]="auth.currentUser()!.avatarUrl!" class="avatar avatar-md" alt="avatar">
          } @else {
            <div class="avatar-placeholder avatar-md" style="font-size:1.2rem">
              {{ auth.currentUser()?.username?.charAt(0)?.toUpperCase() }}
            </div>
          }
        </div>
        <div>
          <p class="menu-username">{{ auth.currentUser()?.username }}</p>
          <p class="menu-email">{{ auth.currentUser()?.email }}</p>
        </div>
      </div>
      <div class="menu-divider"></div>
      <ul class="menu-list">
        <li><a routerLink="/edit-profile" (click)="close.emit()" class="menu-item" id="menu-profile">👤 Mi Perfil</a></li>
        <li><a routerLink="/lobbies"      (click)="close.emit()" class="menu-item" id="menu-lobbies">🎮 Mis Lobbies</a></li>
        <li><a routerLink="/saved-posts"  (click)="close.emit()" class="menu-item" id="menu-saved">🔖 Guardados</a></li>
      </ul>
      <div class="menu-divider"></div>
      <button class="menu-logout" (click)="onLogout()" id="menu-logout">⏻ Cerrar Sesión</button>
    </div>
  `,
  styles: [`
    .user-menu-box {
      width: 240px;
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-accent);
      overflow: hidden;
      box-shadow: var(--glow-purple);
    }
    .menu-header {
      display: flex; align-items: center; gap: 12px;
      padding: 16px;
    }
    .menu-avatar { flex-shrink: 0; }
    .menu-username { font-weight: 700; font-size: 0.9rem; color: var(--text-primary); }
    .menu-email    { font-size: 0.75rem; color: var(--text-muted); }
    .menu-divider  { height: 1px; background: var(--border-color); }
    .menu-list     { list-style: none; padding: 8px 0; }
    .menu-item {
      display: block;
      padding: 10px 18px;
      color: var(--text-secondary);
      text-decoration: none;
      font-size: 0.9rem;
      transition: var(--transition);
    }
    .menu-item:hover { background: var(--bg-hover); color: var(--text-primary); }
    .menu-logout {
      display: block; width: 100%;
      padding: 12px 18px;
      background: none; border: none; cursor: pointer;
      color: #f87171; font-size: 0.9rem; font-family: var(--font-main);
      text-align: left; transition: var(--transition);
    }
    .menu-logout:hover { background: rgba(239,68,68,0.1); }
  `]
})
export class UserMenuComponent {
  @Output() close = new EventEmitter<void>();
  auth = inject(AuthService);

  onLogout(): void {
    this.close.emit();
    this.auth.logout();
  }
}
