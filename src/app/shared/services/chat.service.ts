import { Injectable, OnDestroy } from '@angular/core';
import { Client, IMessage }      from '@stomp/stompjs';
import SockJS                    from 'sockjs-client';
import { Subject }               from 'rxjs';
import { environment }           from '../../../environments/environment';
import { AuthService }           from '../../core/services/auth.service';

export interface ChatMessage {
  id:       number;
  senderId: number;
  username: string;
  avatar:   string | null;
  content:  string;
  type:     'TEXT' | 'IMAGE' | 'GIF' | 'SYSTEM';
  sentAt:   string;
}

@Injectable({ providedIn: 'root' })
export class ChatService implements OnDestroy {
  private client: Client | null = null;
  private lobbyMessages$  = new Subject<ChatMessage>();
  private dmMessages$     = new Subject<ChatMessage>();
  private notifications$  = new Subject<any>();

  readonly lobbyMessages  = this.lobbyMessages$.asObservable();
  readonly dmMessages     = this.dmMessages$.asObservable();
  readonly notifications  = this.notifications$.asObservable();

  constructor(private auth: AuthService) {}

  /** @deprecated Usar WebsocketService.connect() */
  connect(): void {
    // Redirigir al servicio unificado para evitar conflictos
    console.warn('ChatService.connect() es obsoleto. Usando WebsocketService.');
  }

  /** @deprecated Usar WebsocketService.disconnect() */
  disconnect(): void {
    // El WebsocketService centralizado maneja esto
  }

  subscribeLobby(lobbyId: number): void {
    if (!this.client?.active) return;
    this.client.subscribe(`/topic/lobby/${lobbyId}`, (msg: IMessage) => {
      this.lobbyMessages$.next(JSON.parse(msg.body));
    });
  }

  sendLobbyMessage(lobbyId: number, content: string, type = 'TEXT'): void {
    this.client?.publish({
      destination: `/app/lobby/${lobbyId}/send`,
      body: JSON.stringify({ content, type }),
    });
  }

  sendDM(recipientId: number, content: string): void {
    this.client?.publish({
      destination: `/app/dm/${recipientId}/send`,
      body: JSON.stringify({ content, type: 'TEXT' }),
    });
  }

  private subscribeDM(): void {
    this.client?.subscribe('/user/queue/dm', (msg: IMessage) => {
      this.dmMessages$.next(JSON.parse(msg.body));
    });
  }

  private subscribeNotifications(): void {
    this.client?.subscribe('/user/queue/notify', (msg: IMessage) => {
      this.notifications$.next(JSON.parse(msg.body));
    });
  }

  ngOnDestroy(): void { this.disconnect(); }
}
