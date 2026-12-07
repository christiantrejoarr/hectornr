import { Component } from '@angular/core';
import { PROGRAMS } from '../../core/data/site.data';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-programs',
  standalone: true,
  imports: [RevealDirective],
  templateUrl: './programs.component.html',
})
export class ProgramsComponent {
  readonly programs = PROGRAMS;
}
