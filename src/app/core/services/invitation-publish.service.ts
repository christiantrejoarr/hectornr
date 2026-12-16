import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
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

  publish(state: InvitationState, invitationId?: string | null): Observable<PublishResponse> {
    return this.http.post<PublishResponse>('/api/invitations/publish', {
      invitationId: invitationId || undefined,
      slug: state.slug,
      state,
    });
  }

  getPublic(slug: string): Observable<PublicInvitationResponse> {
    return this.http.get<PublicInvitationResponse>(
      `/api/invitations/public/${encodeURIComponent(slug)}`,
    );
  }
}
