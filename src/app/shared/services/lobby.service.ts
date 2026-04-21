import { Injectable } from '@angular/core';
import { HttpClient }  from '@angular/common/http';
import { Observable }  from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LobbyResponse {
  id:          number;
  name:        string;
  description: string;
  imageUrl:    string | null;
  lobbyType:   LobbyType;
  privacy:     LobbyPrivacy;
  maxMembers:  number;
  memberCount: number;
  tags:        string[];
  gameName:    string | null;
  ownerUsername: string;
  createdAt:   string;
  isOwner?:    boolean;
}

export interface LobbyRequest {
  name:        string;
  description?: string;
  lobbyType?:  LobbyType;
  privacy?:    LobbyPrivacy;
  maxMembers?: number;
  tags?:       string[];
  gameId?:     number;
  imageUrl?:   string | null;
}

export type LobbyType    = 'COMPETITIVE' | 'CASUAL' | 'RANKED';
export type LobbyPrivacy = 'PUBLIC' | 'PRIVATE';

@Injectable({ providedIn: 'root' })
export class LobbyService {
  private api = `${environment.apiUrl}/api/lobbies`;

  constructor(private http: HttpClient) {}

  getMyLobbies(): Observable<LobbyResponse[]> {
    return this.http.get<LobbyResponse[]>(`${this.api}/my`);
  }

  getById(id: number): Observable<LobbyResponse> {
    return this.http.get<LobbyResponse>(`${this.api}/${id}`);
  }

  getMembers(id: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/${id}/members`);
  }

  getJoinedLobbies(): Observable<LobbyResponse[]> {
    return this.http.get<LobbyResponse[]>(`${this.api}/joined`);
  }

  create(req: LobbyRequest): Observable<LobbyResponse> {
    return this.http.post<LobbyResponse>(this.api, req);
  }

  update(id: number, req: LobbyRequest): Observable<LobbyResponse> {
    return this.http.put<LobbyResponse>(`${this.api}/${id}`, req);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }

  join(id: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/${id}/join`, {});
  }

  leave(id: number): Observable<void> {
    return this.http.post<void>(`${this.api}/${id}/leave`, {});
  }

  reviewRequest(requestId: number, accept: boolean): Observable<void> {
    return this.http.patch<void>(`${this.api}/requests/${requestId}`, {}, {
      params: { accept: String(accept) }
    });
  }

  getPublicLobbies(): Observable<LobbyResponse[]> {
    return this.http.get<LobbyResponse[]>(`${this.api}/public`);
  }

  getJoinRequests(lobbyId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/${lobbyId}/requests`);
  }

  getStatsSummary(): Observable<{ activeLobbies: number; onlinePlayers: number }> {
    return this.http.get<{ activeLobbies: number; onlinePlayers: number }>(`${environment.apiUrl}/api/stats/summary`);
  }
}
