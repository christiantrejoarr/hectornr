import { Component } from '@angular/core';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { LocalBusinessComponent } from '../local-business/local-business.component';

@Component({
  selector: 'app-agency',
  standalone: true,
  imports: [RevealDirective, LocalBusinessComponent],
  templateUrl: './agency.component.html',
})
export class AgencyComponent {}
