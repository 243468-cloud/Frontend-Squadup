import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive }                 from '@angular/router';
import { AuthService }                                  from '../../../core/services/auth.service';
import { NotificationService }                          from '../../services/notification.service';
import { NotificationPanelComponent }                   from '../notification-panel/notification-panel.component';
import { UserMenuComponent }                            from '../user-menu/user-menu.component';
import { CommonModule }                                 from '@angular/common';
import { SidebarService }                               from '../../services/sidebar.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, NotificationPanelComponent, UserMenuComponent],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  auth      = inject(AuthService);
  notifSvc  = inject(NotificationService);
  sidebar   = inject(SidebarService);

  showNotifs   = signal(false);
  showUserMenu = signal(false);
  user         = this.auth.currentUser;
  unread       = this.notifSvc.unreadCount;

  avatarInitial = computed(() => {
    const u = this.user();
    return u?.username?.charAt(0).toUpperCase() ?? 'U';
  });

  ngOnInit(): void {
    this.notifSvc.getUnreadCount().subscribe();
  }

  toggleNotifs(): void {
    this.showNotifs.update(v => !v);
    this.showUserMenu.set(false);
  }

  toggleUserMenu(): void {
    this.showUserMenu.update(v => !v);
    this.showNotifs.set(false);
  }

  closeAll(): void {
    this.showNotifs.set(false);
    this.showUserMenu.set(false);
  }
}
