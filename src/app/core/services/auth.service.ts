import { Injectable, signal, computed } from '@angular/core';
import { HttpClient }   from '@angular/common/http';
import { WebsocketService } from './websocket.service';
import { Observable, tap } from 'rxjs';
import { Router }        from '@angular/router';
import { environment }   from '../../../environments/environment';

export interface AuthUser {
  userId:   number;
  username: string;
  email:    string;
  avatarUrl: string | null;
  token:    string;
}

export interface LoginRequest    { email: string; password: string; }
export interface RegisterRequest { fullName: string; username: string; email: string; password: string; confirmPassword: string; }

const TOKEN_KEY = 'squadup_token';
const USER_KEY  = 'squadup_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _user = signal<AuthUser | null>(this.loadUser());
  readonly currentUser  = this._user.asReadonly();
  readonly isLoggedIn   = computed(() => this._user() !== null);

  private api = `${environment.apiUrl}/api/auth`;

  constructor(
    private http: HttpClient, 
    private router: Router,
    private ws: WebsocketService
  ) {
    // If user is already loaded from local storage
    const tk = this.getToken();
    if (tk && this._user()) {
        this.ws.connect(tk);
    }
  }

  login(req: LoginRequest): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.api}/login`, req).pipe(
      tap(user => this.saveSession(user))
    );
  }

  register(req: RegisterRequest): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.api}/register`, req).pipe(
      tap(user => this.saveSession(user))
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this._user.set(null);
    this.ws.disconnect();
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  updateUserAvatar(avatarUrl: string): void {
    const u = this._user();
    if (u) {
      const updated = { ...u, avatarUrl };
      this._user.set(updated);
      localStorage.setItem(USER_KEY, JSON.stringify(updated));
    }
  }

  private saveSession(user: AuthUser): void {
    localStorage.setItem(TOKEN_KEY, user.token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this._user.set(user);
    this.ws.connect(user.token);
  }

  private loadUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
}
