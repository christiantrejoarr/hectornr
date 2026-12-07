import { Component } from '@angular/core';
import { whatsappLink } from '../../core/data/site.data';
import { ButtonComponent } from '../../shared/components/button/button.component';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [ButtonComponent],
  templateUrl: './contact.component.html',
})
export class ContactComponent {
  readonly callHref = whatsappLink('Hola Héctor, quiero agendar una llamada de 20 minutos.');
}
