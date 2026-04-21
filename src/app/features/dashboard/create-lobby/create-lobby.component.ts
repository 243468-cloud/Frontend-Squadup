import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router }   from '@angular/router';
import { CommonModule }             from '@angular/common';
import { NavbarComponent }          from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent }         from '../../../shared/components/sidebar/sidebar.component';
import { LobbyService, LobbyRequest, LobbyType, LobbyPrivacy } from '../../../shared/services/lobby.service';
import { GameService, GameResponse } from '../../../shared/services/game.service';
import { ToastService }             from '../../../shared/services/toast.service';

@Component({
  selector: 'app-create-lobby',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, NavbarComponent, SidebarComponent],
  templateUrl: './create-lobby.component.html',
  styleUrls: ['./create-lobby.component.css']
})
export class CreateLobbyComponent implements OnInit {
  fb        = inject(FormBuilder);
  lobbySvc  = inject(LobbyService);
  gameSvc   = inject(GameService);
  toast     = inject(ToastService);
  route     = inject(ActivatedRoute);
  router    = inject(Router);

  games     = signal<GameResponse[]>([]);
  loading   = signal(false);
  isEdit    = signal(false);
  lobbyId   = signal<number | null>(null);
  tagInput  = signal('');
  tags      = signal<string[]>([]);
  lobbyImage = signal<string | null>(null);

  lobbyTypes:    { value: LobbyType;    label: string }[] = [
    { value: 'CASUAL',       label: '😎 Casual'       },
    { value: 'COMPETITIVE',  label: '🏆 Competitivo'  },
    { value: 'RANKED',       label: '⭐ Ranked'        },
  ];
  privacyOpts: { value: LobbyPrivacy; label: string }[] = [
    { value: 'PUBLIC',  label: '🌐 Público'  },
    { value: 'PRIVATE', label: '🔒 Privado'  },
  ];

  form = this.fb.group({
    name:        ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(500)],
    lobbyType:   ['CASUAL'],
    privacy:     ['PUBLIC'],
    maxMembers:  [10, [Validators.min(2), Validators.max(500)]],
    gameId:      [null as number | null],
  });

  ngOnInit(): void {
    this.gameSvc.getAll().subscribe(g => this.games.set(g));

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.lobbyId.set(+id);
      this.loadLobbyData(+id);
    }
  }

  loadLobbyData(id: number): void {
    this.loading.set(true);
    this.lobbySvc.getById(id).subscribe({
      next: (lobby) => {
        this.loading.set(false);
        this.form.patchValue({
          name: lobby.name,
          description: lobby.description,
          lobbyType: lobby.lobbyType,
          privacy: lobby.privacy,
          maxMembers: lobby.maxMembers,
          // Note: gameId mapping depends on backend and if you want to allow changing game
        });
        if (lobby.tags) this.tags.set(lobby.tags);
        if (lobby.imageUrl) this.lobbyImage.set(lobby.imageUrl);
      },
      error: () => this.loading.set(false)
    });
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
        this.lobbyImage.set(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }

  addTag(): void {
    const t = this.tagInput().trim().toLowerCase();
    if (t && !this.tags().includes(t)) {
      this.tags.update(ts => [...ts, t]);
    }
    this.tagInput.set('');
  }

  removeTag(t: string): void { this.tags.update(ts => ts.filter(x => x !== t)); }

  onTagKeydown(e: KeyboardEvent): void {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); this.addTag(); }
  }

  onSubmit(): void {
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);

    const req: any = {
      ...this.form.value as any,
      tags: this.tags(),
      imageUrl: this.lobbyImage() || (this.form.value as any).imageUrl || null
    };

    const action = this.isEdit() && this.lobbyId()
      ? this.lobbySvc.update(this.lobbyId()!, req)
      : this.lobbySvc.create(req);

    action.subscribe({
      next: () => {
        this.toast.success(this.isEdit() ? 'Lobby actualizado ✅' : 'Lobby creado ✅');
        this.router.navigate(['/lobbies']);
      },
      error: e => {
        this.loading.set(false);
        this.toast.error(e.error?.message ?? 'Error al guardar lobby');
      }
    });
  }

  cancel(): void { this.router.navigate(['/lobbies']); }
}
