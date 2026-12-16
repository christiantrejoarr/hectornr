import { HttpClient, HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, filter, map, of, switchMap, throwError } from 'rxjs';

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

    return this.http.post<PresignResponse>('/api/images/presigned-url', body).pipe(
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

        return this.http
          .put(presign.uploadUrl, file, {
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
                  publicUrl: presign.publicUrl,
                  key: presign.key,
                  progress,
                  done: false,
                } satisfies UploadResult;
              }
              // Metadatos JSON al API (sin reenviar el binario).
              this.registerMetadata(presign, file);
              return {
                publicUrl: presign.publicUrl,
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

  /** Persiste referencia R2 en el microservicio (solo strings). */
  private registerMetadata(presign: PresignResponse, file: File): void {
    this.http
      .post('/api/images/metadata', {
        key: presign.key,
        publicUrl: presign.publicUrl,
        contentType: file.type || 'application/octet-stream',
        size: file.size,
      })
      .subscribe({ error: () => undefined });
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
