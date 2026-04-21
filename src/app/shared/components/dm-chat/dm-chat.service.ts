import { Injectable, signal, WritableSignal } from '@angular/core';

export interface ChatTarget {
  id: number;
  username: string;
  avatarUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class DmChatService {
  public activeChat: WritableSignal<ChatTarget | null> = signal(null);

  openChat(target: ChatTarget) {
    this.activeChat.set(target);
  }

  closeChat() {
    this.activeChat.set(null);
  }
}
