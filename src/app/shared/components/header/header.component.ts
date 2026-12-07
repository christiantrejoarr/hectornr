import { Component, ElementRef, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { NAV_LINKS, whatsappLink } from '../../../core/data/site.data';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [ButtonComponent],
  templateUrl: './header.component.html',
})
export class HeaderComponent implements OnInit, OnDestroy {
  readonly links = NAV_LINKS;
  readonly talkHref = whatsappLink('Hola Héctor, vengo de tu web y quiero platicar contigo.');
  readonly stuck = signal(false);
  private readonly menu = viewChild<ElementRef<HTMLDialogElement>>('menu');
  private readonly onScroll = () => this.stuck.set(window.scrollY > 40);

  ngOnInit(): void {
    this.onScroll();
    window.addEventListener('scroll', this.onScroll, { passive: true });
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.onScroll);
  }

  openMenu(): void {
    this.menu()?.nativeElement.showModal();
  }

  closeMenu(): void {
    this.menu()?.nativeElement.close();
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === this.menu()?.nativeElement) this.closeMenu();
  }
}
