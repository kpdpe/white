import { footerColors, isPlaceholderColumn } from './footer-presentation';
import { Component, HostBinding } from '@angular/core';
import { CommonService } from '../../services/common.service';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';

/** Angular 15 adapter of Web2.0's public footer. Links belong to the website, not tenant routes. */
@Component({
  selector: 'app-events-public-footer', standalone: true, imports: [CommonModule],
  templateUrl: './events-public-footer.component.html', styleUrls: ['./events-public-footer.component.css']
})
export class EventsPublicFooterComponent {
  constructor(private common: CommonService) {}
  get layout(): string {
    const value = this.common.campaignData?.personalization_settings?.selected_footer_layout;
    return ['Mega', 'Call To Action', 'Hybrid'].includes(value) ? value : 'Default';
  }
  private get theme(): any {
    return this.common.campaignData?.personalization_settings?.selected_theme || this.common.campaignData?.brand_theme;
  }
  @HostBinding('style.--public-footer-background')
  get footerBackground(): string { return footerColors(this.theme).background; }
  @HostBinding('style.--public-footer-text')
  get footerText(): string { return footerColors(this.theme).text; }
  get hasConfiguredColumns(): boolean {
    const columns = this.common.campaignData?.personalization_settings?.footer_columns;
    return this.layout !== 'Default' && !!columns && typeof columns === 'object'
      && Object.values(columns).some(column => column && typeof column === 'object');
  }
  get customColumns(): any[] {
    const columns = this.common.campaignData?.personalization_settings?.footer_columns;
    return this.layout !== 'Default' && columns && typeof columns === 'object'
      ? Object.values(columns).filter((column: any) => column && typeof column === 'object' && !isPlaceholderColumn(column)).map((column: any) => ({ ...column, items: Array.isArray(column.items) ? column.items.filter((item: any) => item && typeof item === 'object') : [] })) : [];
  }
  footerLink(value: unknown): string | null {
    if (typeof value !== 'string' || !value.trim()) return null;
    const link = value.trim();
    if (/^(https?:|mailto:|tel:|sms:)/i.test(link)) return link;
    if (/^[a-z][a-z0-9+.-]*:/i.test(link) || /[\\\s]/.test(link)) return null;
    return 'https://' + link;
  }
  readonly website = 'https://' + environment.website_domain + '.com';
  readonly year = new Date().getFullYear();
  readonly groups = [
    { heading: 'Platform', items: [['Home', '/home'], ['Platform', '/solutions'], ['Pricing', '/pricing'], ['Start Free', '/register'], ['Login', '/login']] },
    { heading: 'Company', items: [['Partners', '/partners'], ['Resources', '/resources'], ['Nonprofit Spotlight', '/nonprofit-spotlight'], ['Testimonials', '/testimonials'], ['About Us', '/about'], ['Contact', '/contact']] },
    { heading: 'Resources', items: [['Published Articles', '/articles'], ['Blog', '/blog'], ['Newsletters', '/newsletters'], ['Guides', '/guides']] },
    { heading: 'Legal', items: [['Privacy Policy', '/privacy-policy'], ['Data Deletion Policy', '/data-deletion-policy'], ['Terms and Conditions', '/termsofservice']] }
  ];
  // Only publish verified company destinations; pending profiles remain hidden.
  readonly socials: { name: string; icon: string; url: string | null }[] = [
    { name: 'Facebook', icon: 'facebook', url: 'https://www.facebook.com/people/gogiveanywherecom/61551488106306/' },
    { name: 'X', icon: 'twitter-x', url: 'https://x.com/GoGiveAnywhere' },
    { name: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/company/giveanywhere' },
    { name: 'Instagram', icon: 'instagram', url: 'https://www.instagram.com/gogiveanywhere/' },
    { name: 'Threads', icon: 'threads', url: null },
    { name: 'Nextdoor', icon: '', url: null },
    { name: 'TikTok', icon: 'tiktok', url: null },
    { name: 'WhatsApp', icon: 'whatsapp', url: null }
  ];
  get linkedSocials() { return this.socials.filter(social => !!social.url); }
}
