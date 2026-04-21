import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterLink }   from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService }  from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/services/toast.service';
import { Router }       from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  fb        = inject(FormBuilder);
  auth      = inject(AuthService);
  toast     = inject(ToastService);
  router    = inject(Router);

  loading   = signal(false);
  showPass  = signal(false);

  form = this.fb.group({
    email:    ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  get email()    { return this.form.get('email')!; }
  get password() { return this.form.get('password')!; }

  onSubmit(): void {
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    this.auth.login(this.form.value as any).subscribe({
      next: () => { this.router.navigate(['/home']); },
      error: (e) => {
        this.loading.set(false);
        this.toast.error(e.error?.message ?? 'Credenciales incorrectas');
      }
    });
  }
}
