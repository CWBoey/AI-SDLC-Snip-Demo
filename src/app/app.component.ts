import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { LinksService, Link } from './links.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit {
  private svc = inject(LinksService);

  urlInput = '';
  submitting = signal(false);
  lastCreated = signal<Link | null>(null);
  formError = signal('');
  links = signal<Link[]>([]);
  loadError = signal('');

  ngOnInit(): void {
    this.fetchLinks();
  }

  fetchLinks(): void {
    this.svc.list().subscribe({
      next: (data) => this.links.set(data),
      error: () => this.loadError.set('Could not load links. Is the backend running?'),
    });
  }

  shorten(): void {
    this.formError.set('');
    this.lastCreated.set(null);

    const url = this.urlInput.trim();
    if (!url) {
      this.formError.set('Please enter a URL.');
      return;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error();
    } catch {
      this.formError.set('URL must start with http:// or https://');
      return;
    }

    this.submitting.set(true);
    this.svc.create(url).subscribe({
      next: (link) => {
        this.lastCreated.set(link);
        this.urlInput = '';
        this.submitting.set(false);
        this.fetchLinks();
      },
      error: (err) => {
        this.formError.set(err.error?.error ?? 'Request failed. Is the backend running?');
        this.submitting.set(false);
      },
    });
  }
}
