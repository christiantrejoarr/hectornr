import { NgStyle } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  COLOR_PALETTES,
  EVENT_TYPE_LABELS,
  InvitationState,
  TYPOGRAPHY_OPTIONS,
  createInitialInvitationState,
} from '../../core/models/invitation-editor.model';
import {
  ExportBusy,
  ExportViewport,
  InvitationExportService,
} from '../../core/services/invitation-export.service';
import { InvitationPublishService } from '../../core/services/invitation-publish.service';

@Component({
  selector: 'app-invitation-public',
  standalone: true,
  imports: [NgStyle, RouterLink],
  templateUrl: './invitation-public.component.html',
  styleUrl: './invitation-public.component.scss',
})
export class InvitationPublicComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly publishApi = inject(InvitationPublishService);
  private readonly exportApi = inject(InvitationExportService);
  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');

  readonly loading = signal(true);
  readonly error = signal('');
  readonly state = signal<InvitationState>(createInitialInvitationState());
  readonly galleryIndex = signal(0);
  readonly busy = signal<ExportBusy>(null);
  readonly toast = signal('');
  readonly exportViewport = signal<ExportViewport | 'all'>('mobile');

  private revealObserver?: IntersectionObserver;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private slug = '';

  readonly palette = computed(() => {
    const s = this.state();
    return (
      s.suggestedPalettes.find((p) => p.id === s.paletteId) ||
      COLOR_PALETTES.find((p) => p.id === s.paletteId) ||
      COLOR_PALETTES[1]
    );
  });

  readonly theme = computed(() => {
    const colors = this.palette().colors;
    const btn = this.state().buttonStyle;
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

  readonly enabledSections = computed(() =>
    this.state().sections.filter((s) => s.enabled),
  );

  readonly copy = computed(() => this.state().sectionCopy);

  readonly eventSubtitle = computed(() => {
    const s = this.state();
    if (s.secondaryText.trim()) return s.secondaryText;
    if (s.eventType === 'otro') {
      return s.customEventType.trim() || EVENT_TYPE_LABELS.otro;
    }
    return EVENT_TYPE_LABELS[s.eventType];
  });

  readonly dateLabel = computed(() => {
    const s = this.state();
    if (s.displayDate.trim()) return s.displayDate;
    if (!s.date) return '';
    const [y, m, d] = s.date.split('-');
    return y && m && d ? `${d}.${m}.${y}` : s.date;
  });

  readonly typographyStyle = computed(() => {
    const t =
      TYPOGRAPHY_OPTIONS.find((x) => x.id === this.state().typography) ||
      TYPOGRAPHY_OPTIONS[0];
    return {
      'font-family': t.family,
      'font-weight': String(t.weight ?? 400),
      'text-transform': t.transform ?? 'none',
      'letter-spacing': t.letterSpacing ?? 'normal',
    };
  });

  readonly countdown = computed(() => {
    const date = this.state().date;
    const time = this.state().startTime || '00:00';
    if (!date) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    const target = new Date(`${date}T${time}:00`);
    const diff = Math.max(0, target.getTime() - Date.now());
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };
  });

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') || '';
    this.slug = slug;
    if (!slug) {
      this.loading.set(false);
      this.error.set('Invitación no encontrada.');
      return;
    }

    this.publishApi.getPublic(slug).subscribe({
      next: (res) => {
        this.state.set({
          ...createInitialInvitationState(),
          ...res.state,
        });
        this.loading.set(false);
        queueMicrotask(() => this.setupReveal());
      },
      error: () => {
        this.loading.set(false);
        this.error.set('No encontramos esta invitación publicada.');
      },
    });
  }

  ngAfterViewInit(): void {
    this.setupReveal();
  }

  ngOnDestroy(): void {
    this.revealObserver?.disconnect();
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  async shareLink(): Promise<void> {
    if (this.busy()) return;
    try {
      const result = await this.exportApi.shareLink(
        this.publicUrl(),
        this.state().name || 'Invitación digital',
      );
      this.flash(result);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      this.flash('No se pudo compartir el link.');
    }
  }

  setExportViewport(vp: ExportViewport | 'all'): void {
    this.exportViewport.set(vp);
  }

  async downloadPng(): Promise<void> {
    const frame = this.viewport()?.nativeElement;
    if (!frame || this.busy()) return;
    this.busy.set('png');
    try {
      await this.exportApi.downloadPng(frame, this.fileBase(), this.exportViewport());
      this.flash(
        this.exportViewport() === 'all'
          ? 'PNG móvil, tablet y desktop listos.'
          : 'PNG descargado (invitación completa).',
      );
    } catch {
      this.flash('No se pudo generar el PNG (¿imágenes de R2 sin CORS?).');
    } finally {
      this.busy.set(null);
      queueMicrotask(() => this.setupReveal());
    }
  }

  async downloadPdf(): Promise<void> {
    const frame = this.viewport()?.nativeElement;
    if (!frame || this.busy()) return;
    this.busy.set('pdf');
    try {
      await this.exportApi.downloadPdf(frame, this.fileBase(), this.exportViewport());
      this.flash(
        this.exportViewport() === 'all'
          ? 'PDF móvil, tablet y desktop listos.'
          : 'PDF descargado (invitación completa).',
      );
    } catch {
      this.flash('No se pudo generar el PDF.');
    } finally {
      this.busy.set(null);
      queueMicrotask(() => this.setupReveal());
    }
  }

  async downloadVideo(): Promise<void> {
    const frame = this.viewport()?.nativeElement;
    if (!frame || this.busy()) return;
    const selected = this.exportViewport();
    const vp: ExportViewport = selected === 'all' ? 'mobile' : selected;
    this.busy.set('video');
    this.flash('Grabando animación…');
    try {
      const kind = await this.exportApi.downloadVideo(frame, this.fileBase(), vp);
      this.flash(
        kind === 'video'
          ? 'Animación descargada.'
          : 'Tu navegador no graba video; se descargó PNG.',
      );
    } catch {
      this.flash('No se pudo grabar la animación.');
    } finally {
      this.busy.set(null);
      queueMicrotask(() => this.setupReveal());
    }
  }

  private publicUrl(): string {
    return this.exportApi.publicSiteUrl(this.slug || this.state().slug || 'invitacion');
  }

  private fileBase(): string {
    return this.state().slug || this.slug || this.state().name || 'invitacion';
  }

  private flash(message: string): void {
    this.toast.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(''), 2800);
  }

  coverMediaStyle(): Record<string, string> {
    const s = this.state();
    const adj = s.imageAdjust;
    const imageUrl = s.backgroundImageUrl;
    const overlayAlpha = s.intensity / 100;
    const overlay =
      s.bgStyle === 'oscuro'
        ? `linear-gradient(rgba(0,0,0,${overlayAlpha}), rgba(0,0,0,${overlayAlpha}))`
        : `linear-gradient(rgba(15,15,20,${overlayAlpha * 0.55}), rgba(15,15,20,${overlayAlpha * 0.25}))`;

    const style: Record<string, string> = {
      backgroundColor: this.palette().colors[0],
    };
    if (imageUrl) {
      // Mismo criterio que el editor: zoom + posición del usuario (no recorte extra).
      style['backgroundImage'] = `${overlay}, url(${imageUrl})`;
      style['backgroundSize'] = `${adj.size}% auto`;
      style['backgroundPosition'] = `${adj.positionX}% ${adj.positionY}%`;
      style['backgroundRepeat'] = 'no-repeat';
    }
    return style;
  }

  coverTextStyle(
    key: 'date' | 'title' | 'event' | 'time',
    withTypography = false,
  ): Record<string, string> {
    const pos = this.state().coverTextAdjust[key];
    const base = { left: `${pos.x}%`, top: `${pos.y}%` };
    return withTypography ? { ...this.typographyStyle(), ...base } : base;
  }

  mapsHref(kind: 'ceremony' | 'party'): string | null {
    const raw =
      kind === 'ceremony'
        ? this.state().ceremonyMapsUrl.trim()
        : this.state().partyMapsUrl.trim();
    if (!raw) return null;
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  }

  galleryPrev(): void {
    const len = this.state().galleryImages.length;
    if (!len) return;
    this.galleryIndex.set((this.galleryIndex() - 1 + len) % len);
  }

  galleryNext(): void {
    const len = this.state().galleryImages.length;
    if (!len) return;
    this.galleryIndex.set((this.galleryIndex() + 1) % len);
  }

  private setupReveal(): void {
    this.revealObserver?.disconnect();
    const root = this.viewport()?.nativeElement;
    if (!root || this.loading()) return;

    const blocks = root.querySelectorAll<HTMLElement>(
      '.ie-invite__block, .ie-invite__cover, .ie-invite__foot',
    );
    this.revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-in', entry.isIntersecting);
        });
      },
      { root, threshold: 0.2 },
    );
    blocks.forEach((el) => this.revealObserver?.observe(el));
  }
}
