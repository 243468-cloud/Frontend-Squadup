import { Injectable, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { WebsocketService } from './websocket.service';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PresenceStatsService {
  private http = inject(HttpClient);
  private ws = inject(WebsocketService);
  private api = `${environment.apiUrl}/api/presence/count`;

  public totalOnline = signal(0);

  constructor() {
    this.refresh();
    
    // Listen to real-time updates
    this.ws.globalPresenceUpdates$.subscribe(update => {
       this.totalOnline.set(update.totalOnline);
    });
  }

  public refresh() {
    this.http.get<{totalOnline: number}>(this.api).subscribe({
      next: (res) => this.totalOnline.set(res.totalOnline),
      error: () => console.log('Presence stats fetch failed (not fatal)')
    });
  }
}
