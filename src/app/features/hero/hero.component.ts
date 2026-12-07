import { Component, ElementRef, OnDestroy, afterNextRender, signal, viewChild } from '@angular/core';
import { BRAND_LOGOS, HERO_LABELS, whatsappLink } from '../../core/data/site.data';
import { ButtonComponent } from '../../shared/components/button/button.component';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [ButtonComponent],
  templateUrl: './hero.component.html',
})
export class HeroComponent implements OnDestroy {
  readonly logos = BRAND_LOGOS;
  readonly labels = HERO_LABELS;
  readonly salesHref = whatsappLink('Hola Héctor, vengo de tu web y quiero saber qué está frenando mis ventas.');
  readonly label = signal<string>(HERO_LABELS[0]);
  readonly leaving = signal(false);
  readonly paused = signal(matchMedia('(prefers-reduced-motion: reduce)').matches);
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('heroVideo');
  private readonly pill = viewChild<ElementRef<HTMLElement>>('pill');
  private readonly pillBox = viewChild<ElementRef<HTMLElement>>('pillBox');
  private timer?: ReturnType<typeof setInterval>;
  private swap?: ReturnType<typeof setTimeout>;
  private index = 0;
  private readonly onResize = () => this.measurePill();

  constructor() {
    afterNextRender(() => {
      this.syncVideo();
      document.fonts?.ready.then(() => this.measurePill());
      window.addEventListener('resize', this.onResize);
      if (!this.paused()) this.startLabels();
    });
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.onResize);
    this.stopLabels();
  }

  toggleMotion(): void {
    const next = !this.paused();
    this.paused.set(next);
    if (next) this.stopLabels();
    else this.startLabels();
    this.syncVideo();
  }

  /** Angular inserta el video antes de que el navegador vea el archivo.
      Sin load() se queda en el poster y play() falla en silencio. */
  private syncVideo(): void {
    const media = this.video()?.nativeElement;
    if (!media) return;
    media.muted = true;
    media.defaultMuted = true;
    media.playsInline = true;

    if (this.paused()) {
      media.pause();
      return;
    }

    const start = () => {
      if (this.paused()) return;
      media.play()?.catch(() => undefined);
    };

    if (media.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      start();
      return;
    }

    media.addEventListener('canplay', start, { once: true });
    media.load();
  }

  private startLabels(): void {
    if (this.timer || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.timer = setInterval(() => {
      if (this.paused()) return;
      this.leaving.set(true);
      this.swap = setTimeout(() => {
        this.index = (this.index + 1) % this.labels.length;
        this.label.set(this.labels[this.index]);
        this.leaving.set(false);
      }, 300);
    }, 3200);
  }

  private stopLabels(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.swap) clearTimeout(this.swap);
    this.timer = undefined;
  }

  private measurePill(): void {
    const text = this.pill()?.nativeElement;
    const box = this.pillBox()?.nativeElement;
    if (!text || !box) return;
    const current = text.textContent;
    box.style.removeProperty('--pill-ancho');
    let max = 0;
    this.labels.forEach((label) => {
      text.textContent = label;
      max = Math.max(max, box.getBoundingClientRect().width);
    });
    text.textContent = current;
    box.style.setProperty('--pill-ancho', `${Math.ceil(max)}px`);
  }
}
