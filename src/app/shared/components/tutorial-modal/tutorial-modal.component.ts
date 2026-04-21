import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-tutorial-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-overlay fade-in" (click)="close.emit()">
      <div class="modal-content glass-panel" (click)="$event.stopPropagation()">
        <button class="close-btn" (click)="close.emit()"><i class='bx bx-x'></i></button>
        
        <h2 class="neon-text-pink"><i class='bx bxs-graduation'></i> Guía de SquadUp</h2>
        
        <div class="tutorial-steps">
          <div class="step">
            <h3>1. Crea tu Espacio</h3>
            <p>Haz clic en <strong>Crear Lobby</strong>. Elige un nombre épico, selecciona el juego y decide si será Público (todos entran) o Privado (tú apruebas quién entra).</p>
          </div>

          <div class="step">
            <h3>2. Gestiona tu Equipo</h3>
            <p>En lobbies privados, aparecerá una pestaña de <strong>Solicitudes</strong>. Revisa quién quiere unirse y acéptalos con el botón ✔ para que puedan chatear.</p>
          </div>

          <div class="step">
            <h3>3. interactúa y Juega</h3>
            <p>Usa el <strong>Muro</strong> para publicar novedades o capturas, y el <strong>Chat en Vivo</strong> para coordinar las partidas en tiempo real.</p>
          </div>

          <div class="step">
            <h3>4. Explora la Comunidad</h3>
            <p>La pestaña <strong>Explorar</strong> te muestra todos los lobbies activos del sistema. Busca por nombre o por tus etiquetas favoritas.</p>
          </div>
        </div>

        <button class="btn btn-primary w-full mt-20" (click)="close.emit()">¡Entendido!</button>
      </div>
    </div>
  `,
  styles: [`
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.8);
      backdrop-filter: blur(5px);
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .modal-content {
      width: 100%;
      max-width: 500px;
      padding: 30px;
      position: relative;
      border: 1px solid rgba(255,0,255,0.2);
    }
    .close-btn {
      position: absolute;
      top: 15px;
      right: 15px;
      background: none;
      border: none;
      color: var(--text-muted);
      font-size: 1.5rem;
      cursor: pointer;
    }
    h2 {
      margin-bottom: 25px;
      font-family: var(--font-title);
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .step {
      margin-bottom: 20px;
      padding-left: 15px;
      border-left: 2px solid var(--accent-pink);
    }
    .step h3 {
      font-size: 1.1rem;
      color: #fff;
      margin-bottom: 5px;
    }
    .step p {
      font-size: 0.9rem;
      color: var(--text-muted);
      line-height: 1.5;
    }
    .mt-20 { margin-top: 20px; }
    .w-full { width: 100%; }
  `]
})
export class TutorialModalComponent {
  @Output() close = new EventEmitter<void>();
}
