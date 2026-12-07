import { Component, input } from '@angular/core';

@Component({
  selector: 'app-icon',
  standalone: true,
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.scss',
})
export class IconComponent {
  readonly name = input.required<'instagram' | 'linkedin' | 'facebook' | 'whatsapp'>();
  readonly size = input(24);
}
