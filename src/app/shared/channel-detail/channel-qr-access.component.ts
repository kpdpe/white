import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Input, Inject, PLATFORM_ID, OnChanges, OnDestroy } from '@angular/core';

/** Reuses supplied QR assets, or encodes the exact public share URL when opted in. */
@Component({
  selector: 'app-channel-qr-access', standalone: true, imports: [CommonModule],
  template: `<div class="qr-access" [class.generated]="generate"><a *ngIf="qrImage" [href]="url" [attr.aria-label]="heading"><img [src]="qrImage" [alt]="heading + ' QR code'" width="128" height="128"></a><div><h3>{{qrImage ? heading : openLabel}}</h3><p>{{qrImage ? (description || 'Open the page on your phone.') : 'Explore details and available options.'}}</p><p *ngIf="reassurance"><i class="bi bi-shield-check" aria-hidden="true"></i> {{reassurance}}</p><a [href]="url">{{openLabel}} <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i></a></div></div>`,
  styles: ['.qr-access{display:flex;align-items:center;flex-wrap:wrap;gap:16px;padding-bottom:16px;margin-bottom:16px;border-bottom:1px solid;border-color:inherit}.qr-access.generated img{width:144px;border:1px solid var(--ga-brand-primary);border-radius:5px}.qr-access>div{flex:1;min-width:140px}img{object-fit:contain;max-width:100%;height:auto}h3{font-size:22px;font-weight:700;color:inherit;margin:0 0 8px}p{font-size:14px;margin:0 0 8px}a{color:inherit;text-decoration:underline}a:focus-visible{outline:3px solid currentColor;outline-offset:3px}']
})
export class ChannelQrAccessComponent implements OnChanges, OnDestroy {
  @Input() generate = false;
  generatedImage = '';
  private revision = 0;
  constructor(@Inject(PLATFORM_ID) private platform: object) {}
  get qrImage() { return this.generate ? this.generatedImage : this.imageUrl; }
  async ngOnChanges(): Promise<void> {
    const revision = ++this.revision;
    this.generatedImage = '';
    if (!this.generate || !this.url || !isPlatformBrowser(this.platform)) return;
    try {
      const qr = await import('qrcode');
      const image = await qr.toDataURL(this.url, {width: 320, margin: 4, errorCorrectionLevel: 'M'});
      if (revision === this.revision) this.generatedImage = image;
    } catch { /* Keep the existing public link usable if QR rendering is unavailable. */ }
  }
  ngOnDestroy(): void { ++this.revision; }
  @Input() description = '';
  @Input() reassurance = '';
  @Input() heading = '';
  @Input() openLabel = 'Open page';
  @Input() imageUrl = '';
  @Input() url = '';
}
