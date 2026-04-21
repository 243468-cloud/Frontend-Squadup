import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SidebarService } from '../../services/sidebar.service';

interface NavItem { label: string; icon: string; route: string; }

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent {
  sidebar = inject(SidebarService);
  auth    = inject(AuthService);

  navItems: NavItem[] = [
    { label: 'Inicio',    icon: "<i class='bx bxs-home'></i>", route: '/home'           },
    { label: 'Lobbies',   icon: "<i class='bx bxs-game'></i>", route: '/lobbies'        },
    { label: 'Guardados', icon: "<i class='bx bxs-bookmark'></i>", route: '/saved-posts'    },
    { label: 'Nuevo Juego', icon: "<i class='bx bxs-plus-square'></i>", route: '/games/create' },
    { label: 'Mi Perfil', icon: "<i class='bx bxs-user'></i>", route: '/edit-profile'   },
  ];

  logout(): void { this.auth.logout(); }
}
