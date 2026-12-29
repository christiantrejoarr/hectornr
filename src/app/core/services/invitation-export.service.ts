import { Injectable } from '@angular/core';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { environment } from '../../../environments/environment';

export type ExportBusy = 'png' | 'pdf' | 'video' | null;
export type ExportViewport = 'mobile' | 'tablet' | 'desktop';

export const EXPORT_VIEWPORTS: Record<
  ExportViewport,
  { label: string; width: number; pageWidth: number }
> = {
  mobile: { label: 'Móvil', width: 390, pageWidth: 390 },
  tablet: { label: 'Tablet', width: 768, pageWidth: 560 },
  desktop: { label: 'Computadora', width: 1120, pageWidth: 720 },
};

/** Hoja carta: 8.5 × 11 in. */
const LETTER_MM = { width: 215.9, height: 279.4 };

interface PdfLinkBox {
  href: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface InviteCapture {
  dataUrl: string;
  width: number;
  height: number;
  background: string;
  links: PdfLinkBox[];
}

@Injectable({ providedIn: 'root' })
export class InvitationExportService {
  publicSiteUrl(slug: string): string {
    const site = environment.publicSiteUrl.replace(/\/$/, '');
    return `${site}/i/${encodeURIComponent(slug)}`;
  }

  async shareLink(url: string, title = 'Mi invitación digital'): Promise<'shared' | 'copied'> {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url, text: title });
        return 'shared';
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') throw err;
      }
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  }

  async downloadPng(
    frame: HTMLElement,
    filename: string,
    viewport: ExportViewport | 'all' = 'mobile',
  ): Promise<void> {
    const targets = viewport === 'all' ? (['mobile', 'tablet', 'desktop'] as ExportViewport[]) : [viewport];
    for (const vp of targets) {
      const dataUrl = await this.captureFullInvite(frame, vp);
      this.triggerDownload(dataUrl, `${this.safeName(filename)}-${vp}.png`);
      await this.wait(120);
    }
  }

  /** PDF de la tarjeta tal como se ve en pantalla, a todo el ancho de la hoja carta. */
  async downloadPdf(frame: HTMLElement, filename: string): Promise<void> {
    const capture = await this.captureLiveInvite(frame);
    await this.writeLetterPdf(capture, `${this.safeName(filename)}.pdf`);
  }

  /**
   * Graba un WebM haciendo scroll por la tarjeta (anima reveals).
   */
  async downloadVideo(
    frame: HTMLElement,
    filename: string,
    viewport: ExportViewport = 'mobile',
  ): Promise<'video' | 'png-fallback'> {
    if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement === 'undefined') {
      await this.downloadPng(frame, filename, viewport);
      return 'png-fallback';
    }

    const mime = this.pickMime();
    if (!mime) {
      await this.downloadPng(frame, filename, viewport);
      return 'png-fallback';
    }

    return this.withViewport(frame, viewport, async () => {
      const w = Math.max(1, Math.round(frame.clientWidth));
      const h = Math.max(1, Math.round(frame.clientHeight));
      const canvas = document.createElement('canvas');
      canvas.width = w * 2;
      canvas.height = h * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        await this.downloadPng(frame, filename, viewport);
        return 'png-fallback' as const;
      }

      const stream = canvas.captureStream(10);
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };

      const done = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
        recorder.onerror = () => reject(new Error('record_failed'));
      });

      const prevScroll = frame.scrollTop;
      const reveals = Array.from(frame.querySelectorAll<HTMLElement>('.ie-reveal'));
      reveals.forEach((el) => el.classList.remove('is-in'));
      frame.scrollTop = 0;
      await this.wait(80);
      recorder.start(100);

      const maxScroll = Math.max(0, frame.scrollHeight - frame.clientHeight);
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        frame.scrollTop = maxScroll * (i / steps);
        this.syncReveals(frame);
        const shot = await toPng(frame, {
          pixelRatio: 2,
          cacheBust: true,
          backgroundColor: '#111111',
        });
        const img = await this.loadImage(shot);
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        await this.wait(90);
      }

      await this.wait(400);
      recorder.stop();
      stream.getTracks().forEach((tr) => tr.stop());
      frame.scrollTop = prevScroll;
      reveals.forEach((el) => el.classList.add('is-in'));

      const blob = await done;
      const ext = mime.includes('mp4') ? 'mp4' : 'webm';
      this.triggerDownload(
        URL.createObjectURL(blob),
        `${this.safeName(filename)}-${viewport}.${ext}`,
      );
      return 'video' as const;
    });
  }

  /** Captura el artículo completo (toda la invitación), no solo el viewport. */
  private async captureFullInvite(
    frame: HTMLElement,
    viewport: ExportViewport,
  ): Promise<string> {
    return this.withViewport(frame, viewport, async () => {
      const article = frame.querySelector<HTMLElement>('.ie-invite');
      if (!article) throw new Error('invite_missing');

      const reveals = Array.from(frame.querySelectorAll<HTMLElement>('.ie-reveal'));
      reveals.forEach((el) => el.classList.add('is-in'));

      const prev = {
        maxHeight: frame.style.maxHeight,
        height: frame.style.height,
        overflow: frame.style.overflow,
        scrollTop: frame.scrollTop,
      };

      frame.scrollTop = 0;
      frame.style.maxHeight = 'none';
      frame.style.height = 'auto';
      frame.style.overflow = 'visible';
      await this.wait(80);

      const width = Math.max(article.scrollWidth, frame.clientWidth);
      const height = Math.max(article.scrollHeight, article.offsetHeight);

      try {
        return await toPng(article, {
          width,
          height,
          pixelRatio: 2,
          cacheBust: true,
          backgroundColor: '#111111',
          style: {
            transform: 'none',
            margin: '0',
          },
        });
      } finally {
        frame.style.maxHeight = prev.maxHeight;
        frame.style.height = prev.height;
        frame.style.overflow = prev.overflow;
        frame.scrollTop = prev.scrollTop;
      }
    });
  }

  /** Captura la invitación con el mismo ancho y recorte que tiene en pantalla. */
  private async captureLiveInvite(frame: HTMLElement): Promise<InviteCapture> {
    const article = frame.querySelector<HTMLElement>('.ie-invite');
    if (!article) throw new Error('invite_missing');

    const reveals = Array.from(frame.querySelectorAll<HTMLElement>('.ie-reveal'));
    reveals.forEach((el) => el.classList.add('is-in'));

    const prev = {
      maxHeight: frame.style.maxHeight,
      height: frame.style.height,
      overflow: frame.style.overflow,
      scrollTop: frame.scrollTop,
    };
    const restoreCover = await this.freezeCover(article);

    frame.scrollTop = 0;
    frame.style.maxHeight = 'none';
    frame.style.height = 'auto';
    frame.style.overflow = 'visible';
    await this.wait(80);

    const width = Math.max(1, Math.round(article.getBoundingClientRect().width));
    const height = Math.max(article.scrollHeight, article.offsetHeight);
    const background =
      getComputedStyle(article).backgroundColor ||
      getComputedStyle(frame).backgroundColor ||
      '#111111';
    const links = this.collectLinks(article);

    try {
      const dataUrl = await toPng(article, {
        width,
        height,
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: background,
        style: {
          transform: 'none',
          margin: '0',
        },
      });
      return { dataUrl, width, height, background, links };
    } finally {
      restoreCover();
      frame.style.maxHeight = prev.maxHeight;
      frame.style.height = prev.height;
      frame.style.overflow = prev.overflow;
      frame.scrollTop = prev.scrollTop;
    }
  }

  private async writeLetterPdf(capture: InviteCapture, filename: string): Promise<void> {
    const img = await this.loadImage(capture.dataUrl);
    const { width: pageW, height: pageH } = LETTER_MM;
    const imgH = (pageW * img.naturalHeight) / Math.max(1, img.naturalWidth);
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
    const pages = Math.max(1, Math.ceil(imgH / pageH));
    const alias = 'invite';
    const scale = pageW / Math.max(1, capture.width);
    const [r, g, b] = this.cssColorToRgb(capture.background);

    for (let i = 0; i < pages; i++) {
      if (i > 0) pdf.addPage();
      pdf.setFillColor(r, g, b);
      pdf.rect(0, 0, pageW, pageH, 'F');
      pdf.addImage(capture.dataUrl, 'PNG', 0, -i * pageH, pageW, imgH, alias, 'FAST');
      this.paintPageLinks(pdf, capture.links, scale, i, pageH);
    }
    pdf.save(filename);
  }

  private collectLinks(article: HTMLElement): PdfLinkBox[] {
    const root = article.getBoundingClientRect();
    return Array.from(article.querySelectorAll<HTMLAnchorElement>('a[href]'))
      .map((anchor) => {
        const box = anchor.getBoundingClientRect();
        return {
          href: anchor.href,
          x: box.left - root.left,
          y: box.top - root.top,
          w: box.width,
          h: box.height,
        };
      })
      .filter((link) => link.href && link.w > 1 && link.h > 1);
  }

  private paintPageLinks(
    pdf: jsPDF,
    links: PdfLinkBox[],
    scale: number,
    pageIndex: number,
    pageH: number,
  ): void {
    const pageTop = pageIndex * pageH;
    const pageBottom = pageTop + pageH;
    for (const link of links) {
      const x = link.x * scale;
      const y = link.y * scale;
      const w = link.w * scale;
      const h = link.h * scale;
      const top = Math.max(y, pageTop);
      const bottom = Math.min(y + h, pageBottom);
      if (bottom - top < 0.8) continue;
      pdf.link(x, top - pageTop, w, bottom - top, { url: link.href });
    }
  }

  /** Pinta la portada en un canvas para que html-to-image no desplace el fondo. */
  private async freezeCover(article: HTMLElement): Promise<() => void> {
    const cover = article.querySelector<HTMLElement>('.ie-invite__cover');
    if (!cover) return () => undefined;

    const prev = cover.getAttribute('style');
    const cs = getComputedStyle(cover);
    const imageUrl = this.lastBackgroundUrl(cs.backgroundImage);
    if (!imageUrl) return () => undefined;

    try {
      const img = await this.loadCorsImage(imageUrl);
      const width = Math.max(1, cover.clientWidth);
      const height = Math.max(1, cover.clientHeight);
      const canvas = document.createElement('canvas');
      canvas.width = width * 2;
      canvas.height = height * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) return () => undefined;

      ctx.scale(2, 2);
      ctx.fillStyle = cs.backgroundColor || '#111111';
      ctx.fillRect(0, 0, width, height);

      const size = this.lastCssLayer(cs.backgroundSize);
      const position = this.lastCssLayer(cs.backgroundPosition);
      const drawn = this.backgroundDrawRect(size, position, width, height, img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, drawn.x, drawn.y, drawn.w, drawn.h);
      this.paintCoverOverlay(ctx, cs.backgroundImage, width, height);

      cover.style.backgroundImage = `url(${canvas.toDataURL('image/png')})`;
      cover.style.backgroundSize = '100% 100%';
      cover.style.backgroundPosition = '0 0';
      cover.style.backgroundRepeat = 'no-repeat';
    } catch {
      return () => undefined;
    }

    return () => {
      if (prev == null) cover.removeAttribute('style');
      else cover.setAttribute('style', prev);
    };
  }

  private lastBackgroundUrl(backgroundImage: string): string | null {
    const matches = [...backgroundImage.matchAll(/url\((['"]?)(.*?)\1\)/g)];
    const raw = matches.at(-1)?.[2]?.trim();
    return raw || null;
  }

  private lastCssLayer(value: string): string {
    const layers = value.split(',').map((part) => part.trim()).filter(Boolean);
    return layers.at(-1) || value;
  }

  private backgroundDrawRect(
    size: string,
    position: string,
    boxW: number,
    boxH: number,
    natW: number,
    natH: number,
  ): { x: number; y: number; w: number; h: number } {
    const tokens = size.split(/\s+/);
    const ratio = natH / Math.max(1, natW);
    let drawW = boxW;
    let drawH = boxW * ratio;

    if (tokens[0]?.endsWith('%')) {
      drawW = (parseFloat(tokens[0]) / 100) * boxW;
      drawH = tokens[1] && tokens[1] !== 'auto' && tokens[1].endsWith('%')
        ? (parseFloat(tokens[1]) / 100) * boxH
        : drawW * ratio;
    } else if (tokens[0] === 'cover' || tokens[0] === 'contain') {
      const scale = tokens[0] === 'cover'
        ? Math.max(boxW / natW, boxH / natH)
        : Math.min(boxW / natW, boxH / natH);
      drawW = natW * scale;
      drawH = natH * scale;
    }

    const [posX, posY] = this.parseBackgroundPosition(position);
    return {
      x: (boxW - drawW) * posX,
      y: (boxH - drawH) * posY,
      w: drawW,
      h: drawH,
    };
  }

  private parseBackgroundPosition(position: string): [number, number] {
    const tokens = position.split(/\s+/);
    const toRatio = (token: string | undefined, fallback: number) => {
      if (!token) return fallback;
      if (token.endsWith('%')) return parseFloat(token) / 100;
      if (token === 'left' || token === 'top') return 0;
      if (token === 'center') return 0.5;
      if (token === 'right' || token === 'bottom') return 1;
      return fallback;
    };
    return [toRatio(tokens[0], 0.5), toRatio(tokens[1], 0.5)];
  }

  private paintCoverOverlay(
    ctx: CanvasRenderingContext2D,
    backgroundImage: string,
    width: number,
    height: number,
  ): void {
    const stops = [...backgroundImage.matchAll(/rgba?\(([^)]+)\)/g)].map((match) => match[1]);
    if (!stops.length) return;
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    stops.forEach((stop, index) => {
      gradient.addColorStop(stops.length === 1 ? 0 : index / (stops.length - 1), `rgba(${stop})`);
    });
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  private cssColorToRgb(color: string): [number, number, number] {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return [17, 17, 17];
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  }

  private loadCorsImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image_load_failed'));
      img.src = src;
    });
  }

  private async withViewport<T>(
    frame: HTMLElement,
    viewport: ExportViewport,
    fn: () => Promise<T>,
  ): Promise<T> {
    const shell = frame.closest('.ip__shell') as HTMLElement | null;
    const width = EXPORT_VIEWPORTS[viewport].width;
    const prevFrame = {
      width: frame.style.width,
      maxWidth: frame.style.maxWidth,
    };
    const prevShell = shell
      ? { width: shell.style.width, maxWidth: shell.style.maxWidth }
      : null;

    frame.style.width = `${width}px`;
    frame.style.maxWidth = `${width}px`;
    if (shell) {
      shell.style.width = `${width}px`;
      shell.style.maxWidth = `${width}px`;
    }
    frame.dataset['exportVp'] = viewport;
    await this.wait(100);

    try {
      return await fn();
    } finally {
      frame.style.width = prevFrame.width;
      frame.style.maxWidth = prevFrame.maxWidth;
      if (shell && prevShell) {
        shell.style.width = prevShell.width;
        shell.style.maxWidth = prevShell.maxWidth;
      }
      delete frame.dataset['exportVp'];
    }
  }

  private syncReveals(frame: HTMLElement): void {
    const rootTop = frame.scrollTop;
    const rootBottom = rootTop + frame.clientHeight;
    frame.querySelectorAll<HTMLElement>('.ie-reveal').forEach((el) => {
      const top = el.offsetTop;
      const bottom = top + el.offsetHeight;
      const visible = bottom > rootTop + 24 && top < rootBottom - 24;
      el.classList.toggle('is-in', visible);
    });
  }

  private pickMime(): string | null {
    const candidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4',
    ];
    for (const type of candidates) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return null;
  }

  private loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image_load_failed'));
      img.src = src;
    });
  }

  private triggerDownload(href: string, name: string): void {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (href.startsWith('blob:')) {
      setTimeout(() => URL.revokeObjectURL(href), 2_000);
    }
  }

  private safeName(name: string): string {
    return (
      (name || 'invitacion')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48) || 'invitacion'
    );
  }

  private wait(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }
}
