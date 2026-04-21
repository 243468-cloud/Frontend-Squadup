import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule }    from '@angular/common';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent }from '../../../shared/components/sidebar/sidebar.component';
import { UserService, ProfileResponse, UserGameRequest } from '../../../shared/services/user.service';
import { GameService, GameResponse }  from '../../../shared/services/game.service';
import { AuthService }     from '../../../core/services/auth.service';
import { ToastService }    from '../../../shared/services/toast.service';

@Component({
  selector: 'app-edit-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NavbarComponent, SidebarComponent],
  templateUrl: './edit-profile.component.html',
  styleUrls: ['./edit-profile.component.css']
})
export class EditProfileComponent implements OnInit {
  fb       = inject(FormBuilder);
  userSvc  = inject(UserService);
  gameSvc  = inject(GameService);
  auth     = inject(AuthService);
  toast    = inject(ToastService);

  profile  = signal<ProfileResponse | null>(null);
  games    = signal<GameResponse[]>([]);
  loading  = signal(true);
  saving   = signal(false);

  form = this.fb.group({
    fullName:  ['', [Validators.required, Validators.maxLength(120)]],
    username:  ['', [Validators.required, Validators.minLength(3)]],
    email:     ['', [Validators.required, Validators.email]],
    avatarUrl: [''],
  });

  avatarBase64 = signal<string | null>(null);

  gameForm = this.fb.group({
    gameId: [null as number | null, Validators.required],
    rank:     [''],
    username: [''],
  });

  ngOnInit(): void {
    this.userSvc.getMyProfile().subscribe({
      next: p => {
        this.profile.set(p);
        this.form.patchValue({ 
          fullName: p.fullName, 
          username: p.username, 
          email: p.email,
          avatarUrl: p.avatarUrl ?? '' 
        });
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
    this.gameSvc.getAll().subscribe(g => this.games.set(g));
  }

  onImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        this.toast.error('La imagen es muy pesada (máx 1MB)');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.avatarBase64.set(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }

  saveProfile(): void {
    if (this.form.invalid || this.saving()) {
      if (this.form.invalid) this.toast.error('Revisa los campos del formulario');
      return;
    }
    this.saving.set(true);
    const req: any = {};
    const v = this.form.value;
    
    req.fullName = v.fullName;
    req.username = v.username;
    req.email = v.email;
    // Use base64 if selected, otherwise keep old avatarUrl
    req.avatarUrl = this.avatarBase64() || v.avatarUrl;

    this.userSvc.updateMyProfile(req).subscribe({
      next: p => {
        this.profile.set(p);
        if (p.avatarUrl) this.auth.updateUserAvatar(p.avatarUrl);
        this.saving.set(false);
        this.avatarBase64.set(null); // Clear selection
        this.toast.success('Perfil actualizado ⚡');
      },
      error: e => {
        this.saving.set(false);
        this.toast.error(e.error?.message ?? 'Error al guardar');
      }
    });
  }

  addGame(): void {
    if (this.gameForm.invalid) return;
    const req = this.gameForm.value as UserGameRequest;
    this.userSvc.addGame(req).subscribe({
      next: g => {
        this.profile.update(p => p ? { ...p, games: [...p.games, g] } : p);
        this.gameForm.reset({ gameId: null, rank: '', username: '' });
        this.toast.success('Juego agregado ✅');
      },
      error: e => this.toast.error(e.error?.message ?? 'Error al agregar juego')
    });
  }

  removeGame(id: number): void {
    this.userSvc.removeGame(id).subscribe({
      next: () => {
        this.profile.update(p => p ? { ...p, games: p.games.filter(g => g.id !== id) } : p);
        this.toast.success('Juego eliminado');
      },
      error: () => this.toast.error('Error al eliminar juego')
    });
  }

  initial(): string {
    return this.profile()?.username?.charAt(0)?.toUpperCase() ?? 'U';
  }
}
