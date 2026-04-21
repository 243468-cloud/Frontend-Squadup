import { Component, OnInit, signal, effect, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatMessage, WebsocketService } from '../../../core/services/websocket.service';
import { ChatService } from '../../../core/services/chat.service';
import { DmChatService } from './dm-chat.service';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileModalService } from '../profile-modal/profile-modal.service';

@Component({
  selector: 'app-dm-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (dmService.activeChat()) {
       <div class="dm-window glass-panel">
          <div class="dm-header">
             <div class="user-info" (click)="openProfile(dmService.activeChat()!.id)">
               <div class="avatar-wrapper">
                 <img [src]="dmService.activeChat()?.avatarUrl || 'https://ui-avatars.com/api/?name=' + dmService.activeChat()?.username" class="avatar"/>
               </div>
               <span class="name">{{ dmService.activeChat()?.username }}</span>
             </div>
             <button class="close-btn-minimal" (click)="close()"><i class='bx bx-x'></i></button>
          </div>

          <div class="messages custom-scrollbar" #scrollContainer>
             @for (msg of messages(); track msg.id) {
                <div class="msg" [class.me]="msg.senderId === myId">
                   <div class="bubble">
                      <p>{{ msg.content }}</p>
                      <span class="time">{{ msg.sentAt | date:'shortTime' }}</span>
                   </div>
                </div>
             } @empty {
                <div class="dm-empty">
                   <i class='bx bx-message-square-dots bx-tada'></i>
                   <p>Inicia la conversación con {{ dmService.activeChat()?.username }}</p>
                </div>
             }
          </div>

          <div class="dm-input-wrap">
             <input [(ngModel)]="content" placeholder="Escribe un mensaje..." (keyup.enter)="send()"/>
             <button class="send-btn-pill" (click)="send()">
                <i class='bx bxs-paper-plane'></i>
             </button>
          </div>
       </div>
    }
  `,
  styles: `
    .dm-window {
      position: fixed;
      bottom: 25px;
      right: 360px;
      width: 320px;
      height: 480px;
      background: rgba(10, 10, 18, 0.95);
      backdrop-filter: blur(25px);
      border: 1px solid rgba(255, 255, 255, 0.05);
      border-radius: 20px;
      display: flex;
      flex-direction: column;
      z-index: 1000;
      box-shadow: 0 10px 40px rgba(0,0,0,0.6);
      overflow: hidden;
      animation: slideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }

    @keyframes slideUp {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .dm-header {
      padding: 18px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(255, 255, 255, 0.02);
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }

    .user-info { display: flex; align-items: center; gap: 12px; cursor: pointer; }
    .avatar-wrapper {
      width: 34px; height: 34px; border-radius: 50%;
      border: 2px solid #a855f7; padding: 2px;
    }
    .avatar { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
    .name { font-weight: 700; color: #fff; font-size: 0.95rem; }
    
    .close-btn-minimal {
      background: rgba(255,255,255,0.05); border: none; color: #fff;
      width: 30px; height: 30px; border-radius: 8px; cursor: pointer;
      display: grid; place-items: center; transition: 0.2s;
    }
    .close-btn-minimal:hover { background: #ef4444; }

    .messages {
      flex: 1; padding: 20px; overflow-y: auto;
      display: flex; flex-direction: column; gap: 14px;
    }

    .msg { display: flex; max-width: 85%; }
    .msg.me { align-self: flex-end; }
    .msg:not(.me) { align-self: flex-start; }

    .bubble {
      padding: 12px 16px; border-radius: 18px;
      background: rgba(255,255,255,0.05); color: #fff;
    }

    .msg.me .bubble {
      background: linear-gradient(135deg, #9333ea 0%, #db2777 100%);
      box-shadow: 0 4px 15px rgba(168, 85, 247, 0.3);
      border-bottom-right-radius: 4px;
    }

    .msg:not(.me) .bubble {
      background: rgba(255, 255, 255, 0.08);
      border-bottom-left-radius: 4px;
    }

    .bubble p { margin: 0; font-size: 0.9rem; line-height: 1.4; }
    .time { font-size: 0.65rem; opacity: 0.5; display: block; text-align: right; margin-top: 5px; }

    .dm-empty {
      height: 100%; display: flex; flex-direction: column;
      align-items: center; justify-content: center; opacity: 0.3; text-align: center;
    }
    .dm-empty i { font-size: 3rem; margin-bottom: 10px; }

    .dm-input-wrap {
      padding: 15px; display: flex; gap: 10px;
      background: rgba(0,0,0,0.2); border-top: 1px solid rgba(255,255,255,0.05);
    }

    input {
      flex: 1; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
      color: #fff; padding: 12px 18px; border-radius: 25px; outline: none; font-size: 0.9rem;
      transition: 0.3s;
    }
    input:focus { border-color: #a855f7; box-shadow: 0 0 10px rgba(168, 85, 247, 0.2); }

    .send-btn-pill {
      background: #a855f7; color: #fff; border: none; border-radius: 50%;
      width: 42px; height: 42px; cursor: pointer; transition: 0.3s;
      display: grid; place-items: center; font-size: 1.2rem;
    }
    .send-btn-pill:hover { transform: scale(1.1); background: #9333ea; box-shadow: 0 0 15px rgba(168, 85, 247, 0.4); }
  `
})
export class DmChatComponent implements OnInit {
  messages = signal<ChatMessage[]>([]);
  content = '';
  myId = 0;

  @ViewChild('scrollContainer') scrollRef!: ElementRef;

  constructor(
    public dmService: DmChatService,
    private chatApi: ChatService,
    private ws: WebsocketService,
    private auth: AuthService,
    private profileModal: ProfileModalService
  ) {
    effect(() => {
      this.myId = this.auth.currentUser()?.userId || 0;
    }, { allowSignalWrites: true });

    effect(() => {
      const chatTarget = this.dmService.activeChat();
      if (chatTarget) {
        this.messages.set([]); 
        this.loadHistory(chatTarget.id);
      }
    }, { allowSignalWrites: true });
  }

  ngOnInit() {
    this.ws.directMessages$.subscribe(msg => {
       const target = this.dmService.activeChat();
       const me = this.auth.currentUser()?.userId || 0;
       if (target && (msg.senderId === target.id || msg.senderId === me)) {
          this.messages.update(msgs => [...msgs, msg]);
          this.scrollToBottom();
       }
    });
  }

  loadHistory(friendId: number) {
    this.chatApi.getDmHistory(friendId).subscribe({
      next: (history) => {
        this.messages.set(history);
        this.scrollToBottom();
      },
      error: () => console.error('Error loading DM history')
    });
  }

  send() {
    if (!this.content.trim()) return;
    const target = this.dmService.activeChat();
    if (target) {
      this.ws.sendDirectMessage(target.id, this.content);
      this.messages.update(m => [...m, {
         id: Date.now(),
         senderId: this.myId,
         username: this.auth.currentUser()?.username || 'Yo',
         avatarUrl: '',
         content: this.content,
         type: 'TEXT',
         sentAt: new Date().toISOString()
      }]);
      this.content = '';
      this.scrollToBottom();
    }
  }

  openProfile(id: number) {
    this.profileModal.open(id);
  }

  scrollToBottom() {
    setTimeout(() => {
      if (this.scrollRef) {
        this.scrollRef.nativeElement.scrollTop = this.scrollRef.nativeElement.scrollHeight;
      }
    }, 100);
  }

  close() {
    this.dmService.closeChat();
  }
}
