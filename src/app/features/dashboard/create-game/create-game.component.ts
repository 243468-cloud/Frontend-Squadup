import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { GameService } from '../../../shared/services/game.service';
import { ToastService } from '../../../shared/services/toast.service';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-create-game',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NavbarComponent, SidebarComponent],
  templateUrl: './create-game.component.html',
  styleUrls: ['./create-game.component.css']
})
export class CreateGameComponent {
  private fb = inject(FormBuilder);
  private gameSvc = inject(GameService);
  private toast = inject(ToastService);
  private router = inject(Router);

  loading = signal(false);
  coverBase64 = signal<string | null>(null);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    genre: ['', [Validators.maxLength(50)]],
    description: ['', [Validators.maxLength(2000)]]
  });

  onImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.coverBase64.set(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }

  onSubmit(): void {
    if (this.form.invalid || this.loading()) return;
    
    this.loading.set(true);
    const gameData = {
      ...this.form.value,
      coverUrl: this.coverBase64() || undefined
    };

    this.gameSvc.createGame(gameData).subscribe({
      next: () => {
        this.toast.success('¡Juego creado con éxito! 🎮');
        this.router.navigate(['/home']);
      },
      error: () => {
        this.loading.set(false);
        this.toast.error('Error al crear el juego');
      }
    });
  }
}
