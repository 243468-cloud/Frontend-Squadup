import { Injectable, signal, WritableSignal } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { BehaviorSubject, Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificationDTO } from '../../shared/services/notification.service';

export interface LobbyEvent {
  type: 'POST_CREATED' | 'POST_DELETED' | 'MEMBER_JOINED' | 'MEMBER_LEFT' | 'LOBBY_CREATED' | 'LOBBY_UPDATED' | 'LOBBY_DELETED';
  payload: any;
}

export interface ChatMessage {
  id: number;
  senderId: number;
  username: string;
  avatarUrl: string;
  content: string;
  type: string;
  sentAt: string;
}

export interface PresenceMessage {
  userId: number;
  isOnline: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class WebsocketService {
  private client: Client;
  private readonly baseUrl = environment.apiUrl;

  // Real-time subjects
  public lobbyMessages$ = new Subject<{ lobbyId: number, msg: ChatMessage }>();
  public directMessages$ = new Subject<ChatMessage>();
  public presenceUpdates$ = new Subject<PresenceMessage>();
  public globalPresenceUpdates$ = new Subject<{ totalOnline: number }>();
  public notifications$ = new Subject<NotificationDTO>();
  public lobbyEvents$ = new Subject<{ lobbyId: number, event: LobbyEvent }>();
  public globalLobbyEvents$ = new Subject<LobbyEvent>();

  public isConnected: WritableSignal<boolean> = signal(false);
  /** Emite `true` cada vez que el cliente STOMP se conecta o reconecta. */
  public connected$ = new BehaviorSubject<boolean>(false);

  constructor() {
    this.client = new Client({
      webSocketFactory: () => new SockJS(`${this.baseUrl}/ws`),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    this.client.onConnect = () => {
      this.isConnected.set(true);
      this.connected$.next(true);
      this.subscribeToPresence();
      this.subscribeToGlobalPresence();
      this.subscribeToPersonalDMs();
      this.subscribeToNotifications();
      this.subscribeToGlobalLobbies();
    };

    this.client.onStompError = (frame) => {
      console.error('Broker reported error: ' + frame.headers['message']);
      console.error('Additional details: ' + frame.body);
    };

    this.client.onWebSocketClose = () => {
      this.isConnected.set(false);
      this.connected$.next(false);
    };

    this.client.onDisconnect = () => {
      this.isConnected.set(false);
      this.connected$.next(false);
    };
  }

  public connect(token: string) {
    if (this.client.active) return; // ya activo (conectado o reconectando)
    console.log('[Websocket] Connecting...');
    this.client.connectHeaders = {
      Authorization: `Bearer ${token}`
    };
    this.client.activate();
  }

  public disconnect() {
    if (this.client.active) {
      this.client.deactivate();
    }
  }

  private subscribeToPresence() {
    this.client.subscribe('/topic/presence', (message: IMessage) => {
      const payload: PresenceMessage = JSON.parse(message.body);
      this.presenceUpdates$.next(payload);
    });
  }

  private subscribeToGlobalPresence() {
    this.client.subscribe('/topic/presence/global-count', (message: IMessage) => {
      const payload: { totalOnline: number } = JSON.parse(message.body);
      this.globalPresenceUpdates$.next(payload);
    });
  }

  private subscribeToPersonalDMs() {
    this.client.subscribe('/user/queue/dm', (message: IMessage) => {
      const payload: ChatMessage = JSON.parse(message.body);
      this.directMessages$.next(payload);
    });
  }

  private subscribeToNotifications() {
    this.client.subscribe('/user/queue/notify', (message: IMessage) => {
      const payload: NotificationDTO = JSON.parse(message.body);
      this.notifications$.next(payload);
    });
  }

  private subscribeToGlobalLobbies() {
    this.client.subscribe('/topic/lobbies.global', (message: IMessage) => {
      const payload: LobbyEvent = JSON.parse(message.body);
      this.globalLobbyEvents$.next(payload);
    });
  }

  /** Suscribe al canal del lobby. Devuelve un StompSubscription para hacer `unsubscribe()` al salir. */
  public subscribeToLobby(lobbyId: number): StompSubscription | null {
    if (!this.client.connected) return null;
    return this.client.subscribe(`/topic/lobby/${lobbyId}`, (message: IMessage) => {
      const payload: ChatMessage = JSON.parse(message.body);
      this.lobbyMessages$.next({ lobbyId, msg: payload });
    });
  }

  public subscribeToLobbyEvents(lobbyId: number): StompSubscription | null {
    if (!this.client.connected) return null;
    return this.client.subscribe(`/topic/lobby.${lobbyId}.events`, (message: IMessage) => {
      const payload: LobbyEvent = JSON.parse(message.body);
      this.lobbyEvents$.next({ lobbyId, event: payload });
    });
  }

  public sendLobbyMessage(lobbyId: number, content: string, type: string = 'TEXT') {
    if (this.client.connected) {
      this.client.publish({
        destination: `/app/lobby/${lobbyId}/send`,
        body: JSON.stringify({ content, type })
      });
    }
  }

  /** Alias para compatibilidad con ChatService */
  public sendDM(recipientId: number, content: string) {
    this.sendDirectMessage(recipientId, content);
  }

  public sendDirectMessage(recipientId: number, content: string) {
    if (this.client.connected) {
      this.client.publish({
        destination: `/app/dm/${recipientId}/send`,
        body: JSON.stringify({ content, type: 'TEXT' })
      });
    }
  }
}
