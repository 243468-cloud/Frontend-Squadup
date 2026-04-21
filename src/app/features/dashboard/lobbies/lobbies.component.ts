import { Component, OnInit } from '@angular/core';
import { CommonModule }    from '@angular/common';
import { Router }          from '@angular/router';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent }from '../../../shared/components/sidebar/sidebar.component';
import { LobbyCardComponent } from '../../../shared/components/lobby-card/lobby-card.component';
import { LobbyService, LobbyResponse } from '../../../shared/services/lobby.service';
import { AuthService }     from '../../../core/services/auth.service';
import { ToastService }    from '../../../shared/services/toast.service';
import { WebsocketService, LobbyEvent } from '../../../core/services/websocket.service';
import { signal, computed, inject } from '@angular/core';
import { FormsModule }      from '@angular/forms';
import { Subscription } from 'rxjs';
import { TutorialModalComponent } from '../../../shared/components/tutorial-modal/tutorial-modal.component';

@Component({
  selector: 'app-lobbies',
  standalone: true,
  imports: [CommonModule, NavbarComponent, SidebarComponent, LobbyCardComponent, FormsModule, TutorialModalComponent],
  templateUrl: './lobbies.component.html',
  styleUrls: ['./lobbies.component.css']
})
export class LobbiesComponent implements OnInit {
  myLobbies     = signal<LobbyResponse[]>([]);
  joinedLobbies = signal<LobbyResponse[]>([]);
  publicLobbies = signal<LobbyResponse[]>([]);
  loading       = signal(true);
  activeTab     = signal<'my' | 'joined' | 'explore'>('explore');
  searchQuery   = signal('');
  
  stats = signal({ activeLobbies: 0, onlinePlayers: 0 });
  showTutorial = signal(false);
  
  private ws = inject(WebsocketService);
  private lobbySub?: Subscription;

  filteredPublicLobbies = computed(() => {
    const query = this.searchQuery().toLowerCase();
    if (!query) return this.publicLobbies();
    return this.publicLobbies().filter(l => 
      l.name.toLowerCase().includes(query) || 
      l.gameName?.toLowerCase().includes(query)
    );
  });

  constructor(
    private lobbySvc: LobbyService,
    private auth: AuthService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const token = this.auth.getToken();
    if (token) this.ws.connect(token);
    
    this.loadAll();
    this.loadStats();
    this.setupRealtimeLobbies();
  }

  loadStats(): void {
    this.lobbySvc.getStatsSummary().subscribe(s => this.stats.set(s));
  }

  ngOnDestroy(): void {
    if (this.lobbySub) this.lobbySub.unsubscribe();
  }

  setupRealtimeLobbies(): void {
    this.lobbySub = this.ws.globalLobbyEvents$.subscribe(event => {
      const type = event.type;
      const payload = event.payload;

      if (type === 'LOBBY_CREATED') {
        const exists = this.publicLobbies().some(l => l.id === payload.id);
        if (!exists) {
          this.publicLobbies.update(list => [payload, ...list]);
        }
      } else if (type === 'LOBBY_UPDATED') {
        this.publicLobbies.update(list => list.map(l => l.id === payload.id ? payload : l));
        this.myLobbies.update(list => list.map(l => l.id === payload.id ? { ...payload, isOwner: true } : l));
      } else if (type === 'LOBBY_DELETED') {
        this.publicLobbies.update(list => list.filter(l => l.id !== payload));
        this.myLobbies.update(list => list.filter(l => l.id !== payload));
        this.joinedLobbies.update(list => list.filter(l => l.id !== payload));
      }
    });
  }

  loadAll(): void {
    this.loading.set(true);
    let done = 0;
    const total = 3;
    const check = () => { if (++done === total) this.loading.set(false); };

    this.lobbySvc.getMyLobbies().subscribe({
      next: (l: LobbyResponse[]) => { this.myLobbies.set(this.withOwner(l)); check(); },
      error: () => check()
    });
    this.lobbySvc.getJoinedLobbies().subscribe({
      next: (l: LobbyResponse[]) => { this.joinedLobbies.set(l); check(); },
      error: () => check()
    });
    this.lobbySvc.getPublicLobbies().subscribe({
      next: (l: LobbyResponse[]) => { 
        this.publicLobbies.set(l); 
        check(); 
      },
      error: () => check()
    });
  }

  withOwner(list: LobbyResponse[]): LobbyResponse[] {
    const me = this.auth.currentUser()?.username ?? '';
    return list.map(l => ({ ...l, isOwner: l.ownerUsername === me }));
  }

  createLobby(): void { this.router.navigate(['/lobbies/create']); }
  editLobby(id: number): void { this.router.navigate(['/lobbies', id, 'edit']); }

  deleteLobby(id: number): void {
    this.lobbySvc.delete(id).subscribe({
      next: () => {
        this.myLobbies.update(l => l.filter((x: LobbyResponse) => x.id !== id));
        this.toast.success('Lobby eliminado');
      },
      error: () => this.toast.error('Error al eliminar lobby')
    });
  }

  joinLobby(id: number): void {
    this.lobbySvc.join(id).subscribe({
      next: (r: { message: string }) => {
        this.toast.success(r.message || 'Solicitud enviada');
        this.loadAll(); // Refresh to reflect joined state
      },
      error: (e: any) => this.toast.error(e?.error?.message ?? 'Error al unirse')
    });
  }

  leaveLobby(id: number): void {
    this.lobbySvc.leave(id).subscribe({
      next: () => {
        this.joinedLobbies.update(l => l.filter((x: LobbyResponse) => x.id !== id));
        this.toast.success('Saliste del lobby');
      },
      error: () => this.toast.error('Error al salir')
    });
  }
}
