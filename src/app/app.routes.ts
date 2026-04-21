import { Routes }                from '@angular/router';
import { authGuard }             from './core/guards/auth.guard';
import { LoginComponent }        from './features/auth/login/login.component';
import { RegisterComponent }     from './features/auth/register/register.component';
import { HomeComponent }         from './features/dashboard/home/home.component';
import { LobbiesComponent }      from './features/dashboard/lobbies/lobbies.component';
import { CreateLobbyComponent }  from './features/dashboard/create-lobby/create-lobby.component';
import { EditProfileComponent }  from './features/dashboard/edit-profile/edit-profile.component';
import { SavedPostsComponent }   from './features/dashboard/saved-posts/saved-posts.component';
import { CreateGameComponent }   from './features/dashboard/create-game/create-game.component';
import { LobbyDetailsComponent } from './features/dashboard/lobby-details/lobby-details.component';

export const routes: Routes = [
  // Auth
  { path: '',        redirectTo: 'login', pathMatch: 'full' },
  { path: 'login',   component: LoginComponent },
  { path: 'register',component: RegisterComponent },

  // Protected
  { path: 'home',        component: HomeComponent,       canActivate: [authGuard] },
  { path: 'lobbies',               component: LobbiesComponent,      canActivate: [authGuard] },
  { path: 'lobbies/create',        component: CreateLobbyComponent,  canActivate: [authGuard] },
  { path: 'lobbies/:id',           component: LobbyDetailsComponent, canActivate: [authGuard] },
  { path: 'lobbies/:id/edit',      component: CreateLobbyComponent,  canActivate: [authGuard] },
  { path: 'edit-profile',          component: EditProfileComponent, canActivate: [authGuard] },
   { path: 'saved-posts',           component: SavedPostsComponent,  canActivate: [authGuard] },
  { path: 'games/create',          component: CreateGameComponent,  canActivate: [authGuard] },

  // Fallback
  { path: '**', redirectTo: 'login' },
];
