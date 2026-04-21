import { Component, OnInit, signal, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FriendService, FriendDTO } from '../../../core/services/friend.service';
import { ProfileModalService } from '../profile-modal/profile-modal.service';
import { WebsocketService, PresenceMessage } from '../../../core/services/websocket.service';
import { DmChatService } from '../dm-chat/dm-chat.service';
import { PresenceStatsService } from '../../../core/services/presence-stats.service';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-friends-drawer',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (auth.isLoggedIn() && isNotAuthRoute()) {
      <div class="friends-handle" (click)="toggleDrawer()" [class.has-notif]="friendService.pendingRequests().length > 0">
        <div class="handle-content">
          <i class='bx bxs-group'></i>
          <span class="count">{{ presenceStats.totalOnline() }} Online</span>
        </div>
        @if (friendService.pendingRequests().length > 0) {
          <span class="notif-badge pulse"></span>
        }
      </div>
    }

    <div class="friends-drawer glass-panel" [class.open]="isOpen()">
      <div class="drawer-header">
        <div class="title-wrap">
          <i class='bx bxs-group cyan-glow'></i>
          <h3>Social</h3>
        </div>
        <button class="close-btn" (click)="toggleDrawer()"><i class='bx bx-chevron-right'></i></button>
      </div>

      <nav class="cyber-tabs">
        <button class="tab-item" [class.active]="tab() === 'friends'" (click)="tab.set('friends')">
          <i class='bx bxs-user-check'></i>
          <span>Amigos</span>
        </button>
        <button class="tab-item" [class.active]="tab() === 'pending'" (click)="tab.set('pending')">
          <i class='bx bxs-bell'></i>
          <span>Solicitudes</span>
          @if (friendService.pendingRequests().length > 0) {
            <span class="count-pill">{{ friendService.pendingRequests().length }}</span>
          }
        </button>
        <button class="tab-item" [class.active]="tab() === 'sent'" (click)="tab.set('sent')">
          <i class='bx bxs-paper-plane'></i>
          <span>Enviadas</span>
        </button>
      </nav>

      <div class="drawer-content custom-scrollbar">
        @if (tab() === 'friends') {
          <div class="list-container fade-in">
            @for (f of friendService.friends(); track f.id) {
              <div class="friend-card" (click)="openProfile(f.id)">
                <div class="avatar-box">
                  <img [src]="f.avatarUrl || 'assets/default-avatar.png'" class="avatar" [class.online]="f.isOnline" onerror="this.src='assets/default-avatar.png'">
                  <div class="status-indicator" [class.online]="f.isOnline"></div>
                </div>
                <div class="friend-info">
                  <span class="friend-name">{{ f.username }}</span>
                  <span class="friend-status" [class.online]="f.isOnline">
                    {{ f.isOnline ? 'Conectado' : 'Desconectado' }}
                  </span>
                </div>
                <div class="actions">
                  <button class="btn-dm" (click)="$event.stopPropagation(); startDm(f)" title="Enviar Mensaje">
                    <i class='bx bxs-message-square-dots'></i>
                  </button>
                  <button class="btn-del" (click)="$event.stopPropagation(); removeFriend(f.id)" title="Eliminar Amigo">
                    <i class='bx bxs-user-minus'></i>
                  </button>
                </div>
              </div>
            } @empty {
              <div class="empty-state">
                <i class='bx bxs-ghost ghost-anim'></i>
                <p>No tienes amigos todavía</p>
                <span class="hint">Busca perfiles para añadir gente</span>
              </div>
            }
          </div>
        } @else if (tab() === 'pending') {
          <div class="list-container fade-in">
            @for (r of friendService.pendingRequests(); track r.id) {
              <div class="request-card">
                <img [src]="r.avatarUrl || 'assets/default-avatar.png'" class="avatar-sm" onerror="this.src='assets/default-avatar.png'">
                <div class="info">
                  <span class="name">{{ r.username }}</span>
                  <span class="sub">Te envió una solicitud</span>
                </div>
                <div class="btn-group">
                  <button class="btn-check" (click)="respond(r.id, true)"><i class='bx bx-check'></i></button>
                  <button class="btn-x" (click)="respond(r.id, false)"><i class='bx bx-x'></i></button>
                </div>
              </div>
            } @empty {
              <div class="empty-state">
                <i class='bx bxs-inbox'></i>
                <p>Bandeja de entrada vacía</p>
              </div>
            }
          </div>
        } @else if (tab() === 'sent') {
          <div class="list-container fade-in">
            @for (s of friendService.sentRequests(); track s.id) {
              <div class="request-card sent">
                <img [src]="s.avatarUrl || 'assets/default-avatar.png'" class="avatar-sm" onerror="this.src='assets/default-avatar.png'">
                <div class="info">
                  <span class="name">{{ s.username }}</span>
                  <span class="sub">Solicitud enviada</span>
                </div>
                <button class="btn-cancel" (click)="cancelRequest(s.id)" title="Cancelar solicitud">
                  <i class='bx bx-trash'></i>
                </button>
              </div>
            } @empty {
              <div class="empty-state">
                <i class='bx bxs-paper-plane'></i>
                <p>No has enviado nada aún</p>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .friends-handle {
      position: fixed;
      bottom: 25px;
      right: 25px;
      width: 160px;
      height: 50px;
      background: rgba(15, 15, 25, 0.8);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(0, 255, 255, 0.3);
      border-radius: 25px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 900;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.5), 0 0 10px rgba(0, 255, 255, 0.2);
    }

    .friends-handle:hover {
      transform: translateY(-5px);
      background: rgba(0, 255, 255, 0.1);
      border-color: var(--accent-cyan);
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.6), 0 0 20px rgba(0, 255, 255, 0.4);
    }

    .handle-content {
      display: flex;
      align-items: center;
      gap: 10px;
      color: #fff;
    }

    .handle-content i {
      font-size: 1.4rem;
      color: var(--accent-cyan);
    }

    .handle-content .count {
      font-size: 0.9rem;
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    .notif-badge {
      position: absolute;
      top: -2px;
      right: -2px;
      width: 14px;
      height: 14px;
      background: #ff0055;
      border-radius: 50%;
      box-shadow: 0 0 10px #ff0055;
      border: 2px solid #0f0f19;
    }

    .friends-drawer {
      position: fixed;
      top: 0;
      right: -360px;
      width: 340px;
      height: 100vh;
      background: rgba(10, 10, 15, 0.95);
      backdrop-filter: blur(20px);
      border-left: 1px solid rgba(255, 255, 255, 0.05);
      z-index: 1001;
      transition: right 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      display: flex;
      flex-direction: column;
      box-shadow: -10px 0 30px rgba(0, 0, 0, 0.8);
    }

    .friends-drawer.open {
      right: 0;
    }

    .drawer-header {
      padding: 30px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .title-wrap {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .title-wrap i { font-size: 1.5rem; }
    .title-wrap h3 {
      margin: 0;
      font-size: 1.4rem;
      font-weight: 800;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #fff !important;
    }

    .cyan-glow { color: var(--accent-cyan); text-shadow: 0 0 10px var(--accent-cyan); }

    .close-btn {
      background: rgba(255, 255, 255, 0.05);
      border: none;
      color: #fff;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      cursor: pointer;
      display: grid;
      place-items: center;
      font-size: 1.5rem;
      transition: 0.3s;
    }

    .close-btn:hover { background: rgba(0, 255, 255, 0.2); color: var(--accent-cyan); }

    .cyber-tabs {
      display: flex;
      padding: 0 15px;
      margin-bottom: 20px;
      gap: 5px;
    }

    .tab-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      padding: 12px 5px;
      background: rgba(255, 255, 255, 0.03) !important;
      border: none !important;
      border-bottom: 3px solid transparent !important;
      color: #666;
      cursor: pointer;
      transition: 0.3s;
      position: relative;
    }

    .tab-item i { font-size: 1.2rem; }
    .tab-item span { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }

    .tab-item.active {
      background: rgba(0, 255, 255, 0.05) !important;
      color: var(--accent-cyan) !important;
      border-bottom-color: var(--accent-cyan) !important;
    }

    .count-pill {
      position: absolute;
      top: 5px;
      right: 5px;
      background: #ff0055;
      color: #fff;
      font-size: 0.6rem;
      padding: 2px 6px;
      border-radius: 10px;
      font-weight: 800;
    }

    .drawer-content {
      flex: 1;
      padding: 0 15px 20px;
      overflow-y: auto;
    }

    .friend-card {
      display: flex;
      align-items: center;
      gap: 15px;
      padding: 12px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-radius: 12px;
      margin-bottom: 10px;
      cursor: pointer;
      transition: 0.3s;
    }

    .friend-card:hover {
      background: rgba(255, 255, 255, 0.06);
      border-color: rgba(0, 255, 255, 0.2);
      transform: translateX(-5px);
    }

    .avatar-box { position: relative; width: 45px; height: 45px; }
    .avatar {
      width: 100%; height: 100%; border-radius: 50%; object-fit: cover;
      border: 2px solid #333;
    }
    .avatar.online { border-color: #00ffaa; box-shadow: 0 0 10px rgba(0, 255, 170, 0.3); }

    .status-indicator {
      position: absolute; bottom: 2px; right: 2px;
      width: 12px; height: 12px; border-radius: 50%;
      background: #444; border: 2.5px solid #0f0f19;
    }
    .status-indicator.online { background: #00ffaa; box-shadow: 0 0 8px #00ffaa; }

    .friend-info { flex: 1; display: flex; flex-direction: column; }
    .friend-name { font-weight: 700; font-size: 0.95rem; color: #fff; }
    .friend-status { font-size: 0.75rem; color: #666; font-weight: 500; }
    .friend-status.online { color: #00ffaa; }

    .actions { display: flex; gap: 8px; }

    .btn-dm, .btn-del, .btn-check, .btn-x, .btn-cancel {
      width: 32px; height: 32px; border-radius: 8px; border: none;
      display: grid; place-items: center; cursor: pointer; transition: 0.2s;
    }

    .btn-dm { background: rgba(0, 255, 255, 0.1); color: var(--accent-cyan); }
    .btn-dm:hover { background: var(--accent-cyan); color: #000; }
    .btn-del { background: rgba(255, 0, 85, 0.1); color: #ff0055; }
    .btn-del:hover { background: #ff0055; color: #fff; }

    .request-card {
      display: flex; align-items: center; gap: 12px;
      padding: 12px; background: rgba(0, 255, 255, 0.03);
      border: 1px solid rgba(0, 255, 255, 0.1); border-radius: 12px;
      margin-bottom: 10px;
    }

    .avatar-sm { width: 35px; height: 35px; border-radius: 50%; border: 1px solid #444; }
    .request-card .info { flex: 1; display: flex; flex-direction: column; }
    .request-card .name { font-weight: 700; font-size: 0.9rem; color: #fff; }
    .request-card .sub { font-size: 0.7rem; color: #888; }

    .btn-group { display: flex; gap: 5px; }
    .btn-check { background: #00ffaa; color: #000; }
    .btn-x { background: rgba(255, 255, 255, 0.1); color: #fff; }

    .btn-cancel { background: rgba(255, 255, 255, 0.05); color: #888; border-radius: 50%; }
    .btn-cancel:hover { background: #ff0055; color: #fff; }

    .empty-state {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; padding: 60px 20px;
      text-align: center; color: #555;
    }

    .empty-state i { font-size: 4rem; margin-bottom: 15px; opacity: 0.3; }
    .empty-state p { margin: 0; font-weight: 700; color: #888; font-size: 1.1rem; }
    .empty-state .hint { font-size: 0.8rem; margin-top: 5px; opacity: 0.6; }

    @keyframes ghostFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
    }
    .ghost-anim { animation: ghostFloat 3s ease-in-out infinite; }
  `
})
export class FriendsDrawerComponent implements OnInit {
  isOpen = signal(false);
  tab = signal<'friends' | 'pending' | 'sent'>('friends');

  onlineCount = signal(0);
  private router = inject(Router);

  isNotAuthRoute() {
    return !this.router.url.includes('/login') && !this.router.url.includes('/register');
  }

  constructor(
    public friendService: FriendService,
    private profileModal: ProfileModalService,
    private ws: WebsocketService,
    private dmService: DmChatService,
    public presenceStats: PresenceStatsService,
    public auth: AuthService
  ) {
    // La cuenta se maneja ahora globalmente por PresenceStatsService
  }

  ngOnInit() {
    this.friendService.loadFriends();
    this.friendService.loadPending();
    this.friendService.loadSentRequests();

    // Listen to real-time presence updates
    this.ws.presenceUpdates$.subscribe((update: PresenceMessage) => {
      const current = this.friendService.friends();
      const idx = current.findIndex(f => f.id === update.userId);
      if (idx !== -1) {
        const updated = [...current];
        updated[idx] = { ...updated[idx], isOnline: update.isOnline };
        this.friendService.friends.set(updated);
      }
    });
  }

  toggleDrawer() {
    if (!this.auth.isLoggedIn()) {
      return; 
    }
    this.isOpen.update(v => !v);
  }

  openProfile(id: number) {
    this.profileModal.open(id);
  }

  respond(id: number, accept: boolean) {
    this.friendService.respondToRequest(id, accept).subscribe();
  }

  removeFriend(id: number) {
    if (confirm('¿Eliminar de tu lista de amigos?')) {
      this.friendService.removeFriend(id).subscribe();
    }
  }

  cancelRequest(id: number) {
    if (confirm('¿Cancelar esta solicitud?')) {
      this.friendService.removeFriend(id).subscribe({
        next: () => {
           this.friendService.loadSentRequests();
        }
      });
    }
  }

  startDm(friend: FriendDTO) {
    this.dmService.openChat({
      id: friend.id,
      username: friend.username,
      avatarUrl: friend.avatarUrl
    });
    this.isOpen.set(false);
  }
}
