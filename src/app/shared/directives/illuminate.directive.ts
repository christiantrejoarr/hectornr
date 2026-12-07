import { Directive, ElementRef, afterNextRender, inject } from '@angular/core';

/** Parte el párrafo en palabras para la animación de lectura del sitio original. */
@Directive({
  selector: '.iluminar',
  standalone: true,
})
export class IlluminateDirective {
  private readonly el = inject(ElementRef<HTMLElement>);

  constructor() {
    afterNextRender(() => {
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce || !CSS.supports('animation-timeline: view()')) return;
      const count = { n: 0 };
      this.split(this.el.nativeElement, count);
      this.el.nativeElement.style.setProperty('--n', String(Math.max(count.n - 1, 1)));
    });
  }

  private split(node: Node, count: { n: number }): void {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        this.split(child, count);
        return;
      }
      if (child.nodeType !== Node.TEXT_NODE || !child.textContent) return;
      const fragment = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach((piece) => {
        if (!piece) return;
        if (!piece.trim()) {
          fragment.append(piece);
          return;
        }
        const word = document.createElement('span');
        word.className = 'pal';
        word.style.setProperty('--i', String(count.n++));
        word.textContent = piece;
        fragment.append(word);
      });
      child.replaceWith(fragment);
    });
  }
}
