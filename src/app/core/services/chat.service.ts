import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatMessage } from './websocket.service';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private api = `${environment.apiUrl}/api/messages`;

  constructor(private http: HttpClient) {}

  getLobbyHistory(lobbyId: number): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.api}/lobby/${lobbyId}`);
  }

  getDmHistory(friendId: number): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.api}/dm/${friendId}`);
  }
}
