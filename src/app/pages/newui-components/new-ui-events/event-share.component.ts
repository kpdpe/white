import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { CommonService } from '../../../services/common.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-event-share',
  templateUrl: './event-share.component.html',
  styleUrls: ['./event-share.component.css', '../../../shared/public-featured/public-featured-share.css']
})
export class EventShareComponent {
  @Input() event: any;
  @Input() queryParams: any = {};
  @Input() featured = false;
  @Input() fullRow = false;
  @Input() shareLabel = 'Event';
  expanded = false;
  message = '';
  readonly providers = [
    { name: 'Facebook', icon: 'facebook' }, { name: 'Instagram', icon: 'instagram' },
    { name: 'Threads', icon: 'threads' }, { name: 'X', icon: 'twitter-x' },
    { name: 'WhatsApp', icon: 'whatsapp' }, { name: 'Email', icon: 'envelope-fill' },
    { name: 'TikTok', icon: 'tiktok' }, { name: 'Nextdoor', icon: '' }
  ];

  constructor(private common: CommonService, private router: Router) {}

  get url(): string {
    const path = this.router.serializeUrl(this.router.createUrlTree(['/event', this.event.event_id], {
      queryParams: this.queryParams
    }));
    return this.common.getTinyUrl(this.event?.tiny_url_code, environment.domain_url + path);
  }

  get likeUrl(): string {
    return 'https://www.facebook.com/plugins/like.php?href=' + encodeURIComponent(this.url) +
      '&width=108&layout=button_count&action=like&size=large&share=false&height=30&appId=818089353281779';
  }

  private open(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async copyLink(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(this.url);
      this.message = this.shareLabel + ' link copied.';
      return true;
    } catch {
      await Swal.fire({ title: 'Copy ' + this.shareLabel.toLowerCase() + ' link', input: 'text', inputValue: this.url,
        inputAttributes: { readonly: 'true', 'aria-label': this.shareLabel + ' link' },
        text: 'Select and copy this link.', confirmButtonText: 'Done' });
      return false;
    }
  }

  async share(provider: string): Promise<void> {
    const url = encodeURIComponent(this.url);
    const title = encodeURIComponent(this.event.name || '');
    const body = encodeURIComponent((this.event.description || '') + '\n\nTap the link - ' + this.url);
    switch (provider) {
      case 'Facebook': this.open('https://www.facebook.com/sharer/sharer.php?u=' + url); return;
      case 'X': this.open('https://twitter.com/intent/tweet?text=' + title + '&url=' + url); return;
      case 'WhatsApp': this.open('https://api.whatsapp.com/send?phone=&text=' + url); return;
      case 'Nextdoor':
        this.open('https://nextdoor.com/sharekit/?source=GiveAnywhere&body=' +
          encodeURIComponent(this.event.name + '\n\n' + (this.event.description || '') + '\n\nClick the link - ' + this.url));
        return;
      case 'Email': {
        const result = await Swal.fire({ title: 'Choose your email provider',
          text: 'Sign in to your email provider to compose your message.',
          confirmButtonText: 'Outlook', cancelButtonText: 'Gmail', showCancelButton: true, showCloseButton: true });
        if (result.isConfirmed) this.open('https://outlook.office.com/?path=/mail/action/compose&subject=' + title + '&body=' + body);
        else if (result.dismiss === Swal.DismissReason.cancel) this.open('https://mail.google.com/mail/?view=cm&fs=1&su=' + title + '&body=' + body);
        return;
      }
      default: {
        // These providers require a manual paste/upload; they do not accept a URL-share intent.
        const destinations: Record<string, string> = { Instagram: 'https://www.instagram.com/direct/inbox',
          Threads: 'https://www.threads.net/login', TikTok: 'https://www.tiktok.com/upload' };
        if (!destinations[provider]) return;
        await this.copyLink();
        const result = await Swal.fire({ title: 'Share on ' + provider,
          text: 'Paste the ' + this.shareLabel.toLowerCase() + ' link into your message or post. Sign in if prompted.',
          confirmButtonText: 'Open ' + provider, showCancelButton: true });
        if (result.isConfirmed) this.open(destinations[provider]);
      }
    }
  }
}
