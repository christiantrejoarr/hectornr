import { HttpClient, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, filter, map, of, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PresignResponse {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  /** Si el backend aún no tiene R2, puede devolver data URL local. */
  mock?: boolean;
}

export interface UploadResult {
  publicUrl: string;
  key: string;
  progress: number;
  done: boolean;
}

@Injectable({ providedIn: 'root' })
export class ImageUploadService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl.replace(/\/$/, '');

  /**
   * 1) POST /api/images/presigned-url
   * 2) PUT directo a R2 (o mock local)
   * Emite progreso (0-100) y al final { done: true, publicUrl }.
   */
  uploadImage(file: File): Observable<UploadResult> {
    const body = {
      fileName: file.name,
      contentType: file.type || 'application/octet-stream',
      size: file.size,
    };

    return this.http.post<PresignResponse>(`${this.api}/api/images/presigned-url`, body).pipe(
      catchError(() => of(this.localMockPresign(file))),
      switchMap((presign) => {
        if (presign.mock) {
          return this.readAsDataUrl(file).pipe(
            map((dataUrl) => ({
              publicUrl: dataUrl,
              key: presign.key,
              progress: 100,
              done: true,
            })),
          );
        }

        const uploadUrl = this.resolveUploadUrl(presign.uploadUrl);
        const publicUrl = this.resolveAssetUrl(presign.publicUrl);
        return this.http
          .put(uploadUrl, file, {
            headers: { 'Content-Type': file.type || 'application/octet-stream' },
            reportProgress: true,
            observe: 'events',
          })
          .pipe(
            filter((event) =>
              event.type === HttpEventType.UploadProgress ||
              event.type === HttpEventType.Response,
            ),
            map((event) => {
              if (event.type === HttpEventType.UploadProgress) {
                const total = event.total || file.size || 1;
                const progress = Math.round((100 * event.loaded) / total);
                return {
                  publicUrl,
                  key: presign.key,
                  progress,
                  done: false,
                } satisfies UploadResult;
              }
              this.registerMetadata({ ...presign, publicUrl }, file);
              return {
                publicUrl,
                key: presign.key,
                progress: 100,
                done: true,
              } satisfies UploadResult;
            }),
          );
      }),
      catchError((err) => throwError(() => err)),
    );
  }

  private registerMetadata(presign: PresignResponse, file: File): void {
    this.http
      .post(`${this.api}/api/images/metadata`, {
        key: presign.key,
        publicUrl: presign.publicUrl,
        contentType: file.type || 'application/octet-stream',
        size: file.size,
      })
      .subscribe({ error: () => undefined });
  }

  /**
   * Netlify rechaza PUT en /api (405). Si llegó una URL del sitio,
   * la subida se manda al Worker de Cloudflare.
   */
  private resolveUploadUrl(url: string): string {
    return this.rewriteNetlifyApi(url);
  }

  private resolveAssetUrl(url: string): string {
    return this.rewriteNetlifyApi(url);
  }

  private rewriteNetlifyApi(url: string): string {
    if (!url) return url;
    try {
      const parsed = new URL(url, typeof location !== 'undefined' ? location.origin : undefined);
      if (parsed.hostname.endsWith('netlify.app') && parsed.pathname.startsWith('/api/')) {
        return `https://linkcard-publish.hectornr.workers.dev${parsed.pathname}${parsed.search}`;
      }
    } catch {
      /* keep original */
    }
    return url;
  }

  private localMockPresign(file: File): PresignResponse {
    const key = `local/${Date.now()}-${file.name.replace(/\s+/g, '-')}`;
    return {
      uploadUrl: '',
      publicUrl: '',
      key,
      mock: true,
    };
  }

  private readAsDataUrl(file: File): Observable<string> {
    return new Observable((subscriber) => {
      const reader = new FileReader();
      reader.onload = () => {
        subscriber.next(String(reader.result));
        subscriber.complete();
      };
      reader.onerror = () => subscriber.error(reader.error);
      reader.readAsDataURL(file);
    });
  }
}
