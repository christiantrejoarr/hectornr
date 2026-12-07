import { Directive, ElementRef, OnDestroy, afterNextRender, inject } from '@angular/core';

@Directive({
  selector: '[data-cifra]',
  standalone: true,
})
export class CountUpDirective implements OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private observer?: IntersectionObserver;

  constructor() {
    afterNextRender(() => {
      const node = this.el.nativeElement;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce || !('IntersectionObserver' in window)) return;

      this.observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.animate(node);
        this.observer?.disconnect();
      }, { threshold: 0.55, rootMargin: '0px 0px -12% 0px' });
      this.observer.observe(node);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  private animate(node: HTMLElement): void {
    const end = Number(node.dataset['cifra']);
    const start = Number(node.dataset['desde'] ?? 0);
    const suffix = node.dataset['sufijo'] || '';
    if (!Number.isFinite(end) || !Number.isFinite(start)) return;

    const duration = 1700;
    const began = performance.now();
    const ease = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
    node.textContent = String(start);

    const step = (now: number) => {
      const t = Math.min((now - began) / duration, 1);
      if (t === 1) {
        node.textContent = `${end}${suffix}`;
        return;
      }
      node.textContent = String(Math.round(start + (end - start) * ease(t)));
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

@Directive({
  selector: 'ol.cifras',
  standalone: true,
})
export class CifrasGridDirective implements OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private observer?: IntersectionObserver;

  constructor() {
    afterNextRender(() => {
      const node = this.el.nativeElement;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce || !('IntersectionObserver' in window)) return;
      node.classList.add('anim');
      this.observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          node.classList.add('is-in');
          this.observer?.unobserve(node);
        });
      }, { threshold: 0.55, rootMargin: '0px 0px -12% 0px' });
      this.observer.observe(node);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
