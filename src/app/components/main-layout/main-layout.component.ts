import { Component, HostBinding } from '@angular/core';
import { Router } from '@angular/router';
import { CommonService } from '../../services/common.service';

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.css', '../../shared/public-featured/public-channel-branding.css', '../../shared/public-featured/public-social-branding.css']
})
export class MainLayoutComponent {
  constructor(private router: Router, private common: CommonService) {}

  @HostBinding('class.events-public-shell')
  get isPublicEventsPage(): boolean {
    const url = this.router.url.split(/[?#]/)[0];
    return url === '/aboutus' || url === '/contact' || url.startsWith('/contact/') || url === '/community' || url.startsWith('/community/') || url.startsWith('/checkout/payment/') || url === '/event' || url.startsWith('/event/') || url === '/campaign' || url === '/raffle' || url.startsWith('/raffle/') || url === '/auction' || url.startsWith('/auction/') || url === '/class' || url.startsWith('/class/') || url === '/shop' || url.startsWith('/shop/');
  }

  private layout(key: string, choices: string[]): string {
    const value = this.common.campaignData?.personalization_settings?.[key];
    return !this.embedded && choices.includes(value) ? value : 'Default';
  }

  @HostBinding('attr.data-content-layout')
  get contentLayout(): string { return this.layout('selected_content_layout', ['Default', 'Right-Split', 'Left-Split', 'Hero']); }

  @HostBinding('attr.data-page-layout')
  get pageLayout(): string { return this.layout('selected_page_layout', ['Default', 'Single Board', 'Center Board', 'Right Board']); }

  @HostBinding('attr.data-brand-theme')
  get hasBrandTheme(): string | null { return Object.keys(this.personalizationStyle).length ? '' : null; }

  @HostBinding('style')
  get personalizationStyle(): Record<string, string> {
    const theme = this.common.campaignData?.personalization_settings?.selected_theme || this.common.campaignData?.brand_theme;
    const styles: Record<string, string> = {};
    for (const key of ['header_background_color', 'header_text_color', 'accent_background_color', 'active_button_background_color', 'active_button_text_color', 'inactive_button_text_color', 'social_media_button_background_color', 'footer_background_color', 'footer_text_color']) {
      const color = typeof theme?.[key] === 'string' ? theme[key].trim() : '';
      // Persisted themes use hex colors. Do not interpolate arbitrary CSS.
      if (typeof color === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) styles['--personal-' + key.replace(/_/g, '-')] = color;
    }
    if (!styles['--personal-header-background-color']) return styles;
    // Keep accent text readable for light custom banners and solid button labels
    // readable for dark banners. Alpha hex colors are composited over white.
    let hex = (styles['--personal-header-background-color'] || '#6132a6').slice(1);
    if (hex.length <= 4) hex = hex.split('').map(c => c + c).join('');
    const alpha = hex.length === 8 ? parseInt(hex.slice(6), 16) / 255 : 1;
    const rgb = [0, 2, 4].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * alpha + 255 * (1 - alpha)));
    const luminance = (values: number[]) => values.map(v => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const encode = (values: number[]) => '#' + values.map(v => v.toString(16).padStart(2, '0')).join('');
    const lightness = luminance(rgb);
    styles['--ga-banner-brand'] = encode(rgb);
    styles['--ga-banner-on-brand'] = (lightness + 0.05) / 0.05 > 1.05 / (lightness + 0.05) ? '#000000' : '#ffffff';
    let ink = rgb.slice();
    // Check the strongest shared pale fill (11%) as well as white surfaces.
    const surfaceLightness = luminance(rgb.map(v => 255 * 0.89 + v * 0.11));
    while ((surfaceLightness + 0.05) / (luminance(ink) + 0.05) < 4.5) ink = ink.map(v => Math.floor(v * 0.95));
    styles['--ga-banner-ink'] = encode(ink);
    return styles;
  }

  get useEventsFooter(): boolean { return true; }

  get embedded(): boolean { return this.router.parseUrl(this.router.url).queryParams['embedded'] === '1'; }
}
