import { Component, ElementRef, OnDestroy, afterNextRender, signal, viewChild } from '@angular/core';
import { whatsappLink } from '../../../core/data/site.data';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-chrome',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './chrome.component.html',
})
export class ChromeComponent implements OnDestroy {
  private readonly regalo = viewChild<ElementRef<HTMLDialogElement>>('regalo');
  readonly promoVisible = signal(false);
  readonly promoIn = signal(false);
  readonly promoShake = signal(false);
  readonly giftSent = signal(false);
  readonly giftError = signal(false);
  readonly giftWhatsapp = signal(whatsappLink('Hola Héctor, quiero el mapa de marca.'));
  readonly floatHref = whatsappLink('Hola Héctor, vengo de tu web.');
  readonly promoHref = whatsappLink('Hola Héctor, quiero apartar mi lugar en el taller.');

  private promoObserver?: IntersectionObserver;
  private hideTimer?: ReturnType<typeof setTimeout>;
  private readonly onMouseOut = (event: MouseEvent) => {
    if (event.clientY > 0 || event.relatedTarget || event.buttons) return;
    this.openGift();
  };

  constructor() {
    afterNextRender(() => {
      if (sessionStorage.getItem('hnr-promo-cerrada') !== '1') this.watchPromo();
      document.addEventListener('mouseout', this.onMouseOut);
    });
  }

  ngOnDestroy(): void {
    this.promoObserver?.disconnect();
    document.removeEventListener('mouseout', this.onMouseOut);
    if (this.hideTimer) clearTimeout(this.hideTimer);
  }

  closePromo(): void {
    this.promoIn.set(false);
    sessionStorage.setItem('hnr-promo-cerrada', '1');
    this.hideTimer = setTimeout(() => this.promoVisible.set(false), 500);
  }

  closeGift(): void {
    this.regalo()?.nativeElement.close();
  }

  onGiftBackdrop(event: MouseEvent): void {
    if (event.target === this.regalo()?.nativeElement) this.closeGift();
  }

  submitGift(event: Event): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const email = String(new FormData(form).get('email') ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      this.giftError.set(true);
      return;
    }
    this.giftError.set(false);
    this.giftWhatsapp.set(whatsappLink(`Hola Héctor, quiero el mapa de marca. Mi correo es ${email}.`));
    this.giftSent.set(true);
  }

  private openGift(): void {
    const dialog = this.regalo()?.nativeElement;
    if (!dialog || dialog.open || sessionStorage.getItem('hnr-regalo-visto') === '1') return;
    sessionStorage.setItem('hnr-regalo-visto', '1');
    dialog.showModal();
  }

  private watchPromo(): void {
    const anchor = document.getElementById('metodo');
    if (!anchor) return;
    this.promoObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const passed = entry.boundingClientRect.top < 0;
        if (entry.isIntersecting || passed) this.showPromo();
        else this.hidePromo();
      });
    }, { rootMargin: '0px 0px -25% 0px' });
    this.promoObserver.observe(anchor);
  }

  private showPromo(): void {
    if (this.promoIn()) return;
    this.promoVisible.set(true);
    requestAnimationFrame(() => {
      this.promoIn.set(true);
      this.promoShake.set(true);
      setTimeout(() => this.promoShake.set(false), 2600);
    });
  }

  private hidePromo(): void {
    this.promoIn.set(false);
    this.promoShake.set(false);
    this.hideTimer = setTimeout(() => {
      if (!this.promoIn()) this.promoVisible.set(false);
    }, 500);
  }
}
