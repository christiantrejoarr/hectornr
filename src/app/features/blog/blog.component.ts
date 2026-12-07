import { Component } from '@angular/core';
import { RevealDirective } from '../../shared/directives/reveal.directive';

@Component({
  selector: 'app-blog',
  standalone: true,
  imports: [RevealDirective],
  templateUrl: './blog.component.html',
})
export class BlogComponent {}
