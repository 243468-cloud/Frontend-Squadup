import { Injectable, signal } from '@angular/core';
import { HttpClient }          from '@angular/common/http';
import { Observable, tap }     from 'rxjs';
import { environment }         from '../../../environments/environment';

export type NotificationType =
  | 'JOIN_REQUEST' | 'REQUEST_ACCEPTED' | 'REQUEST_REJECTED'
  | 'USER_LEFT' | 'USER_JOINED' | 'NEW_MESSAGE' | 'IMAGE_SENT'
  | 'MENTION' | 'POST_APPROVED' | 'LOBBY_DELETED' | 'SYSTEM' | 'FRIEND_REQUEST';

export interface NotificationDTO {
  id:            number;
  type:          NotificationType;
  actorUsername: string;
  actorAvatar:   string | null;
  payload:       Record<string, any>;
  read:          boolean;
  createdAt:     string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private api = `${environment.apiUrl}/api/notifications`;

  readonly unreadCount = signal<number>(0);

  constructor(private http: HttpClient) {}

  getAll(): Observable<NotificationDTO[]> {
    return this.http.get<NotificationDTO[]>(this.api);
  }

  getUnreadCount(): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`${this.api}/unread-count`).pipe(
      tap(r => this.unreadCount.set(r.count))
    );
  }

  markAllRead(): Observable<void> {
    return this.http.patch<void>(`${this.api}/read-all`, {}).pipe(
      tap(() => this.unreadCount.set(0))
    );
  }

  incrementUnread(): void {
    this.unreadCount.update(n => n + 1);
  }

  messageForType(n: NotificationDTO): string {
    switch (n.type) {
      case 'JOIN_REQUEST':       return `${n.actorUsername} quiere unirse a ${n.payload['lobbyName'] || 'tu lobby'}`;
      case 'REQUEST_ACCEPTED':   return `Tu solicitud a ${n.payload['lobbyName'] || 'un lobby'} fue aceptada`;
      case 'REQUEST_REJECTED':   return `Tu solicitud a ${n.payload['lobbyName'] || 'un lobby'} fue rechazada`;
      case 'USER_JOINED':        return `${n.actorUsername} se unió a ${n.payload['lobbyName'] || 'tu lobby'}`;
      case 'USER_LEFT':          return `${n.actorUsername} salió de ${n.payload['lobbyName'] || 'tu lobby'}`;
      case 'NEW_MESSAGE':        return `Nuevo mensaje en ${n.payload['lobbyName'] || 'un lobby'}`;
      case 'LOBBY_DELETED':      return `El lobby "${n.payload['lobbyName'] || ''}" fue eliminado`;
      case 'MENTION':            return `${n.actorUsername} te mencionó`;
      case 'POST_APPROVED':      return 'Tu publicación fue aprobada';
      case 'FRIEND_REQUEST':     return `${n.actorUsername} te envió una solicitud de amistad`;
      default:                   return 'Nueva notificación del sistema';
    }
  }
}
