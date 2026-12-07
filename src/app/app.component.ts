import { Component } from '@angular/core';
import { AboutComponent } from './features/about/about.component';
import { AgencyComponent } from './features/agency/agency.component';
import { BlogComponent } from './features/blog/blog.component';
import { BrandingComponent } from './features/branding/branding.component';
import { ContactComponent } from './features/contact/contact.component';
import { FaqComponent } from './features/faq/faq.component';
import { HeroComponent } from './features/hero/hero.component';
import { ProblemsComponent } from './features/problems/problems.component';
import { ProgramsComponent } from './features/programs/programs.component';
import { RadarComponent } from './features/radar/radar.component';
import { ChromeComponent } from './shared/components/chrome/chrome.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { HeaderComponent } from './shared/components/header/header.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    HeaderComponent,
    HeroComponent,
    AboutComponent,
    ProblemsComponent,
    RadarComponent,
    BrandingComponent,
    ProgramsComponent,
    AgencyComponent,
    BlogComponent,
    FaqComponent,
    ContactComponent,
    FooterComponent,
    ChromeComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {}
