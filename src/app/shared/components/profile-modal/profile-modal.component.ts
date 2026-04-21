import { Component, effect, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService, ProfileResponse } from '../../services/user.service';
import { FriendService } from '../../../core/services/friend.service';
import { ProfileModalService } from './profile-modal.service';
import { ToastService } from '../../services/toast.service';
import { DmChatService } from '../dm-chat/dm-chat.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-profile-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (modal.openUserId() !== null) {
      <div class="modal-overlay" (click)="close()">
        <div class="modal-content cyberpunk-card" (click)="$event.stopPropagation()">
          <button class="close-btn" (click)="close()">✕</button>
          
          @if (loading()) {
             <div class="loading">Cargando...</div>
          } @else if (profile()) {
             <div class="profile-header">
                <img [src]="profile()?.avatarUrl || 'assets/default-avatar.png'" class="avatar" />
                <div class="profile-info">
                   <h3>{{ profile()?.username }}</h3>
                   <p>{{ profile()?.fullName }}</p>
                </div>
             </div>
             
             <div class="profile-games">
                <h4>Juegos Activos</h4>
                <div class="badges">
                  @for (g of profile()?.games; track g.id) {
                    <span class="cyber-badge">{{ g.gameName }} - {{ g.rankLabel || 'Sin Rango' }}</span>
                  }
                </div>
             </div>

             @if (profile()?.id !== auth.currentUser()?.userId) {
               <div class="profile-actions">
                  @switch (profile()?.friendshipStatus) {
                    @case ('NONE') {
                       <button class="cyber-button" (click)="addFriend()">Añadir Amigo</button>
                    }
                    @case ('PENDING_SENT') {
                       <button class="cyber-button" disabled>Solicitud Pendiente</button>
                    }
                    @case ('PENDING_RECEIVED') {
                       <button class="cyber-button green" (click)="acceptFriend()">Aceptar Solicitud</button>
                    }
                    @case ('ACCEPTED') {
                       <button class="cyber-button outline" disabled>Amigos ✓</button>
                    }
                  }
                  <button class="cyber-button outline" (click)="sendMessage()">Enviar Mensaje</button>
               </div>
             }
          }
        </div>
      </div>
    }
  `,
  styles: `
    .modal-overlay {
      position: fixed; top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.8);
      backdrop-filter: blur(5px);
      display: flex; justify-content: center; align-items: center;
      z-index: 1000;
    }
    .modal-content {
      background: var(--bg-card);
      border: 1px solid var(--border-color);
      box-shadow: 0 0 20px rgba(0,255,255,0.1);
      border-radius: 16px;
      padding: 30px;
      width: 400px;
      max-width: 90vw;
      position: relative;
    }
    .close-btn {
      position: absolute; top: 15px; right: 15px;
      background: none; border: none; color: #fff; font-size: 1.2rem; cursor: pointer;
    }
    .profile-header {
      display: flex; align-items: center; gap: 20px; margin-bottom: 25px;
    }
    .avatar {
      width: 80px; height: 80px; border-radius: 50%;
      border: 2px solid var(--accent-cyan);
      box-shadow: 0 0 10px var(--accent-cyan);
    }
    .profile-info h3 { margin: 0 0 5px 0; font-size: 1.5rem; text-shadow: 0 0 5px var(--accent-cyan); }
    .profile-info p { margin: 0; color: var(--text-muted); }
    .badges { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 15px; }
    .cyber-badge {
      background: rgba(0, 255, 255, 0.1);
      border: 1px solid var(--accent-cyan);
      border-radius: 20px;
      padding: 5px 12px;
      font-size: 0.8rem;
      color: var(--accent-cyan);
    }
    .profile-actions {
      display: flex; gap: 15px; margin-top: 30px;
    }
    .profile-actions button { flex: 1; }
    .profile-actions button.green {
      background: rgba(0, 255, 100, 0.2);
      border-color: #00ff64;
      color: #00ff64;
    }
    .profile-actions button.green:hover {
      background: #00ff64;
      color: #000;
    }
    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      filter: grayscale(1);
    }
  `
})
export class ProfileModalComponent {
  profile = signal<ProfileResponse | null>(null);
  loading = signal(false);
  auth = inject(AuthService);

  constructor(
    public modal: ProfileModalService,
    private userService: UserService,
    private friendService: FriendService,
    private toast: ToastService,
    private dmService: DmChatService
  ) {
    effect(() => {
      const id = this.modal.openUserId();
      if (id) {
        this.loadProfile(id);
      }
    }, { allowSignalWrites: true });
  }

  loadProfile(id: number) {
    this.loading.set(true);
    this.userService.getPublicProfileById(id).subscribe({
      next: (res) => {
        this.profile.set(res);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('No se pudo cargar el perfil');
        this.loading.set(false);
        this.close();
      }
    });
  }

  addFriend() {
    const targetId = this.profile()?.id;
    if (targetId) {
      this.friendService.sendRequest(targetId).subscribe({
        next: () => {
          this.toast.success('Solicitud enviada');
          // Update local status for instant feedback
          this.profile.update(p => p ? { ...p, friendshipStatus: 'PENDING_SENT' } : null);
        },
        error: (e) => this.toast.error(e.error?.message || 'Error al enviar solicitud')
      });
    }
  }

  acceptFriend() {
    const targetId = this.profile()?.id;
    if (targetId) {
       this.friendService.respondToRequest(targetId, true).subscribe({
         next: () => {
            this.toast.success('¡Ahora son amigos!');
            this.profile.update(p => p ? { ...p, friendshipStatus: 'ACCEPTED' } : null);
            // Also notify friend service to reload lists
            this.friendService.loadFriends();
            this.friendService.loadPending();
         },
         error: (e) => this.toast.error('Error al aceptar solicitud')
       });
    }
  }

  sendMessage() {
    const p = this.profile();
    if (p) {
       this.dmService.openChat({ id: p.id, username: p.username, avatarUrl: p.avatarUrl });
       this.close();
    }
  }

  close() {
    this.modal.close();
    setTimeout(() => this.profile.set(null), 300);
  }
}

