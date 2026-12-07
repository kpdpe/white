import { Component } from '@angular/core';
import { environment } from '../../../../environments/environment.stage';
import { Router } from '@angular/router';
import { CommonService } from 'src/app/services/common.service';

@Component({
  selector: 'app-new-ui-footer',
  templateUrl: './new-ui-footer.component.html',
  styleUrls: ['./new-ui-footer.component.css']
})
export class NewUiFooterComponent {

  website_domain: any = environment.website_domain;
  website_home: any = `https://` + this.website_domain + `.com/home`;
  website_about: any = `https://` + this.website_domain + `.com/aboutus`;

  campaignsData: any;
  campaignDataEventSubscription: any;
  
  // New variables for dynamic columns
  footerColumns: any[] = [];
  footer_1: boolean = false;
  footer_2: boolean = false;
  footer_3: boolean = false;
  selectedFooterColumn: any;

  isEmbedded = false;

  constructor(private router: Router, private common: CommonService) {}

  ngOnInit(): void {
    this.updateEmbeddedState(this.router.url);

    this.router.events.subscribe(() => {
      this.updateEmbeddedState(this.router.url);
    });

    this.getDashboardInfo();
    this.campaignDataEventSubscription = this.common.getCampaignInfoEventTrigger().subscribe((data: any) => {
      if (!data?.isLoading && data.data) {
        this.campaignsData = data.data;
        this.processFooterColumns(); // Process data when it arrives
      }
    });
    
  }

  private updateEmbeddedState(url: string): void {
    const urlTree = this.router.parseUrl(url);
    const embedded = urlTree.queryParams['embedded'];

    this.isEmbedded = embedded === '1';
  }

  signup(){
    let redirectingURL = `https://` + this.website_domain + `.com/signup`
    window.open(redirectingURL, "_blank");
  }

  getDashboardInfo() {
    if (this.common.campaignData) {
      this.campaignsData = this.common.campaignData;
      this.processFooterColumns();
    }
  }

  // Logic to transform the object into an array and set Bootstrap classes
  processFooterColumns() {
    const settings = this.campaignsData?.personalization_settings;
    if (settings?.footer_columns) {
      const rawColumns: any[] = Object.values(settings.footer_columns);

      // 1. Process and map your columns as usual
      const processedColumns = rawColumns.map((col: any) => {
        const words = col.header ? col.header.trim().split(' ') : [];
        let mainTitle = '';
        let styledTitle = '';

        if (words.length > 1 && words[1].length > 3) {
          styledTitle = words.pop(); 
          mainTitle = words.join(' '); 
        } else {
          mainTitle = col.header; 
          styledTitle = '';
        }

        // const formattedItems = col.items?.map((item: any) => ({
        //   ...item,
        //   label: this.formatLongLabel(item.label) // CALL IT HERE
        // }));

        return {
          ...col,
          mainTitle: mainTitle,
          styledTitle: styledTitle
          // items: formattedItems
        };
      });

      this.footerColumns = processedColumns;
      this.selectedFooterColumn = this.campaignsData?.personalization_settings?.selected_footer_layout || 'Default';
    }
  }

  formatExternalLink(url: string): string {
    if (!url) return '';

    const hasProtocol = /^https?:\/\//i.test(url);
    const isSpecial = /^(mailto:|tel:|sms:)/i.test(url);

    if (hasProtocol || isSpecial || url.startsWith('/')) {
      return url;
    }

    // Only prepend https:// if the string looks like a domain (contains a dot)
    if (url.includes('.')) {
      return `https://${url}`;
    }

    console.log("URL:", url);

    // Otherwise, treat it as a relative internal path
    return url; 
  }

  formatLongLabel(text: string): string {
    if (!text || typeof text !== 'string') return text;

    // 1. Check if it contains at least 3 segments (2 commas)
    const parts = text.split(',');
    
    // 2. Check if the end of the string looks like a Zip Code (e.g., CA 92780)
    const hasZipCode = /\b[A-Z]{2}\s\d{5}(-\d{4})?$/.test(text.trim());

    // 3. Only apply the break if it has enough commas AND looks like an address
    if (parts.length > 3 && (hasZipCode || text.length > 30)) {
      const firstLine = parts.slice(0, 3).join(',') + ',';
      const secondLine = parts.slice(3).join(',');
      return `${firstLine}<br>${secondLine.trim()}`;
    }

    // If it's just a long sentence or a normal link, return it as-is
    return text;
  }
    
}
