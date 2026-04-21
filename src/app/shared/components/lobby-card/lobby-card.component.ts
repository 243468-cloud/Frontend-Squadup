import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule }   from '@angular/common';
import { RouterLink }     from '@angular/router';
import { LobbyResponse }  from '../../services/lobby.service';

@Component({
  selector: 'app-lobby-card',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './lobby-card.component.html',
  styleUrls: ['./lobby-card.component.css']
})
export class LobbyCardComponent {
  @Input() lobby!: LobbyResponse;
  @Input() isOwner = false;
  @Input() isMember = false;
  @Output() join   = new EventEmitter<number>();
  @Output() leave  = new EventEmitter<number>();
  @Output() edit   = new EventEmitter<number>();
  @Output() delete = new EventEmitter<number>();

  typeLabel(t: string): string {
    return { COMPETITIVE: '🏆 Competitivo', CASUAL: '😎 Casual', RANKED: '⭐ Ranked' }[t] ?? t;
  }
  typeClass(t: string): string {
    return { COMPETITIVE: 'badge-red', CASUAL: 'badge-cyan', RANKED: 'badge-purple' }[t] ?? 'badge-pink';
  }
  privacyIcon(p: string): string {
    return p === 'PRIVATE' ? '🔒' : '🌐';
  }
  fillPercent(): number {
    return Math.round((this.lobby.memberCount / this.lobby.maxMembers) * 100);
  }
}
