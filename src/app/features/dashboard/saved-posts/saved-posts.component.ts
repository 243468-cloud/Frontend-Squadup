import { Component, OnInit, signal } from '@angular/core';
import { CommonModule }    from '@angular/common';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent }from '../../../shared/components/sidebar/sidebar.component';
import { PostService, PostResponse } from '../../../shared/services/post.service';
import { ToastService }    from '../../../shared/services/toast.service';

@Component({
  selector: 'app-saved-posts',
  standalone: true,
  imports: [CommonModule, NavbarComponent, SidebarComponent],
  templateUrl: './saved-posts.component.html',
  styleUrls: ['./saved-posts.component.css']
})
export class SavedPostsComponent implements OnInit {
  posts   = signal<PostResponse[]>([]);
  loading = signal(true);

  constructor(
    private postSvc: PostService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.postSvc.getSaved().subscribe({
      next: (p: PostResponse[]) => { this.posts.set(p); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  unsave(id: number): void {
    this.postSvc.toggleSave(id).subscribe({
      next: () => {
        this.posts.update((p: PostResponse[]) => p.filter((x: PostResponse) => x.id !== id));
        this.toast.success('Post eliminado de guardados');
      },
      error: () => this.toast.error('Error al quitar guardado')
    });
  }

  timeAgo(d: string): string {
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'Ahora';
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
  }
}
