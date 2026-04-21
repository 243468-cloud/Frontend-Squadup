import { Component, EventEmitter, OnInit, Output, inject } from '@angular/core';
import { CommonModule }                   from '@angular/common';
import { NotificationService, NotificationDTO } from '../../services/notification.service';
import { ToastService }                   from '../../services/toast.service';
import { WebsocketService }               from '../../../core/services/websocket.service';

@Component({
  selector: 'app-notification-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notification-panel.component.html',
  styleUrls: ['./notification-panel.component.css']
})
export class NotificationPanelComponent implements OnInit {
  @Output() close = new EventEmitter<void>();

  notifSvc  = inject(NotificationService);
  toastSvc  = inject(ToastService);
  ws        = inject(WebsocketService);

  notifications: NotificationDTO[] = [];
  loading = true;

  ngOnInit(): void {
    this.notifSvc.getAll().subscribe({
      next:  n => { this.notifications = n; this.loading = false; },
      error: () => { this.loading = false; }
    });

    // Escuchar notificaciones en tiempo real
    this.ws.notifications$.subscribe(n => {
       console.log('DEBUG: Notificacion recibida por WS:', n);
       // Insertar al principio
       this.notifications = [n, ...this.notifications];
       // Incrementar contador en el servicio y mostrar toast
       this.notifSvc.incrementUnread();
       this.toastSvc.info(this.messageFor(n));
    });
  }

  markAllRead(): void {
    this.notifSvc.markAllRead().subscribe({
      next: () => {
        this.notifications = this.notifications.map(n => ({ ...n, read: true }));
        this.toastSvc.success('Todas las notificaciones marcadas como leídas');
      }
    });
  }

  messageFor(n: NotificationDTO): string {
    return this.notifSvc.messageForType(n);
  }

  iconFor(type: string): string {
    const map: Record<string, string> = {
      JOIN_REQUEST: "<i class='bx bxs-bell-plus'></i>", 
      REQUEST_ACCEPTED: "<i class='bx bxs-check-circle'></i>", 
      REQUEST_REJECTED: "<i class='bx bxs-x-circle'></i>",
      USER_JOINED: "<i class='bx bxs-user-plus'></i>", 
      USER_LEFT: "<i class='bx bxs-user-minus'></i>", 
      NEW_MESSAGE: "<i class='bx bxs-message-rounded-dots'></i>",
      MENTION: "<i class='bx bxs-megaphone'></i>", 
      POST_APPROVED: "<i class='bx bxs-file-blank'></i>", 
      LOBBY_DELETED: "<i class='bx bxs-trash'></i>", 
      SYSTEM: "<i class='bx bxs-info-circle'></i>",
      FRIEND_REQUEST: "<i class='bx bxs-user-plus'></i>"
    };
    return map[type] ?? "<i class='bx bxs-bell'></i>";
  }

  timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1)   return 'Ahora';
    if (mins < 60)  return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)   return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  }
}
