import { NgStyle } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ButtonShape,
  COLOR_PALETTES,
  COVER_TEMPLATES,
  ContentSection,
  CoverTextAdjust,
  EVENT_TYPE_LABELS,
  EditorTab,
  EventType,
  SectionCopyKey,
  TYPOGRAPHY_OPTIONS,
  TypographyOption,
} from '../../core/models/invitation-editor.model';
import { ImageUploadService } from '../../core/services/image-upload.service';
import { InvitationEditorStateService } from '../../core/services/invitation-editor-state.service';
import { InvitationPublishService } from '../../core/services/invitation-publish.service';
import { Router } from '@angular/router';

type ColorSlot = 0 | 1 | 2 | 3;

@Component({
  selector: 'app-invitation-editor',
  standalone: true,
  imports: [FormsModule, DragDropModule, NgStyle],
  providers: [InvitationEditorStateService],
  templateUrl: './invitation-editor.component.html',
  styleUrl: './invitation-editor.component.scss',
})
export class InvitationEditorComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly editor = inject(InvitationEditorStateService);
  private readonly uploads = inject(ImageUploadService);
  private readonly publishApi = inject(InvitationPublishService);
  private readonly router = inject(Router);
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  private readonly galleryInput = viewChild<ElementRef<HTMLInputElement>>('galleryInput');
  private readonly previewViewport = viewChild<ElementRef<HTMLElement>>('previewViewport');

  readonly seedName = input('');
  readonly invitationId = input<string | null>(null);

  /** Solo para miniaturas de «Diseño de portada»; no se usa en la preview real. */
  readonly demoCoverUrl = 'assets/img/invite-cover-demo.png';

  readonly tab = signal<EditorTab>('evento');
  readonly isMobileView = signal(true);
  readonly templates = COVER_TEMPLATES;
  readonly palettes = COLOR_PALETTES;
  readonly typographies = TYPOGRAPHY_OPTIONS;
  readonly colorSlotLabels: string[] = ['Fondo', 'Acento', 'Texto', 'Suave'];
  readonly buttonShapes: { id: ButtonShape; label: string }[] = [
    { id: 'pill', label: 'Píldora' },
    { id: 'rounded', label: 'Redondeado' },
    { id: 'square', label: 'Cuadrado' },
  ];
  readonly coverTextFields: { key: keyof CoverTextAdjust; label: string }[] = [
    { key: 'date', label: 'Fecha' },
    { key: 'title', label: 'Título' },
    { key: 'event', label: 'Evento' },
    { key: 'time', label: 'Hora' },
  ];

  /** Campo de copy activo en la preview (click-to-edit). */
  readonly editingCopyKey = signal<SectionCopyKey | null>(null);
  /** Slot de color activo para el picker flotante. */
  readonly editingColorSlot = signal<ColorSlot | null>(null);
  readonly galleryIndex = signal(0);
  readonly publishing = signal(false);
  readonly publishError = signal('');
  readonly publishUrl = signal('');

  readonly activeTypography = computed((): TypographyOption => {
    const id = this.editor.state().typography;
    return TYPOGRAPHY_OPTIONS.find((t) => t.id === id) ?? TYPOGRAPHY_OPTIONS[0];
  });

  readonly typographyStyle = computed(() => {
    const t = this.activeTypography();
    return {
      'font-family': t.family,
      'font-weight': String(t.weight ?? 400),
      'text-transform': t.transform ?? 'none',
      'letter-spacing': t.letterSpacing ?? 'normal',
    };
  });

  readonly copy = computed(() => this.editor.sectionCopy());

  readonly eventTypes = [
    { value: 'xv', label: 'XV años' },
    { value: 'boda', label: 'Boda' },
    { value: 'cumple', label: 'Cumpleaños' },
    { value: 'corporativo', label: 'Corporativo' },
    { value: 'otro', label: 'Otro' },
  ] as const;

  readonly inviteTheme = computed(() => {
    const colors = this.editor.palette().colors;
    const btn = this.editor.state().buttonStyle;
    const radius =
      btn.shape === 'pill' ? '999px' : btn.shape === 'rounded' ? '12px' : '4px';
    return {
      '--inv-bg': colors[0],
      '--inv-accent': colors[1],
      '--inv-text': colors[2],
      '--inv-muted': colors[3],
      '--inv-btn-bg': btn.background,
      '--inv-btn-text': btn.text,
      '--inv-btn-border': btn.border,
      '--inv-btn-radius': radius,
    };
  });

  readonly buttonPreviewStyle = computed(() => {
    const btn = this.editor.state().buttonStyle;
    return {
      background: btn.background,
      color: btn.text,
      borderColor: btn.border === 'transparent' ? 'transparent' : btn.border,
      borderRadius:
        btn.shape === 'pill' ? '999px' : btn.shape === 'rounded' ? '12px' : '4px',
    };
  });

  readonly enabledSections = computed(() =>
    this.editor.state().sections.filter((s) => s.enabled),
  );

  readonly eventSubtitle = computed(() => {
    const s = this.editor.state();
    if (s.secondaryText.trim()) return s.secondaryText;
    if (s.eventType === 'otro') {
      return s.customEventType.trim() || EVENT_TYPE_LABELS.otro;
    }
    return EVENT_TYPE_LABELS[s.eventType];
  });

  readonly countdown = computed(() => {
    const date = this.editor.state().date;
    const time = this.editor.state().startTime || '00:00';
    if (!date) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    const target = new Date(`${date}T${time}:00`);
    const diff = Math.max(0, target.getTime() - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return { days, hours, minutes, seconds };
  });

  private revealObserver?: IntersectionObserver;

  constructor() {
    effect(() => {
      // Re-enganchar animación cuando cambian las secciones visibles.
      this.enabledSections();
      queueMicrotask(() => this.setupScrollReveal());
    });
  }

  ngOnInit(): void {
    const name = this.seedName().trim();
    if (name) {
      this.editor.patch({
        name,
        shareTitle: name,
      });
    }
  }

  ngAfterViewInit(): void {
    this.setupScrollReveal();
  }

  ngOnDestroy(): void {
    this.revealObserver?.disconnect();
  }

  setTab(tab: EditorTab): void {
    this.tab.set(tab);
  }

  patch<K extends keyof ReturnType<InvitationEditorStateService['toJSON']>>(
    key: K,
    value: ReturnType<InvitationEditorStateService['toJSON']>[K],
  ): void {
    this.editor.patch({ [key]: value } as never);
  }

  onEventTypeChange(value: EventType): void {
    this.editor.patch({
      eventType: value,
      customEventType: value === 'otro' ? this.editor.state().customEventType : '',
      secondaryText: value === 'otro' ? this.editor.state().customEventType : EVENT_TYPE_LABELS[value],
    });
  }

  onCustomEventType(value: string): void {
    this.editor.patch({
      customEventType: value,
      secondaryText: value.trim() || EVENT_TYPE_LABELS.otro,
    });
  }

  patchAdjust(key: 'positionX' | 'positionY' | 'size' | 'opacity', value: number): void {
    this.editor.patch({
      imageAdjust: { ...this.editor.state().imageAdjust, [key]: value },
    });
  }

  patchCoverText(key: keyof CoverTextAdjust, axis: 'x' | 'y', value: number): void {
    this.editor.patchCoverText(key, axis, value);
  }

  coverTextStyle(key: keyof CoverTextAdjust, withTypography = false): Record<string, string> {
    const pos = this.editor.state().coverTextAdjust[key];
    const base: Record<string, string> = {
      left: `${pos.x}%`,
      top: `${pos.y}%`,
    };
    return withTypography ? { ...this.typographyStyle(), ...base } : base;
  }

  mapsUrl(kind: 'ceremony' | 'party'): string | null {
    const raw =
      kind === 'ceremony'
        ? this.editor.state().ceremonyMapsUrl.trim()
        : this.editor.state().partyMapsUrl.trim();
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw)) return raw;
    return `https://${raw}`;
  }

  openMaps(kind: 'ceremony' | 'party', event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const url = this.mapsUrl(kind);
    if (!url) {
      this.setTab('enlace');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  triggerGalleryUpload(): void {
    this.galleryInput()?.nativeElement.click();
  }

  onGallerySelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      this.uploads.uploadImage(file).subscribe({
        next: (res) => {
          if (!res.done) return;
          this.editor.addGalleryImage(res.publicUrl);
          this.galleryIndex.set(Math.max(0, this.editor.state().galleryImages.length - 1));
          queueMicrotask(() => this.setupScrollReveal());
        },
      });
    }
    input.value = '';
  }

  removeGalleryImage(index: number): void {
    this.editor.removeGalleryImage(index);
    const len = this.editor.state().galleryImages.length;
    this.galleryIndex.set(Math.min(this.galleryIndex(), Math.max(0, len - 1)));
  }

  galleryPrev(): void {
    const len = this.editor.state().galleryImages.length;
    if (!len) return;
    this.galleryIndex.set((this.galleryIndex() - 1 + len) % len);
  }

  galleryNext(): void {
    const len = this.editor.state().galleryImages.length;
    if (!len) return;
    this.galleryIndex.set((this.galleryIndex() + 1) % len);
  }

  startEditCopy(key: SectionCopyKey, event: Event): void {
    event.stopPropagation();
    this.editingColorSlot.set(null);
    this.editingCopyKey.set(key);
    queueMicrotask(() => {
      const el = document.querySelector<HTMLElement>(`[data-copy-key="${key}"]`);
      if (!el) return;
      el.focus();
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    });
  }

  commitCopy(key: SectionCopyKey, event: Event): void {
    if (this.editingCopyKey() !== key) return;
    const el = event.target as HTMLElement;
    const value = (el.innerText ?? '').replace(/\u00a0/g, ' ').trim();
    this.editor.patchSectionCopy(key, value || this.copy()[key]);
    this.editingCopyKey.set(null);
  }

  onCopyKeydown(key: SectionCopyKey, event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      (event.target as HTMLElement).blur();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      const el = event.target as HTMLElement;
      el.innerText = this.copy()[key];
      this.editingCopyKey.set(null);
      el.blur();
    }
  }

  openColorSlot(slot: ColorSlot | number, event?: Event): void {
    event?.stopPropagation();
    this.editingCopyKey.set(null);
    this.editingColorSlot.set(slot as ColorSlot);
  }

  onPaletteColor(slot: ColorSlot | number, value: string): void {
    this.editor.updateActivePaletteColor(slot, value);
  }

  closeEditors(): void {
    this.editingCopyKey.set(null);
    this.editingColorSlot.set(null);
  }

  onSlug(value: string): void {
    const slug = value
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    this.editor.patch({ slug });
  }

  dropSection(event: CdkDragDrop<ContentSection[]>): void {
    const sections = [...this.editor.state().sections];
    moveItemInArray(sections, event.previousIndex, event.currentIndex);
    this.editor.setSections(sections);
    queueMicrotask(() => this.setupScrollReveal());
  }

  triggerUpload(): void {
    this.fileInput()?.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.editor.setBackgroundError();
      return;
    }

    this.editor.patch({ backgroundImageStatus: 'uploading', uploadProgress: 0 });

    this.uploads.uploadImage(file).subscribe({
      next: (res) => {
        if (!res.done) {
          this.editor.setUploadProgress(res.progress);
          return;
        }
        this.editor.setBackgroundReady(res.publicUrl);
      },
      error: () => this.editor.setBackgroundError(),
    });

    input.value = '';
  }

  coverMediaStyle(): Record<string, string> {
    const s = this.editor.state();
    const adj = s.imageAdjust;
    const imageUrl = s.backgroundImageUrl;
    const overlayAlpha = s.intensity / 100;
    const overlay =
      s.bgStyle === 'oscuro'
        ? `linear-gradient(rgba(0,0,0,${overlayAlpha}), rgba(0,0,0,${overlayAlpha}))`
        : `linear-gradient(rgba(15,15,20,${overlayAlpha * 0.55}), rgba(15,15,20,${overlayAlpha * 0.25}))`;

    const style: Record<string, string> = {
      backgroundColor: this.editor.palette().colors[0],
    };

    if (imageUrl) {
      style['backgroundImage'] = `${overlay}, url(${imageUrl})`;
      style['backgroundSize'] = `${adj.size}% auto`;
      style['backgroundPosition'] = `${adj.positionX}% ${adj.positionY}%`;
      style['backgroundRepeat'] = 'no-repeat';
      if (s.bgStyle === 'difuso') style['filter'] = 'saturate(1.08) contrast(0.96)';
    }

    return style;
  }

  formatWeekday(): string {
    const date = this.editor.state().date;
    if (!date) return 'Fecha por definir';
    try {
      return new Intl.DateTimeFormat('es-MX', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(new Date(`${date}T12:00:00`));
    } catch {
      return date;
    }
  }

  saveProgress(): void {
    try {
      sessionStorage.setItem('hnr-invitation-draft', JSON.stringify(this.editor.toJSON()));
    } catch {
      /* ignore */
    }
  }

  /** Publica el estado del editor vía microservicio (imágenes ya en R2). */
  publishInvitation(): void {
    if (this.publishing()) return;

    const state = this.editor.toJSON();
    if (!state.ceremonyMapsUrl.trim() || !state.partyMapsUrl.trim()) {
      this.publishError.set('Completa los links de ubicación en la pestaña Enlace antes de publicar.');
      this.setTab('enlace');
      return;
    }
    if (!state.slug.trim() || state.slug.trim().length < 3) {
      const fallback = (state.name || 'invitacion')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);
      this.editor.patch({ slug: fallback.length >= 3 ? fallback : `inv-${Date.now().toString(36)}` });
    }

    this.publishing.set(true);
    this.publishError.set('');
    this.publishUrl.set('');
    this.saveProgress();

    this.publishApi
      .publish(this.editor.toJSON(), this.invitationId(), this.readAltaContact())
      .subscribe({
      next: (res) => {
        this.publishing.set(false);
        this.publishUrl.set(res.publicUrl);
        this.editor.patch({ slug: res.slug });
        try {
          sessionStorage.setItem(
            `hnr-invite-boot:${res.slug}`,
            JSON.stringify(this.editor.toJSON()),
          );
        } catch {
          /* ignore */
        }
        document.documentElement.classList.remove('tv-board-scroll-lock');
        document.body.classList.remove('tv-board-scroll-lock');
        void this.router.navigateByUrl(`/i/${res.slug}`);
      },
      error: (err: HttpErrorResponse) => {
        this.publishing.set(false);
        const serverMsg =
          typeof err.error === 'string'
            ? err.error
            : err.error?.error || err.error?.message;
        if (err.status === 0) {
          this.publishError.set(
            'No hay conexión con el publicador. Sin esa respuesta no se puede crear el id para compartir.',
          );
          return;
        }
        this.publishError.set(
          serverMsg
            ? `No se pudo publicar: ${serverMsg}`
            : `No se pudo publicar (HTTP ${err.status || 'sin respuesta'}).`,
        );
      },
    });
  }

  /** Animación reveal al scrollear la card (entra y sale al subir/bajar). */
  private setupScrollReveal(): void {
    this.revealObserver?.disconnect();
    const root = this.previewViewport()?.nativeElement;
    if (!root) return;

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const blocks = root.querySelectorAll<HTMLElement>(
      '.ie-invite__block, .ie-invite__cover, .ie-invite__foot',
    );

    if (reduce) {
      blocks.forEach((el) => el.classList.add('is-in'));
      return;
    }

    this.revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
          } else {
            entry.target.classList.remove('is-in');
          }
        });
      },
      { root, threshold: 0.22, rootMargin: '0px 0px -6% 0px' },
    );

    blocks.forEach((el) => {
      el.classList.remove('is-in');
      this.revealObserver?.observe(el);
    });
  }

  private readAltaContact(): { email?: string; name?: string; phone?: string } | undefined {
    try {
      const raw = sessionStorage.getItem('hnr-tarjeta-alta');
      if (!raw) return undefined;
      const data = JSON.parse(raw) as { email?: string; name?: string; phone?: string };
      return {
        email: data.email || undefined,
        name: data.name || undefined,
        phone: data.phone || undefined,
      };
    } catch {
      return undefined;
    }
  }
}
