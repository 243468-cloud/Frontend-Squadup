import { Injectable, signal, WritableSignal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface FriendDTO {
  friendshipId: number;
  id: number;
  username: string;
  avatarUrl: string;
  status: string;
  isRequester: boolean;
  isOnline: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class FriendService {
  private api = `${environment.apiUrl}/api/friends`;

  public friends: WritableSignal<FriendDTO[]> = signal([]);
  public pendingRequests: WritableSignal<FriendDTO[]> = signal([]);
  public sentRequests: WritableSignal<FriendDTO[]> = signal([]);

  constructor(private http: HttpClient) {}

  loadFriends(): void {
    this.http.get<FriendDTO[]>(this.api).subscribe(res => {
      this.friends.set(res);
    });
  }

  loadPending(): void {
    this.http.get<FriendDTO[]>(`${this.api}/pending`).subscribe(res => {
      this.pendingRequests.set(res);
    });
  }

  loadSentRequests(): void {
    this.http.get<FriendDTO[]>(`${this.api}/pending-sent`).subscribe(res => {
      this.sentRequests.set(res);
    });
  }

  sendRequest(userId: number): Observable<any> {
    return this.http.post(`${this.api}/request/${userId}`, {}).pipe(
      tap(() => this.loadSentRequests())
    );
  }

  respondToRequest(requesterId: number, accept: boolean): Observable<any> {
    return this.http.post(`${this.api}/respond/${requesterId}?accept=${accept}`, {}).pipe(
      tap(() => {
        this.loadFriends();
        this.loadPending();
      })
    );
  }

  removeFriend(friendId: number): Observable<any> {
    return this.http.delete(`${this.api}/${friendId}`).pipe(
      tap(() => this.loadFriends())
    );
  }
}
