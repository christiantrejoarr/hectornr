import { Injectable } from '@angular/core';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export type ExportBusy = 'png' | 'pdf' | 'video' | null;

@Injectable({ providedIn: 'root' })
export class InvitationExportService {
  /** Copia el link público al portapapeles (o Web Share). */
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

  /** PNG de la tarjeta visible (viewport del frame). */
  async downloadPng(frame: HTMLElement, filename: string): Promise<void> {
    const dataUrl = await this.snapshot(frame, true);
    this.triggerDownload(dataUrl, `${this.safeName(filename)}.png`);
  }

  /** PDF vertical tipo móvil con la captura de la tarjeta. */
  async downloadPdf(frame: HTMLElement, filename: string): Promise<void> {
    const dataUrl = await this.snapshot(frame, true);
    const img = await this.loadImage(dataUrl);
    const pageW = 390;
    const pageH = Math.max(640, Math.round((pageW * img.naturalHeight) / img.naturalWidth));
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'px',
      format: [pageW, pageH],
      hotfixes: ['px_scaling'],
    });
    pdf.addImage(dataUrl, 'PNG', 0, 0, pageW, pageH);
    pdf.save(`${this.safeName(filename)}.pdf`);
  }

  /**
   * Graba un WebM haciendo scroll por la tarjeta (anima reveals).
   * Fallback: si MediaRecorder no está, descarga PNG.
   */
  async downloadVideo(frame: HTMLElement, filename: string): Promise<'video' | 'png-fallback'> {
    if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement === 'undefined') {
      await this.downloadPng(frame, filename);
      return 'png-fallback';
    }

    const w = Math.max(1, Math.round(frame.clientWidth));
    const h = Math.max(1, Math.round(frame.clientHeight));
    const canvas = document.createElement('canvas');
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      await this.downloadPng(frame, filename);
      return 'png-fallback';
    }

    const mime = this.pickMime();
    if (!mime) {
      await this.downloadPng(frame, filename);
      return 'png-fallback';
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
      const t = i / steps;
      frame.scrollTop = maxScroll * t;
      this.syncReveals(frame);
      const shot = await this.snapshot(frame, false);
      const img = await this.loadImage(shot);
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      await this.wait(90);
    }

    // Hold final frame
    await this.wait(400);
    recorder.stop();
    stream.getTracks().forEach((tr) => tr.stop());

    frame.scrollTop = prevScroll;
    reveals.forEach((el) => el.classList.add('is-in'));

    const blob = await done;
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    this.triggerDownload(URL.createObjectURL(blob), `${this.safeName(filename)}.${ext}`);
    return 'video';
  }

  private async snapshot(frame: HTMLElement, forceReveal: boolean): Promise<string> {
    const reveals = Array.from(frame.querySelectorAll<HTMLElement>('.ie-reveal'));
    if (forceReveal) {
      reveals.forEach((el) => el.classList.add('is-in'));
      await this.wait(60);
    }
    return toPng(frame, {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: '#111111',
      filter: (node) => {
        if (!(node instanceof HTMLElement)) return true;
        return !node.classList.contains('ip__actions');
      },
    });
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
