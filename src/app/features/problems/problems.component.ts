import { Component, ElementRef, OnDestroy, afterNextRender, inject } from '@angular/core';
import { PROBLEMS } from '../../core/data/site.data';
import { CardComponent } from '../../shared/components/card/card.component';

@Component({
  selector: 'app-problems',
  standalone: true,
  imports: [CardComponent],
  templateUrl: './problems.component.html',
})
export class ProblemsComponent implements OnDestroy {
  readonly problems = PROBLEMS;
  private readonly host = inject(ElementRef<HTMLElement>);
  private observer?: IntersectionObserver;

  constructor() {
    afterNextRender(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const last = this.host.nativeElement.querySelector('.senal:last-child');
      const cta = this.host.nativeElement.querySelector('.signals__despues .btn');
      if (!last || !cta) return;
      this.observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => cta.classList.toggle('vibra', entry.isIntersecting));
      }, { threshold: 1, rootMargin: '-18% 0px -18% 0px' });
      this.observer.observe(last);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
