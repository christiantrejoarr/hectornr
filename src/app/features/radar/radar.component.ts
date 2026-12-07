import { Component, computed, inject, signal } from '@angular/core';
import { RadarNetwork, RadarService } from '../../core/services/radar.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-radar',
  standalone: true,
  imports: [IconComponent, RevealDirective],
  templateUrl: './radar.component.html',
})
export class RadarComponent {
  readonly radar = inject(RadarService);
  readonly screen = signal<'choose' | 'profile'>('choose');
  readonly network = signal<RadarNetwork | null>(null);
  readonly handle = signal('');
  readonly error = signal(false);

  readonly hasHandle = computed(() => this.handle().trim().replace(/^@+/, '').length > 0);
  readonly who = computed(() => {
    const clean = this.handle().trim().replace(/^@+/, '');
    return clean ? `Analizando @${clean}` : 'Analizando tu marca';
  });

  pick(network: RadarNetwork): void {
    this.network.set(network);
    this.handle.set('');
    this.error.set(false);
    this.screen.set('profile');
  }

  back(): void {
    this.screen.set('choose');
    this.handle.set('');
    this.error.set(false);
    this.radar.reset();
  }

  onHandle(event: Event): void {
    this.handle.set((event.target as HTMLInputElement).value);
    this.error.set(false);
  }

  submitProfile(event: Event): void {
    event.preventDefault();
    const network = this.network();
    const clean = this.handle().trim().replace(/^@+/, '');
    if (!network || network === 'marca' || !clean) {
      this.error.set(true);
      return;
    }
    this.radar.analyze({ network, handle: clean });
  }

  submitBrand(event: Event): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const answers = Object.fromEntries([...data.entries()].map(([key, value]) => [key, String(value)]));
    this.radar.analyze({ network: 'marca', answers });
  }

  again(): void {
    this.back();
  }
}
