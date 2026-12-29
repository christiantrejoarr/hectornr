import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { InvitationState } from '../models/invitation-editor.model';

export interface PublishResponse {
  invitationId: string;
  slug: string;
  status: 'published';
  publicUrl: string;
  imageRefs?: { role: string; url: string }[];
  message?: string;
}

export interface PublicInvitationResponse {
  invitationId: string;
  slug: string;
  status: string;
  publicUrl: string;
  publishedAt?: string;
  state: InvitationState;
}

@Injectable({ providedIn: 'root' })
export class InvitationPublishService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl.replace(/\/$/, '');

  publish(
    state: InvitationState,
    invitationId?: string | null,
    contact?: { email?: string; name?: string; phone?: string },
  ): Observable<PublishResponse> {
    return this.http.post<PublishResponse>(`${this.api}/api/invitations/publish`, {
      invitationId: invitationId || undefined,
      slug: state.slug,
      state,
      email: contact?.email || undefined,
      meta: contact || undefined,
    });
  }

  getPublic(slug: string): Observable<PublicInvitationResponse> {
    return this.http.get<PublicInvitationResponse>(
      `${this.api}/api/invitations/public/${encodeURIComponent(slug)}`,
    );
  }
}
