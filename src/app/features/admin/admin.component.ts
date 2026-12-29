import { DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';

interface AdminRecord {
  id: string;
  slug: string | null;
  status: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  publicUrl: string | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

interface AdminRecordsResponse {
  total: number;
  drafts: number;
  published: number;
  records: AdminRecord[];
}

const TOKEN_KEY = 'hnr-admin-token';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss',
})
export class AdminComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl.replace(/\/$/, '');

  readonly unlocked = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly query = signal('');
  readonly status = signal<'all' | 'draft' | 'published'>('all');
  readonly records = signal<AdminRecord[]>([]);

  password = '';

  readonly drafts = computed(() => this.records().filter((row) => row.status === 'draft').length);
  readonly published = computed(
    () => this.records().filter((row) => row.status === 'published').length,
  );
  readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.status();
    return this.records().filter((row) => {
      if (status !== 'all' && row.status !== status) return false;
      if (!q) return true;
      return [row.name, row.email, row.phone, row.slug, row.id]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  });

  ngOnInit(): void {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (token) {
      this.unlocked.set(true);
      this.loadRecords(token);
    }
  }

  login(event: Event): void {
    event.preventDefault();
    this.error.set('');
    this.loading.set(true);
    this.http
      .post<{ token: string }>(`${this.api}/api/admin/login`, { password: this.password })
      .subscribe({
        next: (res) => {
          sessionStorage.setItem(TOKEN_KEY, res.token);
          this.password = '';
          this.unlocked.set(true);
          this.loadRecords(res.token);
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          this.error.set(
            typeof err.error?.error === 'string'
              ? err.error.error
              : 'No se pudo entrar al panel.',
          );
        },
      });
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    this.unlocked.set(false);
    this.records.set([]);
  }

  refresh(): void {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (token) this.loadRecords(token);
  }

  setStatus(value: 'all' | 'draft' | 'published'): void {
    this.status.set(value);
  }

  private loadRecords(token: string): void {
    this.loading.set(true);
    this.error.set('');
    this.http
      .get<AdminRecordsResponse>(`${this.api}/api/admin/records`, {
        headers: new HttpHeaders({ Authorization: `Bearer ${token}` }),
      })
      .subscribe({
        next: (res) => {
          this.records.set(res.records || []);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          if (err.status === 401) {
            this.logout();
            this.error.set('La sesión del panel expiró. Vuelve a entrar.');
            return;
          }
          this.error.set('No se pudieron leer los registros.');
        },
      });
  }
}
