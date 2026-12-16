import { Injectable } from '@angular/core';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export type ExportBusy = 'png' | 'pdf' | 'video' | null;
export type ExportViewport = 'mobile' | 'tablet' | 'desktop';

export const EXPORT_VIEWPORTS: Record<
  ExportViewport,
  { label: string; width: number; pageWidth: number }
> = {
  mobile: { label: 'Móvil', width: 390, pageWidth: 390 },
  tablet: { label: 'Tablet', width: 768, pageWidth: 560 },
  desktop: { label: 'Computadora', width: 1100, pageWidth: 720 },
};

const PUBLIC_SITE = 'https://hectornr.netlify.app';

@Injectable({ providedIn: 'root' })
export class InvitationExportService {
  publicSiteUrl(slug: string): string {
    return `${PUBLIC_SITE}/i/${encodeURIComponent(slug)}`;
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

  async downloadPdf(
    frame: HTMLElement,
    filename: string,
    viewport: ExportViewport | 'all' = 'mobile',
  ): Promise<void> {
    const targets = viewport === 'all' ? (['mobile', 'tablet', 'desktop'] as ExportViewport[]) : [viewport];
    for (const vp of targets) {
      const dataUrl = await this.captureFullInvite(frame, vp);
      await this.writePdf(dataUrl, `${this.safeName(filename)}-${vp}.pdf`, vp);
      await this.wait(120);
    }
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

  private async writePdf(
    dataUrl: string,
    filename: string,
    viewport: ExportViewport,
  ): Promise<void> {
    const img = await this.loadImage(dataUrl);
    const pageW = EXPORT_VIEWPORTS[viewport].pageWidth;
    const imgH = (pageW * img.naturalHeight) / img.naturalWidth;
    const maxPageH = 1400;

    if (imgH <= maxPageH) {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [pageW, Math.max(640, Math.round(imgH))],
        hotfixes: ['px_scaling'],
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, pageW, imgH);
      pdf.save(filename);
      return;
    }

    // Multipágina: no pierde secciones largas
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'px',
      format: [pageW, maxPageH],
      hotfixes: ['px_scaling'],
    });
    const pages = Math.ceil(imgH / maxPageH);
    for (let i = 0; i < pages; i++) {
      if (i > 0) pdf.addPage([pageW, maxPageH], 'portrait');
      const y = -i * maxPageH;
      pdf.addImage(dataUrl, 'PNG', 0, y, pageW, imgH);
    }
    pdf.save(filename);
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
