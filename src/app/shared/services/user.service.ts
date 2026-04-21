import { Injectable } from '@angular/core';
import { HttpClient }  from '@angular/common/http';
import { Observable }  from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ProfileResponse {
  id:       number;
  username: string;
  fullName: string;
  email:    string;
  avatarUrl: string | null;
  bio?:     string;
  friendshipStatus?: 'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'ACCEPTED';
  games:    UserGameDTO[];
  status:   string;
  createdAt: string;
}
export interface UserGameDTO {
  id:       number;
  gameId:   number;
  gameName: string;
  gameCover: string;
  rank?:    string;
  username?: string;
}
export interface UserProfileUpdateRequest { fullName?: string; avatarUrl?: string; bio?: string; }
export interface UserGameRequest          { gameId: number; rank?: string; username?: string; }

@Injectable({ providedIn: 'root' })
export class UserService {
  private api = `${environment.apiUrl}/api/users`;

  constructor(private http: HttpClient) {}

  getMyProfile(): Observable<ProfileResponse> {
    return this.http.get<ProfileResponse>(`${this.api}/me`);
  }

  updateMyProfile(req: UserProfileUpdateRequest): Observable<ProfileResponse> {
    return this.http.patch<ProfileResponse>(`${this.api}/me`, req);
  }

  getPublicProfile(username: string): Observable<ProfileResponse> {
    return this.http.get<ProfileResponse>(`${this.api}/${username}`);
  }

  getPublicProfileById(id: number): Observable<ProfileResponse> {
    return this.http.get<ProfileResponse>(`${this.api}/id/${id}`);
  }

  addGame(req: UserGameRequest): Observable<UserGameDTO> {
    return this.http.post<UserGameDTO>(`${this.api}/me/games`, req);
  }

  removeGame(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/me/games/${id}`);
  }
}
