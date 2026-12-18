import { NgComponentOutlet } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  Component,
  ElementRef,
  OnDestroy,
  Type,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';
import { RevealDirective } from '../../shared/directives/reveal.directive';

type BoardStep = 'account' | 'editor';

@Component({
  selector: 'app-local-business',
  standalone: true,
  imports: [RevealDirective, FormsModule, NgComponentOutlet],
  templateUrl: './local-business.component.html',
})
export class LocalBusinessComponent implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly boardEl = viewChild<ElementRef<HTMLElement>>('board');
  private readonly lockClass = 'tv-board-scroll-lock';
  private closeTimer?: ReturnType<typeof setTimeout>;

  readonly boardOpen = signal(false);
  readonly boardClosing = signal(false);
  readonly step = signal<BoardStep>('account');
  readonly submitting = signal(false);
  readonly error = signal('');
  readonly invitationId = signal<string | null>(null);
  readonly editorCmp = signal<Type<unknown> | null>(null);
  readonly editorInputs = signal<Record<string, unknown>>({});

  name = '';
  email = '';
  password = '';
  phone = '';

  ngOnDestroy(): void {
    this.clearCloseTimer();
    this.unlockPageScroll();
  }

  openBoard(): void {
    this.clearCloseTimer();
    this.error.set('');
    this.step.set('account');
    this.boardClosing.set(false);
    this.boardOpen.set(true);
    this.scrollBoard();
  }

  closeBoard(): void {
    if (!this.boardOpen() || this.boardClosing()) return;
    this.boardClosing.set(true);
    this.unlockPageScroll();
    // Deja correr la animación de compresión antes de colapsar del todo.
    this.clearCloseTimer();
    this.closeTimer = setTimeout(() => {
      this.boardOpen.set(false);
      this.boardClosing.set(false);
      this.step.set('account');
    }, 520);
  }

  saveAndContinue(event: Event): void {
    event.preventDefault();
    this.error.set('');

    const email = this.email.trim();
    const password = this.password;
    const name = this.name.trim();

    if (!name) {
      this.error.set('Escribe tu nombre o el de tu negocio.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      this.error.set('Escribe un correo válido.');
      return;
    }
    if (password.length < 8) {
      this.error.set('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    this.submitting.set(true);
    const api = environment.apiBaseUrl.replace(/\/$/, '');
    this.http
      .post<{ invitationId?: string }>(`${api}/api/invitations/draft`, {
        email,
        password,
        templateId: 'clara',
        content: {
          width: 390,
          height: 720,
          background: '#0f172a',
          layers: [],
        },
        meta: { name, phone: this.phone.trim() },
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          if (res.invitationId) this.invitationId.set(res.invitationId);
          this.persistLocal(name, email);
          this.goEditor();
        },
        error: () => {
          this.submitting.set(false);
          this.persistLocal(name, email);
          this.goEditor();
        },
      });
  }

  continueWithGoogle(): void {
    this.error.set(
      'Google se conecta con Cognito en AWS. Por ahora usa correo y contraseña, o sigue sin guardar.',
    );
  }

  continueWithoutSaving(): void {
    this.error.set('');
    this.goEditor();
  }

  backToAccount(): void {
    this.unlockPageScroll();
    this.step.set('account');
    this.scrollBoard();
  }

  private goEditor(): void {
    this.editorInputs.set({
      seedName: this.name,
      invitationId: this.invitationId(),
    });
    void this.loadEditor();
    this.step.set('editor');
    this.lockPageScroll();
    this.scrollBoard();
  }

  private async loadEditor(): Promise<void> {
    if (this.editorCmp()) return;
    const { InvitationEditorComponent } = await import(
      '../invitation-editor/invitation-editor.component'
    );
    this.editorCmp.set(InvitationEditorComponent);
  }

  private persistLocal(name: string, email: string): void {
    try {
      sessionStorage.setItem(
        'hnr-tarjeta-alta',
        JSON.stringify({ name, email, phone: this.phone.trim(), at: Date.now() }),
      );
    } catch {
      /* ignore */
    }
  }

  private scrollBoard(): void {
    queueMicrotask(() => {
      this.boardEl()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  private lockPageScroll(): void {
    document.documentElement.classList.add(this.lockClass);
    document.body.classList.add(this.lockClass);
  }

  private unlockPageScroll(): void {
    document.documentElement.classList.remove(this.lockClass);
    document.body.classList.remove(this.lockClass);
  }

  private clearCloseTimer(): void {
    if (this.closeTimer) {
      clearTimeout(this.closeTimer);
      this.closeTimer = undefined;
    }
  }
}
