import { Component } from '@angular/core';
import { AboutComponent } from '../about/about.component';
import { AgencyComponent } from '../agency/agency.component';
import { BlogComponent } from '../blog/blog.component';
import { BrandingComponent } from '../branding/branding.component';
import { ContactComponent } from '../contact/contact.component';
import { FaqComponent } from '../faq/faq.component';
import { HeroComponent } from '../hero/hero.component';
import { ProblemsComponent } from '../problems/problems.component';
import { ProgramsComponent } from '../programs/programs.component';
import { RadarComponent } from '../radar/radar.component';
import { ChromeComponent } from '../../shared/components/chrome/chrome.component';
import { FooterComponent } from '../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../shared/components/header/header.component';

@Component({
  selector: 'app-landing',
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
  templateUrl: './landing.component.html',
})
export class LandingComponent {}
