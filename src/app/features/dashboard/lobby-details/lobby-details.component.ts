import { Component, OnInit, signal, effect, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LobbyService, LobbyResponse } from '../../../shared/services/lobby.service';
import { PostService, PostResponse } from '../../../shared/services/post.service';
import { ChatService } from '../../../core/services/chat.service';
import { WebsocketService, ChatMessage, PresenceMessage } from '../../../core/services/websocket.service';
import { StompSubscription } from '@stomp/stompjs';
import { ProfileModalService } from '../../../shared/components/profile-modal/profile-modal.service';
import { AuthService } from '../../../core/services/auth.service';
import { Subscription, filter } from 'rxjs';
import { ToastService } from '../../../shared/services/toast.service';

@Component({
  selector: 'app-lobby-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="lobby-layout">
      <div class="lobby-header glass-panel">
        <button class="back-link" routerLink="/home"><i class='bx bx-left-arrow-alt'></i> Volver</button>
        <div class="info">
           <h2>{{ lobby()?.name || 'Cargando Lobby...' }}</h2>
           <span class="cyber-badge">{{ lobby()?.gameName || 'General' }}</span>
           <span class="member-count">{{ members().length }} / {{ lobby()?.maxMembers }} Miembros</span>
           <button class="refresh-btn" (click)="loadData()"><i class='bx bx-refresh'></i> Actualizar</button>
        </div>
        <p class="desc">{{ lobby()?.description }}</p>
      </div>

      <!-- Tab Navigation -->
      <div class="tabs">
         <button [class.active]="tab() === 'feed'" (click)="tab.set('feed')">Muro</button>
         <button [class.active]="tab() === 'chat'" (click)="setChatTab()">Chat en Vivo</button>
         <button [class.active]="tab() === 'members'" (click)="tab.set('members')">Miembros</button>
         @if (lobby()?.ownerUsername === auth.currentUser()?.username) {
            <button [class.active]="tab() === 'requests'" (click)="setRequestsTab()" class="request-tab-btn">
               Solicitudes
               @if (requests().length > 0) {
                  <span class="request-badge">{{ requests().length }}</span>
               }
            </button>
         }
      </div>

      <!-- Content Area -->
      <div class="content-area">
         @if (tab() === 'feed') {
             <div class="feed-tab">
                <!-- Elegant Post Creation Card -->
                <div class="create-post-card glass-panel fade-in">
                  <div class="card-header">
                    <img [src]="'https://ui-avatars.com/api/?name=' + auth.currentUser()?.username" class="avatar-sm">
                    <textarea #postTextarea [(ngModel)]="newPostContent" 
                             placeholder="¿Qué quieres compartir con el lobby?"
                             class="post-textarea"
                             (input)="onInput($event, 'post')"
                             (keydown)="onKeyDown($event, 'post')"></textarea>
                    <!-- Mentions Dropdown -->
                    @if (showMentions() && activeInput() === 'post') {
                      <div class="mention-dropdown post-dropdown glass-panel">
                        @for (member of filteredMembers(); track member.id; let i = $index) {
                          <div class="mention-item" [class.active]="i === mentionIndex()" (click)="insertMention(member.username, 'post')">
                             <img [src]="member.avatarUrl || 'https://ui-avatars.com/api/?name=' + member.username" class="mention-avatar"/>
                             <span>{{ member.username }}</span>
                          </div>
                        }
                      </div>
                    }

                  </div>
                  <div class="card-actions">
                    <button class="btn btn-primary" (click)="createPost()" [disabled]="!newPostContent.trim()">
                      <i class='bx bxs-zap'></i> Publicar
                    </button>
                  </div>
                </div>
                
                <div class="posts-list stagger">
                   @for (post of posts(); track post.id) {
                      <div class="post-card glass-panel fade-in">
                         <div class="post-header-top">
                            <div class="author-box" (click)="openProfileId(post.authorId)">
                               <img [src]="post.authorAvatarUrl || 'https://ui-avatars.com/api/?name=' + post.authorUsername" class="avatar-sm"/>
                               <div class="meta">
                                  <span class="author-name">&#64;{{ post.authorUsername }}</span>
                                  <span class="post-date">{{ post.createdAt | date:'short' }}</span>
                               </div>
                            </div>
                         </div>
                         <div class="post-body-content">
                            <p class="text-content">{{ post.content }}</p>
                            @if (post.media && post.media.length > 0) {
                               <div class="post-media-grid">
                                  @for (m of post.media; track m.url) {
                                     <img [src]="m.url" class="media-image" />
                                  }
                               </div>
                            }
                         </div>
                      </div>
                   } @empty {
                      <div class="empty-state-container">
                        <i class='bx bx-message-square-x'></i>
                        <p>No hay publicaciones en este lobby.</p>
                      </div>
                   }
                </div>
             </div>
         } @else if (tab() === 'chat') {
          <div class="chat-tab glass-panel">
                <div class="messages-container" #scrollContainer>
                   @if (loadingHistory()) {
                      <div class="chat-loading">
                         <i class='bx bx-loader-alt bx-spin'></i>
                         <p>Recuperando historial...</p>
                      </div>
                   } @else {
                      @for (msg of chatMessages(); track msg.id) {
                         <div class="msg" [class.me]="msg.senderId === myId">
                            <div class="chat-avatar-wrapper" (click)="openProfileId(msg.senderId)">
                               <img [src]="msg.avatarUrl || 'https://ui-avatars.com/api/?name=' + msg.username" class="chat-avatar"/>
                            </div>
                            <div class="bubble-wrapper">
                               <span class="sender-name">{{ msg.username }}</span>
                               <div class="bubble neon-border">
                                  <p>{{ msg.content }}</p>
                                  <span class="time">{{ msg.sentAt | date:'shortTime' }}</span>
                               </div>
                            </div>
                         </div>
                      } @empty {
                         <div class="empty-state">
                            <i class='bx bxs-chat bx-tada'></i>
                            <p>No hay mensajes. ¡Sé el primero en saludar!</p>
                         </div>
                      }
                   }
                </div>
               <div class="chat-input input-area" style="position: relative;">
                  <!-- Mentions Dropdown -->
                  @if (showMentions() && activeInput() === 'chat') {
                    <div class="mention-dropdown glass-panel chat-dropdown">
                      @for (member of filteredMembers(); track member.id; let i = $index) {
                        <div class="mention-item" [class.active]="i === mentionIndex()" (click)="insertMention(member.username, 'chat')">
                           <img [src]="member.avatarUrl || 'https://ui-avatars.com/api/?name=' + member.username" class="mention-avatar"/>
                           <span>{{ member.username }}</span>
                        </div>
                      }
                    </div>
                  }
                  <input #chatInput [(ngModel)]="newChatMessage" 
                         (input)="onInput($event, 'chat')"
                         (keydown)="onKeyDown($event, 'chat')"
                         placeholder="Mensaje para el grupo..."/>
                  <button class="cyber-button" (click)="sendChat()">➤</button>
               </div>
            </div>
         } @else if (tab() === 'members') {
            <div class="members-tab glass-panel">
               <div class="member-grid">
                  @for (m of members(); track m.id) {
                     <div class="member-card" (click)="openProfileId(m.id)">
                        <div class="avatar-wrapper">
                           <img [src]="m.avatarUrl || 'assets/default-avatar.png'" class="avatar lg"/>
                        </div>
                        <span class="username">{{ m.username }}</span>
                        <span class="role cyber-badge inline" *ngIf="m.role === 'OWNER'">👑 Dueño</span>
                     </div>
                  }
               </div>
            </div>
          } @else if (tab() === 'requests') {
             <div class="requests-tab glass-panel fade-in">
                <h3 class="tab-title">Solicitudes Pendientes</h3>
                <div class="requests-list">
                   @for (req of requests(); track req.id) {
                      <div class="request-card glass-panel">
                         <div class="user-info">
                            <img [src]="req.avatarUrl || 'https://ui-avatars.com/api/?name=' + req.username" class="avatar-sm">
                            <div class="details">
                               <span class="username">&#64;{{ req.username }}</span>
                               <span class="date">{{ req.createdAt | date:'short' }}</span>
                            </div>
                         </div>
                         <div class="actions">
                            <button class="btn btn-icon btn-success" (click)="acceptRequest(req.id)" title="Aceptar">
                               <i class='bx bx-check'></i>
                            </button>
                            <button class="btn btn-icon btn-danger" (click)="rejectRequest(req.id)" title="Rechazar">
                               <i class='bx bx-x'></i>
                            </button>
                         </div>
                      </div>
                   } @empty {
                      <div class="empty-state">
                         <i class='bx bx-paper-plane'></i>
                         <p>No hay solicitudes pendientes en este momento.</p>
                      </div>
                   }
                </div>
             </div>
          }
       </div>
    </div>
  `,
  styleUrls: ['./lobby-details.component.css']
})
export class LobbyDetailsComponent implements OnInit, OnDestroy {
  lobbyId!: number;
  lobby = signal<LobbyResponse | null>(null);
  members = signal<any[]>([]);
  posts = signal<PostResponse[]>([]);
  chatMessages = signal<ChatMessage[]>([]);
  requests = signal<any[]>([]);
  
  tab = signal<'feed' | 'chat' | 'members' | 'requests'>('feed');
  loadingHistory = signal(false);
  
  newPostContent = '';
  newChatMessage = '';

  myId = 0;
  wsSub?: StompSubscription | null;
  eventsSub?: StompSubscription | null;
  realtimeSub?: Subscription;
  eventsSignalSub?: Subscription;
  connectedSub?: Subscription;
  // --- Mentions Autocomplete State ---
  showMentions = signal(false);
  mentionQuery = signal('');
  filteredMembers = signal<any[]>([]);
  mentionIndex = signal(0);
  activeInput = signal<'post' | 'chat' | null>(null);

  @ViewChild('scrollContainer') scrollRef!: ElementRef;
  @ViewChild('postTextarea') postTextarea!: ElementRef<HTMLTextAreaElement>;
  @ViewChild('chatInput') chatInput!: ElementRef<HTMLInputElement>;

  constructor(
    private route: ActivatedRoute,
    private lobbyService: LobbyService,
    private postService: PostService,
    private chatService: ChatService,
    private ws: WebsocketService,
    private profileModal: ProfileModalService,
    public auth: AuthService,
    private toast: ToastService
  ) {
    this.myId = this.auth.currentUser()?.userId || 0;
  }

  ngOnInit() {
     this.route.paramMap.subscribe(params => {
        const idStr = params.get('id');
        if (idStr) {
           this.lobbyId = +idStr;
           
           const token = this.auth.getToken();
           if (token) this.ws.connect(token);

           this.loadData();
           this.setupRealtime();
        }
     });

    this.realtimeSub = this.ws.lobbyMessages$.subscribe(data => {
       if (data.lobbyId === this.lobbyId) {
          this.chatMessages.update(msgs => [...msgs, data.msg]);
          this.scrollToBottom();
       }
    });

    this.eventsSignalSub = this.ws.lobbyEvents$.subscribe(data => {
       if (data.lobbyId === this.lobbyId) {
          const { type, payload } = data.event;
          
          if (type === 'POST_CREATED') {
             // Verify if we already have it to avoid duplication if we created it
             const exists = this.posts().find(p => p.id === payload.id);
             if (!exists) {
                this.posts.update(p => [payload, ...p]);
             }
          } 
          else if (type === 'POST_DELETED') {
             this.posts.update(p => p.filter(x => x.id !== payload));
          }
          else if (type === 'MEMBER_JOINED') {
             const exists = this.members().find(m => m.id === payload.id);
             if (!exists) {
                this.members.update(m => [...m, payload]);
             }
          }
          else if (type === 'MEMBER_LEFT') {
             this.members.update(m => m.filter(x => x.id !== payload));
          }
       }
    });
  }

  ngOnDestroy() {
    if (this.wsSub) this.wsSub.unsubscribe();
    if (this.eventsSub) this.eventsSub.unsubscribe();
    if (this.realtimeSub) this.realtimeSub.unsubscribe();
    if (this.eventsSignalSub) this.eventsSignalSub.unsubscribe();
    if (this.connectedSub) this.connectedSub.unsubscribe();
  }

  loadData() {
    this.chatMessages.set([]); // Clear previous lobby chat messages
    this.lobbyService.getById(this.lobbyId).subscribe({
      next: (res) => this.lobby.set(res),
      error: (e) => {
        if (e.status === 403) this.toast.error('Sesión expirada o sin acceso. Por favor re-loguea.');
      }
    });

    this.lobbyService.getMembers(this.lobbyId).subscribe(res => this.members.set(res));
    this.loadRequests();

    this.postService.getLobbyFeed(this.lobbyId).subscribe({
      next: (res) => this.posts.set(res),
      error: (e) => console.error('Lobby feed failed', e)
    });

    this.chatService.getLobbyHistory(this.lobbyId).subscribe({
      next: (res) => {
        console.log(`LobbyDetails: Received ${res.length} history messages`, res);
        this.chatMessages.set(res);
        this.scrollToBottom();
      },
      error: (e) => {
          console.error('Lobby chat history failed', e);
          this.toast.error('Error al cargar el historial del chat');
      }
    });
  }

  setupRealtime() {
    // Se suscribe al canal del lobby en cuanto el WS se conecte (o reconecte)
    this.connectedSub = this.ws.connected$.pipe(
      filter(connected => connected)
    ).subscribe(() => {
      if (this.wsSub) {
        try { this.wsSub.unsubscribe(); } catch (_) {}
      }
      if (this.eventsSub) {
        try { this.eventsSub.unsubscribe(); } catch (_) {}
      }
      this.wsSub = this.ws.subscribeToLobby(this.lobbyId);
      this.eventsSub = this.ws.subscribeToLobbyEvents(this.lobbyId);
    });
  }

  setChatTab() {
     this.tab.set('chat');
     this.refreshChatHistory();
  }

  setRequestsTab() {
    this.tab.set('requests');
    this.loadRequests();
  }

  loadRequests() {
    if (this.lobby()?.ownerUsername !== this.auth.currentUser()?.username) return;
    this.lobbyService.getJoinRequests(this.lobbyId).subscribe(res => this.requests.set(res));
  }

  acceptRequest(requestId: number) {
    this.lobbyService.reviewRequest(requestId, true).subscribe({
      next: () => {
        this.toast.success('Solicitud aceptada');
        this.loadRequests();
        this.loadData(); // To refresh members
      },
      error: () => this.toast.error('Error al aceptar solicitud')
    });
  }

  rejectRequest(requestId: number) {
    this.lobbyService.reviewRequest(requestId, false).subscribe({
      next: () => {
        this.toast.success('Solicitud rechazada');
        this.loadRequests();
      },
      error: () => this.toast.error('Error al rechazar solicitud')
    });
  }

  refreshChatHistory() {
     this.loadingHistory.set(true);
     this.chatService.getLobbyHistory(this.lobbyId).subscribe({
        next: (res) => {
           this.chatMessages.set(res);
           this.loadingHistory.set(false);
           this.scrollToBottom();
        },
        error: (err) => {
           this.loadingHistory.set(false);
        }
     });
  }

  createPost() {
    if (!this.newPostContent.trim()) return;
    this.postService.createPost(this.newPostContent, this.lobbyId).subscribe(res => {
       this.posts.update(p => [res, ...p]);
       this.newPostContent = '';
    });
  }

  sendChat() {
    if (!this.newChatMessage.trim()) return;
    this.ws.sendLobbyMessage(this.lobbyId, this.newChatMessage);
    this.newChatMessage = '';
  }

  openProfileId(id: number) {
    this.profileModal.open(id);
  }

  scrollToBottom() {
     if (this.tab() !== 'chat') return;
     setTimeout(() => {
        if (this.scrollRef) {
           this.scrollRef.nativeElement.scrollTop = this.scrollRef.nativeElement.scrollHeight;
        }
     }, 100);
  }

  // --- Mentions Logic ---
  onInput(event: Event, inputType: 'post' | 'chat') {
    const el = event.target as HTMLInputElement | HTMLTextAreaElement;
    const val = el.value;
    const cursor = el.selectionStart || 0;

    const textBeforeCursor = val.substring(0, cursor);
    const lastAtIdx = textBeforeCursor.lastIndexOf('@');

    if (lastAtIdx !== -1 && !/\\s/.test(textBeforeCursor.substring(lastAtIdx))) {
      const query = textBeforeCursor.substring(lastAtIdx + 1).toLowerCase();
      const matches = this.members().filter(m => m.username.toLowerCase().includes(query));
      
      if (matches.length > 0) {
         this.filteredMembers.set(matches.slice(0, 5));
         this.mentionQuery.set(query);
         this.showMentions.set(true);
         this.activeInput.set(inputType);
         this.mentionIndex.set(0);
         return;
      }
    }
    this.closeMentions();
  }

  onKeyDown(event: KeyboardEvent, inputType: 'post' | 'chat') {
    if (this.showMentions()) {
      if (event.key === 'ArrowDown') {
         event.preventDefault();
         this.mentionIndex.update(i => (i + 1) % this.filteredMembers().length);
         return;
      } else if (event.key === 'ArrowUp') {
         event.preventDefault();
         this.mentionIndex.update(i => (i - 1 + this.filteredMembers().length) % this.filteredMembers().length);
         return;
      } else if (event.key === 'Enter' || event.key === 'Tab') {
         event.preventDefault();
         this.insertMention(this.filteredMembers()[this.mentionIndex()].username, inputType);
         return;
      } else if (event.key === 'Escape') {
         this.closeMentions();
         return;
      }
    } else {
      // Send chat on Enter if no mentions dropdown is open
      if (inputType === 'chat' && event.key === 'Enter') {
         event.preventDefault();
         this.sendChat();
      }
    }
  }

  insertMention(username: string, inputType: 'post' | 'chat' | null = null) {
    if (!inputType) inputType = this.activeInput();
    if (!inputType) return;

    let currentValue = inputType === 'post' ? this.newPostContent : this.newChatMessage;
    const el = inputType === 'post' ? this.postTextarea?.nativeElement : this.chatInput?.nativeElement;
    
    if (!el) return;
    
    const cursor = el.selectionStart || 0;
    const textBeforeCursor = currentValue.substring(0, cursor);
    const textAfterCursor = currentValue.substring(cursor);
    const lastAtIdx = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIdx !== -1) {
       const beforeAt = textBeforeCursor.substring(0, lastAtIdx);
       const newValue = beforeAt + '@' + username + ' ' + textAfterCursor;
       
       if (inputType === 'post') {
          this.newPostContent = newValue;
       } else {
          this.newChatMessage = newValue;
       }
       
       setTimeout(() => {
          const newCursorPos = beforeAt.length + username.length + 2;
          el.setSelectionRange(newCursorPos, newCursorPos);
          el.focus();
       }, 0);
    }
    this.closeMentions();
  }

  closeMentions() {
     this.showMentions.set(false);
     this.mentionQuery.set('');
     this.filteredMembers.set([]);
     this.activeInput.set(null);
  }
}
