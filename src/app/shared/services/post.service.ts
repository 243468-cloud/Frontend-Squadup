import { Injectable } from '@angular/core';
import { HttpClient }  from '@angular/common/http';
import { Observable }  from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PostResponse {
  id:        number;
  content:   string;
  authorUsername: string;
  authorAvatarUrl: string | null;
  savedByCurrentUser: boolean;
  media: Array<{ url: string, mediaType: string }>;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class PostService {
  private api = `${environment.apiUrl}/api/posts`;
  constructor(private http: HttpClient) {}

  getSaved(): Observable<PostResponse[]> {
    return this.http.get<PostResponse[]>(`${this.api}/saved`);
  }

  getLobbyFeed(lobbyId: number): Observable<PostResponse[]> {
    return this.http.get<PostResponse[]>(`${this.api}/lobby/${lobbyId}`);
  }

  getMine(): Observable<PostResponse[]> {
    return this.http.get<PostResponse[]>(`${this.api}/mine`);
  }

  toggleSave(id: number): Observable<{ saved: boolean }> {
    return this.http.post<{ saved: boolean }>(`${this.api}/${id}/save`, {});
  }

  createPost(content: string, lobbyId: number, imageUrl?: string): Observable<PostResponse> {
    return this.http.post<PostResponse>(`${this.api}`, { content, lobbyId, imageUrl });
  }

  deletePost(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}
