import { Component } from '@angular/core';
import { FAQS } from '../../core/data/site.data';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [RevealDirective],
  templateUrl: './faq.component.html',
})
export class FaqComponent {
  readonly faqs = FAQS;
}
