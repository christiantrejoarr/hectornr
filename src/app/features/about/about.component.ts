import { Component } from '@angular/core';
import { CifrasGridDirective, CountUpDirective } from '../../shared/directives/count-up.directive';
import { IlluminateDirective } from '../../shared/directives/illuminate.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RevealDirective, CountUpDirective, CifrasGridDirective, IlluminateDirective],
  templateUrl: './about.component.html',
})
export class AboutComponent {}
