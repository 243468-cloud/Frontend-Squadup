import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastComponent } from './shared/components/toast/toast.component';
import { ProfileModalComponent } from './shared/components/profile-modal/profile-modal.component';
import { FriendsDrawerComponent } from './shared/components/friends-drawer/friends-drawer.component';
import { DmChatComponent } from './shared/components/dm-chat/dm-chat.component';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastComponent, ProfileModalComponent, FriendsDrawerComponent, DmChatComponent],
  template: `
    <router-outlet />
    <app-toast />
    <app-friends-drawer />
    
    @if (auth.isLoggedIn()) {
      <app-profile-modal />
      <app-dm-chat />
    }
  `,
  styles: []
})
export class AppComponent {
  auth = inject(AuthService);
}
