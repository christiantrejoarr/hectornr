import { Component } from '@angular/core';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-local-business',
  standalone: true,
  imports: [RevealDirective],
  templateUrl: './local-business.component.html',
})
export class LocalBusinessComponent {}
