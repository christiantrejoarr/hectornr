import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-button',
  standalone: true,
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss',
})
export class ButtonComponent {
  readonly variant = input<'azul' | 'linea' | 'whatsapp'>('azul');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly block = input(false);
  readonly href = input<string | null>(null);
  readonly external = input(false);
  readonly disabled = input(false);

  readonly classes = computed(() => {
    const variantClass = {
      azul: 'btn--azul',
      linea: 'btn--linea',
      whatsapp: 'btn--whatsapp',
    }[this.variant()];
    const sizeClass = this.size() === 'lg' ? 'btn--lg' : this.size() === 'sm' ? 'btn--sm' : '';
    return ['btn', variantClass, sizeClass, this.block() ? 'btn--block' : ''].filter(Boolean).join(' ');
  });
}
