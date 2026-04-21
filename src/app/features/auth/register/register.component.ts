import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { RouterLink }   from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService }  from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/services/toast.service';
import { Router }       from '@angular/router';

function passwordMatch(c: AbstractControl): ValidationErrors | null {
  const p = c.get('password')?.value;
  const cp = c.get('confirmPassword')?.value;
  return p && cp && p !== cp ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  fb      = inject(FormBuilder);
  auth    = inject(AuthService);
  toast   = inject(ToastService);
  router  = inject(Router);

  loading  = signal(false);
  showPass = signal(false);

  form = this.fb.group({
    fullName:        ['', [Validators.required, Validators.maxLength(120)]],
    username:        ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50), Validators.pattern(/^(?!^\d+$).+$/)]],
    email:           ['', [Validators.required, Validators.email]],
    password:        ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required]
  }, { validators: passwordMatch });

  get fullName()        { return this.form.get('fullName')!; }
  get username()        { return this.form.get('username')!; }
  get email()           { return this.form.get('email')!; }
  get password()        { return this.form.get('password')!; }
  get confirmPassword() { return this.form.get('confirmPassword')!; }
  get mismatch()        { return this.form.hasError('mismatch') && this.confirmPassword.touched; }

  onSubmit(): void {
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    this.auth.register(this.form.value as any).subscribe({
      next: () => { this.router.navigate(['/home']); },
      error: (e) => {
        this.loading.set(false);
        const msg = e.error?.message ?? e.error?.errors
          ? Object.values(e.error.errors).join(', ')
          : 'Error al registrar';
        this.toast.error(msg as string);
      }
    });
  }
}
