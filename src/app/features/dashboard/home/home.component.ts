import { Component, OnInit, OnDestroy, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule }    from '@angular/common';
import { FormsModule }     from '@angular/forms';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent }from '../../../shared/components/sidebar/sidebar.component';
import { ChatService, ChatMessage } from '../../../shared/services/chat.service';
import { PostService, PostResponse }from '../../../shared/services/post.service';
import { AuthService }     from '../../../core/services/auth.service';
import { ToastService }    from '../../../shared/services/toast.service';
import { LobbyService, LobbyResponse } from '../../../shared/services/lobby.service';
import { NotificationService } from '../../../shared/services/notification.service';
import { FriendService }   from '../../../core/services/friend.service';
import { WebsocketService } from '../../../core/services/websocket.service';
import { Subscription, forkJoin } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent, SidebarComponent],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit, OnDestroy {
  chatSvc   = inject(ChatService);
  postSvc   = inject(PostService);
  auth      = inject(AuthService);
  toast     = inject(ToastService);
  notifSvc  = inject(NotificationService);
  lobbySvc  = inject(LobbyService);
  friendSvc = inject(FriendService);
  ws        = inject(WebsocketService);

  posts       = signal<PostResponse[]>([]);
  messages    = signal<ChatMessage[]>([]);
  newMessage  = signal('');
  activeLobbyId = signal<number | null>(null);
  loadingPosts = signal(true);
  myLobbies    = signal<LobbyResponse[]>([]);

  // Create Post state
  postContent = signal('');
  postImage   = signal<string | null>(null);
  creatingPost = signal(false);

  // --- Mentions Autocomplete State ---
  members = signal<any[]>([]);
  showMentions = signal(false);
  mentionQuery = signal('');
  filteredMembers = signal<any[]>([]);
  mentionIndex = signal(0);

  @ViewChild('postTextarea') postTextarea!: ElementRef<HTMLTextAreaElement>;

  private subs: Subscription[] = [];

  ngOnInit(): void {
    this.loadInitialData();
    this.friendSvc.loadFriends();

    // Connect Unified WebSocket
    const token = this.auth.getToken();
    if (token) this.ws.connect(token);

    this.subs.push(
      this.chatSvc.lobbyMessages.subscribe(m => {
        this.messages.update(msgs => [...msgs, m]);
      }),
      this.chatSvc.notifications.subscribe(n => {
        this.notifSvc.incrementUnread();
        this.toast.info(n.message ?? 'Nueva notificación');
      }),
      this.ws.lobbyEvents$.subscribe(data => {
         const { type, payload } = data.event;
         
         if (type === 'POST_CREATED') {
            const exists = this.posts().find(p => p.id === payload.id);
            if (!exists) {
               // Update UI with incoming post
               this.posts.update(p => [payload, ...p]);
               // We could also show a mini toast:
               // this.toast.info(`Nuevo spot en ${payload.lobbyName}`);
            }
         } else if (type === 'POST_DELETED') {
            this.posts.update(p => p.filter(x => x.id !== payload));
         }
         // Member updates are not currently displayed directly in the Home feed view
         // so we don't necessarily need to handle them here, but we could if we wanted
         // to show a feed event "User joined the lobby!".
      })
    );
  }

  loadInitialData(): void {
    this.loadingPosts.set(true);
    forkJoin({
      posts: this.postSvc.getMine(),
      my:    this.lobbySvc.getMyLobbies(),
      joined: this.lobbySvc.getJoinedLobbies()
    }).subscribe({
      next: res => {
        this.posts.set(res.posts);
        const lobbies = [...res.my, ...res.joined];
        this.myLobbies.set(lobbies);
        this.loadingPosts.set(false);
        
        // Subscribe to real-time events for ALL my lobbies
        lobbies.forEach(lb => {
           this.ws.subscribeToLobbyEvents(lb.id);
        });
      },
      error: () => this.loadingPosts.set(false)
    });
  }

  onImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        // Here we could add compression using a canvas if needed, 
        // but for now let's just use the Base64 result
        this.postImage.set(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }

  onLobbyChange(lobbyId: number | null): void {
    this.activeLobbyId.set(lobbyId);
    if (lobbyId) {
       this.lobbySvc.getMembers(lobbyId).subscribe(res => this.members.set(res));
    } else {
       this.members.set([]);
    }
  }

  // --- MENTIONS LOGIC ---
  onInput(event: Event) {
    const textarea = event.target as HTMLTextAreaElement;
    const val = textarea.value;
    this.postContent.set(val);

    const cursor = textarea.selectionStart;
    const textBeforeCursor = val.substring(0, cursor);

    const lastAtIdx = textBeforeCursor.lastIndexOf('@');
    if (lastAtIdx !== -1 && !/\s/.test(textBeforeCursor.substring(lastAtIdx))) {
      const query = textBeforeCursor.substring(lastAtIdx + 1).toLowerCase();
      const matches = this.members().filter(m => m.username.toLowerCase().includes(query));
      
      if (matches.length > 0) {
         this.filteredMembers.set(matches.slice(0, 5));
         this.mentionQuery.set(query);
         this.showMentions.set(true);
         this.mentionIndex.set(0);
         return;
      }
    }
    
    this.showMentions.set(false);
  }

  onKeyDown(event: KeyboardEvent) {
    if (this.showMentions()) {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          this.mentionIndex.update(i => (i + 1) % this.filteredMembers().length);
          break;
        case 'ArrowUp':
          event.preventDefault();
          this.mentionIndex.update(i => (i - 1 + this.filteredMembers().length) % this.filteredMembers().length);
          break;
        case 'Enter':
        case 'Tab':
          event.preventDefault();
          const member = this.filteredMembers()[this.mentionIndex()];
          this.insertMention(member.username);
          break;
        case 'Escape':
          this.showMentions.set(false);
          break;
      }
    }
  }

  insertMention(username: string) {
    const inputEl = this.postTextarea.nativeElement;
    const val = inputEl.value;
    const cursor = inputEl.selectionStart;
    const textBeforeCursor = val.substring(0, cursor);
    const lastAtIdx = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIdx === -1) return;

    const textAfterCursor = val.substring(cursor);
    const beforeAt = val.substring(0, lastAtIdx);

    const newValue = beforeAt + '@' + username + ' ' + textAfterCursor;
    
    this.postContent.set(newValue);
    this.showMentions.set(false);

    // Reposition cursor
    setTimeout(() => {
      const newCursorPos = lastAtIdx + username.length + 2; 
      inputEl.setSelectionRange(newCursorPos, newCursorPos);
      inputEl.focus();
    }, 0);
  }


  createSpot(): void {
    const content = this.postContent().trim();
    const lobbyId = this.activeLobbyId();
    
    if (!content) {
      this.toast.error('El contenido es obligatorio');
      return;
    }
    if (!lobbyId) {
      this.toast.error('Selecciona un lobby para publicar tu spot');
      return;
    }

    this.creatingPost.set(true);
    this.postSvc.createPost(content, lobbyId, this.postImage() || undefined).subscribe({
      next: newPost => {
        this.posts.update(p => [newPost, ...p]);
        this.postContent.set('');
        this.postImage.set(null);
        this.creatingPost.set(false);
        this.toast.success('¡Spot publicado con éxito! ⚡');
      },
      error: () => {
        this.creatingPost.set(false);
        this.toast.error('Error al publicar el spot');
      }
    });
  }

  enterLobbyChat(lobbyId: number): void {
    this.activeLobbyId.set(lobbyId);
    this.messages.set([]);
    this.chatSvc.subscribeLobby(lobbyId);
  }

  sendMessage(): void {
    const content = this.newMessage().trim();
    const lid = this.activeLobbyId();
    if (!content || !lid) return;
    this.chatSvc.sendLobbyMessage(lid, content);
    this.newMessage.set('');
  }

  toggleSave(postId: number): void {
    this.postSvc.toggleSave(postId).subscribe({
      next:  r => this.toast.success(r.saved ? 'Post guardado' : 'Post eliminado de guardados'),
      error: () => this.toast.error('Error al guardar')
    });
  }

  deletePost(id: number): void {
    this.postSvc.deletePost(id).subscribe({
      next: () => {
        this.posts.update(p => p.filter(x => x.id !== id));
        this.toast.success('Post eliminado');
      },
      error: () => this.toast.error('Error al eliminar post')
    });
  }

  timeAgo(d: string): string {
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff/60000);
    if (m < 1) return 'Ahora';
    if (m < 60) return `${m}m`;
    const h = Math.floor(m/60);
    if (h < 24) return `${h}h`;
    return `${Math.floor(h/24)}d`;
  }

  ngOnDestroy(): void { this.subs.forEach(s => s.unsubscribe()); }
}
