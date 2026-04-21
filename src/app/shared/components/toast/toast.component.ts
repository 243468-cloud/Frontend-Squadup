import { Component, inject } from '@angular/core';
import { CommonModule }       from '@angular/common';
import { ToastService }       from '../../services/toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container">
      @for (t of toastSvc.toasts(); track t.id) {
        <div class="toast toast-{{ t.type }} fade-in" (click)="toastSvc.dismiss(t.id)">
          <div class="toast-icon" [innerHTML]="iconFor(t.type)"></div>
          <span class="toast-msg">{{ t.message }}</span>
          <button class="toast-close"><i class='bx bx-x'></i></button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-container {
      position: fixed;
      bottom: 28px; right: 28px;
      display: flex; flex-direction: column; gap: 10px;
      z-index: 9999;
      pointer-events: none;
    }
    .toast {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 18px;
      border-radius: var(--radius-md);
      min-width: 280px;
      max-width: 380px;
      font-size: 0.9rem;
      font-weight: 500;
      cursor: pointer;
      pointer-events: all;
      backdrop-filter: blur(10px);
      border: 1px solid;
    }
    .toast-success { background: rgba(34,197,94,0.15);   border-color: rgba(34,197,94,0.4);   color: #4ade80; }
    .toast-error   { background: rgba(239,68,68,0.15);   border-color: rgba(239,68,68,0.4);   color: #f87171; }
    .toast-info    { background: rgba(59,130,246,0.15);  border-color: rgba(59,130,246,0.4);  color: #60a5fa; }
    .toast-warning { background: rgba(234,179,8,0.15);   border-color: rgba(234,179,8,0.4);   color: #fbbf24; }
    .toast-icon { font-size: 1.2rem; display: flex; align-items: center; justify-content: center; }
    .toast-msg  { flex: 1; }
    .toast-close { background: none; border: none; cursor: pointer; color: inherit; opacity: 0.6; font-size: 1rem; display: flex; align-items: center; justify-content: center; }
    .toast-close:hover { opacity: 1; }
  `]
})
export class ToastComponent {
  toastSvc = inject(ToastService);
  iconFor(type: string): string {
    return { 
      success: "<i class='bx bx-check-circle'></i>", 
      error: "<i class='bx bx-x-circle'></i>", 
      info: "<i class='bx bx-info-circle'></i>", 
      warning: "<i class='bx bx-error'></i>" 
    }[type] ?? "<i class='bx bx-info-circle'></i>";
  }
}

