import { Injectable, signal, WritableSignal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ProfileModalService {
  public openUserId: WritableSignal<number | null> = signal(null);

  open(userId: number) {
    this.openUserId.set(userId);
  }

  close() {
    this.openUserId.set(null);
  }
}
