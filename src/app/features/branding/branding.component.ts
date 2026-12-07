import { Component } from '@angular/core';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-branding',
  standalone: true,
  imports: [RevealDirective],
  templateUrl: './branding.component.html',
})
export class BrandingComponent {}
