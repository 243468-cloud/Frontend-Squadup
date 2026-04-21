import { Injectable } from '@angular/core';
import { HttpClient }  from '@angular/common/http';
import { Observable }  from 'rxjs';
import { environment } from '../../../environments/environment';

export interface GameResponse {
  id:          number;
  name:        string;
  genre:       string;
  coverUrl:    string | null;
  description: string | null;
}

@Injectable({ providedIn: 'root' })
export class GameService {
  private api = `${environment.apiUrl}/api/games`;
  constructor(private http: HttpClient) {}

  getAll(): Observable<GameResponse[]> {
    return this.http.get<GameResponse[]>(this.api);
  }

  getById(id: number): Observable<GameResponse> {
    return this.http.get<GameResponse>(`${this.api}/${id}`);
  }

  createGame(game: Partial<GameResponse>): Observable<GameResponse> {
    return this.http.post<GameResponse>(this.api, game);
  }
}
