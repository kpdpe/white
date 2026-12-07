import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { HandleErrors, ToastMessage } from 'src/app/_helpers/commonfunction';
import { AccountService } from 'src/app/services/account.service';
import { AuthenticationService } from 'src/app/services/authentication.service';
import { CommonService } from 'src/app/services/common.service';
import { FacebookService } from 'src/app/services/facebook.service';
import { SqlService } from 'src/app/services/sql.service';
import { environment } from 'src/environments/environment';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-sponsorship-page',
  templateUrl: './sponsorship-page.component.html',
  styleUrls: ['./sponsorship-page.component.css']
})
export class SponsorshipPageComponent {
  campaign: any;
  sponsorData: any;
  domainName: string = environment.domain;
  faceBookLikeUrl: string = '';
  twitterUrl: string = '';
  whatsappUrl: string = '';
  threadsUrl: string = '';
  nextDoorUrl: string = '';
  tiktokUrl: string = '';
  fatchedParams: any;
  orgId = '';
  emailURL: any;
  domain_url = environment.domain_url;
  outlookURL: any;
  instagramUrl: string = '';
  isActive: number = 1;
  isEmbedded = false;
  sponsorships: any;
  individualid: any;
  sponsoredCampaignsData: any;

  // Show More / Show Less bio
  firstCount = 1000;
  last_index = 1000;
  counter = 1000;
  showTxt = 'Show More';

  // Social sharing
  isSocialOpen = false;

  // Brand theme
  brandTheme: any;
  personalizationSettings: any;

  campaignDataEventSubscription: any;
  selectedReason: string = '';

  sponsorshipsconfig = {
    slidesToShow: 4,
    slidesToScroll: 1,
    centerPadding: '20px',
    infinite: false,
    autoplay: false,
    arrows: false,
    dots: true,
    vertical: false,
    adaptiveHeight: true,
    touchMove: true,
    autoplaySpeed: 1500,
    verticalSwiping: false,
    responsive: [
      { breakpoint: 1200, settings: { slidesToShow: 3, slidesToScroll: 1 } },
      { breakpoint: 768, settings: { slidesToShow: 2, slidesToScroll: 1 } },
      { breakpoint: 480, settings: { slidesToShow: 1, slidesToScroll: 1 } }
    ]
  };

  defaultBrandTheme = {
    name: 'default',
    header_background_color: '#663399',
    header_text_color: '#FFFFFF',
    accent_background_color: '#FAFAFA',
    active_button_background_color: '#502488',
    inactive_button_text_color: '#502488',
    active_button_text_color: '#FFFFFF',
    social_media_button_background_color: '#663399',
    footer_background_color: '#663399',
    footer_text_color: '#FFFFFF'
  };

  isRecentSponsorLoading = false;
  donataionData: any = [];

  constructor(
    private accountService: AccountService,
    private faceBook: FacebookService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    public common: CommonService,
    private spinnerService: NgxSpinnerService,
    private handleErrors: HandleErrors,
    @Inject(PLATFORM_ID) private _platformId: Object,
    public authService: AuthenticationService,
    public sqlService: SqlService,
  ) {
    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.fatchedParams = params;
      this.individualid = params['individualid'];
    });
  }

  ngOnInit() {
    this.updateEmbeddedState(this.router.url);

    this.router.events.subscribe(() => {
      this.updateEmbeddedState(this.router.url);
    });

    this.sponsorData = this.common.campaignData;

    this.campaignDataEventSubscription = this.common.getCampaignInfoEventTrigger().subscribe((data: any) => {
      if (!data?.isLoading && data.data) {
        this.sponsorData = data.data;
        this.brandTheme = this.sponsorData?.brand_theme;
        this.personalizationSettings = this.sponsorData?.personalization_settings;
      }
    });

    this.setMetaData(this.sponsorData);
    this.getSponsorships();
    this.getSponsoredTransactionData();
  }

  ngOnDestroy(): void {
    this.campaignDataEventSubscription?.unsubscribe();
  }

  private updateEmbeddedState(url: string): void {
    const urlTree = this.router.parseUrl(url);
    this.isEmbedded = urlTree.queryParams['embedded'] === '1';
  }

  getSponsorships() {
    this.spinnerService.show();
    this.accountService.getIndividualSponsorshipData(this.individualid).subscribe(
      (res: any) => {
        if (res) {
          this.sponsoredCampaignsData = res;
          this.sponsorships = this.prepareSponsorshipItems(this.sponsoredCampaignsData?.sponsored_campaigns);
        }
        this.spinnerService.hide();
      },
      (error) => {
        this.spinnerService.hide();
        this.handleErrors.HandleError(error);
      }
    );
  }

  // ── Video/Image toggle (same pattern as spotlight component) ────────────
  prepareSponsorshipItems(items: any[] = []): any[] {
    return (items || []).map(item => ({
      ...item,
      isVideo: false,
      trustedVideoUrl: this.common.getTrustedVideoURL(item?.campaign_video_url?.trim?.() || '')
    }));
  }

  toggleSponsorshipMedia(index: number): void {
    this.sponsorships[index].isVideo = !this.sponsorships[index].isVideo;
  }

  trackByIndex(index: number, _: any): number {
    return index;
  }

  setMetaData(sponsor: any) {
    if (sponsor) {
      const imageUrl: any = sponsor?.bio_image_url?.trim();
      const tinyurl: any = this.sponsorData?.sponsor_url?.trim() ? this.sponsorData?.sponsor_url : `${this.domain_url}${this.router.url}`;
      const title: any = sponsor?.first_name?.trim() ? `Sponsor - ${sponsor?.first_name?.trim()} ${sponsor?.last_name?.trim()}` : `Sponsorship`
      this.title.setTitle(title);
      this.meta.updateTag({ property: 'og:title', content: title });
      this.meta.updateTag({ property: 'og:description', content: sponsor?.bio });
      this.meta.updateTag({ property: 'og:url', content: tinyurl });
      this.meta.updateTag({ property: 'og:image', content: imageUrl });
      this.meta.updateTag({ property: 'og:image:width', content: '1200' });
      this.meta.updateTag({ property: 'og:image:height', content: '600' });
      this.meta.updateTag({ property: 'og:type', content: 'website' });
      this.meta.updateTag({ property: 'fb:app_id', content: '818089353281779' });
      this.meta.updateTag({ property: 'og:image:alt', content: 'Motivation Image' });

      this.meta.updateTag({ property: 'twitter:title', content: title });
      this.meta.updateTag({ property: 'twitter:description', content: sponsor?.bio });
      this.meta.updateTag({ property: 'twitter:site', content: tinyurl });
      this.meta.updateTag({ property: 'twitter:image', content: imageUrl });
      this.meta.updateTag({ property: 'twitter:card', content: 'summary_large_image' });
    }
  }

  getDisplayName(): string {
    const firstName = (this.sponsorData?.first_name || '').trim();
    const lastName = (this.sponsorData?.last_name || '').trim();
    return `${firstName} ${lastName}`.trim() || this.sponsorData?.user_name?.trim() || 'Individual';
  }

  toggleSkil() {
    if (this.counter === this.firstCount) {
      this.counter = this.sponsoredCampaignsData?.message?.length || this.firstCount;
      this.showTxt = 'Show Less';
    } else {
      this.counter = this.firstCount;
      this.showTxt = 'Show More';
    }
  }

  async getSponsoredTransactionData() {
    this.donataionData = [];
    try {
      this.isRecentSponsorLoading = true;

      let query = "SELECT payerprofileimage, transactiondate, giveamount as amount, givername as name, channel FROM transactionreport t WHERE sponsoraccountid = '" + this.individualid + "' ORDER BY transactiondate DESC NULLS LAST LIMIT 5";

      let request = {
        "sql_statement": query,
        "data_source": "postgres"
      };
      let resultData: any = await this.sqlService.getQueryResultAsync(request);
      var resultDataAlter = [];
      let transactionDateColumnIndex = "transactiondate";
      let payerProfileImageColumnIndex = "payerprofileimage";
      let giverNameColumnIndex = "name";
      let channelColumnIndex = "channel";
      let giveAmountColumnIndex = "amount";
      const defaultProfileImage = '../../../assets/images/default-profile.png'; // Replace with the path to your default image
      var rowData = resultData?.data_set;
      for (var i = 0; i < rowData?.length; i++) {
        let data: any = {
          transactionDate: rowData[i][transactionDateColumnIndex] ? new Date(rowData[i][transactionDateColumnIndex]) : '',
          donorName: rowData[i][giverNameColumnIndex],
          channel: rowData[i][channelColumnIndex],
          amount: rowData[i][giveAmountColumnIndex] ? parseFloat(rowData[i][giveAmountColumnIndex]) : 0.0,
          profileImage: rowData[i][payerProfileImageColumnIndex] ? rowData[i][payerProfileImageColumnIndex] : defaultProfileImage
        }

        if (!data.donorName || !data.donorName.trim()) {
          data.donorName = 'Anonymous';
        }
        data.totalAmount = data.amount - data.processingFee;
        resultDataAlter.push(data);
      }
      this.donataionData = resultDataAlter;

      this.isRecentSponsorLoading = false;
    }
    catch (e) {

      this.isRecentSponsorLoading = false;
    }

  }

  // onRowSelected(item: any) {
  //   if (item?.campaign_id) {
  //     const sponsoredCampaign = {
  //       individual_id: this.individualid,
  //       campaign_id: item.campaign_id,
  //       campaign_name: item.campaign_name,
  //       campaign_image_url: item.campaign_image_url || '',
  //       campaign_video_url: item.campaign_video_url || '',
  //       reason: item.reason || '',
  //       runway: item.runway || ''
  //     };

  //     localStorage.setItem('sponsored_state', JSON.stringify(sponsoredCampaign));
      
  //     if (item?.tiny_url) {
  //       const url = item?.tiny_url;
  //       window.open(url);
  //     }
  //   }
  // }

  // ── Social sharing (kept as-is per request) ─────────────────────────────

  toggleSocial() {
    this.isSocialOpen = !this.isSocialOpen;
  }

  openShareDialogue(): void {
    this.faceBook.share(
      this.sponsorData?.sponsor_url?.trim() ? this.sponsorData?.sponsor_url : `${this.domain_url}${this.router.url}`
    );
  }

  twitterShare(): void {
    this.twitterUrl =
      'http://twitter.com/share?text=' +
      this.sponsorData?.campaign.replace(/&/g, '%26') +
      '%20&url=' +
      this.sponsorData?.sponsor_url?.trim() ? this.sponsorData?.sponsor_url : `${this.domain_url}${this.router.url}`;
    window.open(this.twitterUrl);
  }

  whatsappShare(): void {
    this.whatsappUrl =
      'https://api.whatsapp.com/send?phone=&text=' +
      this.sponsorData?.sponsor_url?.trim() ? this.sponsorData?.sponsor_url : `${this.domain_url}${this.router.url}`;
    window.open(this.whatsappUrl);
  }

  tiktokShare(): void {
    navigator.clipboard.writeText(
      this.sponsorData?.sponsor_url?.trim() ? this.sponsorData?.sponsor_url : `${this.domain_url}${this.router.url}`
    );
    this.tiktokUrl = 'https://www.tiktok.com/upload';
    Swal.fire({
      title: 'Share on TikTok!',
      text: '(Note: Before click, please make sure you are logged in into TikTok)',
      iconHtml: '<img loading="lazy" src="../../../assets/images/tiktok.png">',
      buttonsStyling: false,
      confirmButtonText: '<i><img loading="lazy" src=""></i> Copy Link',
      showCancelButton: false,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: true,
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        icon: 'no-border',
        confirmButton: 'border-dark btn btn-light fw-semibold',
        cancelButton: 'border-dark btn btn-light fw-semibold'
      }
    }).then((result) => {
      if (result.dismiss === Swal.DismissReason.cancel || result.isConfirmed) {
        window.open(this.tiktokUrl, '_blank');
      }
    });
  }

  threadShare(): void {
    navigator.clipboard.writeText(
      this.sponsorData?.sponsor_url?.trim() ? this.sponsorData?.sponsor_url : `${this.domain_url}${this.router.url}`
    );
    this.threadsUrl = 'https://www.threads.net/login';
    Swal.fire({
      title: 'Share on Threads!',
      text: '(Note: Before click, please make sure you are logged in into Threads)',
      iconHtml: '<img loading="lazy" src="../../../assets/images/threads.png">',
      buttonsStyling: false,
      confirmButtonText: '<i><img loading="lazy" src=""></i> Copy Link',
      showCancelButton: false,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: true,
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        icon: 'no-border',
        confirmButton: 'border-dark btn btn-light fw-semibold',
        cancelButton: 'border-dark btn btn-light fw-semibold'
      }
    }).then((result) => {
      if (result.dismiss === Swal.DismissReason.cancel || result.isConfirmed) {
        window.open(this.threadsUrl, '_blank');
      }
    });
  }

  nextdoorShare(): void {
    const bodyText =
      `${this.sponsorData.campaign}\n\n${this.sponsorData.bio}\n\nClick the link - ` +
      this.sponsorData?.sponsor_url?.trim() ? this.sponsorData?.sponsor_url : `${this.domain_url}${this.router.url}`;
    const nextdoorUrl = `https://nextdoor.com/sharekit/?source={Share%20Source}&body=${encodeURIComponent(bodyText)}`;
    window.open(nextdoorUrl);
  }

  instagramUrlShare(): void {
    navigator.clipboard.writeText(
      this.sponsorData?.sponsor_url?.trim() ? this.sponsorData?.sponsor_url : `${this.domain_url}${this.router.url}`
    );
    this.instagramUrl = 'https://www.instagram.com/direct/inbox';
    Swal.fire({
      title: 'Share on Instagram!',
      text: '(Note: Before click, please make sure you are logged in into Instagram)',
      iconHtml: '<img loading="lazy" src="../../../assets/images/Instagram.png">',
      buttonsStyling: false,
      confirmButtonText: '<i><img loading="lazy" src=""></i> Copy Link',
      showCancelButton: false,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: true,
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        icon: 'no-border',
        confirmButton: 'border-dark btn btn-light fw-semibold',
        cancelButton: 'border-dark btn btn-light fw-semibold'
      }
    }).then((result) => {
      if (result.dismiss === Swal.DismissReason.cancel || result.isConfirmed) {
        window.open(this.instagramUrl, '_blank');
      }
    });
  }

  emailUrl(): void {
    const subject = this.sponsorData.campaign;
    const description =
      `${this.sponsorData.bio} +\n+ Tap the link - ` +
      this.sponsorData?.sponsor_url?.trim() ? this.sponsorData?.sponsor_url : `${this.domain_url}${this.router.url}`;;
    const encoded = description.replace('\n', '%0A%0A').replace('&', 'and');
    this.emailURL = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=&su=${subject}&body=${encoded}&ui=2&tf=1&pli=1&bcc=`;
    this.outlookURL = `https://outlook.office.com/?path=/mail/action/compose&to=&subject=${subject}&body=${encoded}`;
    Swal.fire({
      title: 'Choose the platform!',
      text: '(Note: Before click, please make sure you are logged in into outlook or email)',
      icon: 'question',
      buttonsStyling: false,
      confirmButtonText: '<i><img loading="lazy" src="../../../assets/images/icons8-microsoft-outlook-2019.svg"></i> Outlook',
      showCancelButton: true,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: false,
      cancelButtonText: '<i><img loading="lazy" src="../../../assets/images/icons8-gmail-30.svg"></i> Gmail',
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        confirmButton: 'border-dark btn btn-light fw-semibold',
        cancelButton: 'border-dark btn btn-light fw-semibold'
      }
    }).then((result) => {
      if (result.dismiss === Swal.DismissReason.cancel) {
        window.open(this.emailURL, '_blank');
      } else if (result.isConfirmed) {
        window.open(this.outlookURL, '_blank');
      }
    });
  }

  // ── Theme helpers ────────────────────────────────────────────────────────

  getHeaderBackgroundColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { background: theme.header_background_color, opacity: 1 };
  }

  getHeaderFontColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return {
      'font-size': 'clamp(1.875rem, 1.5426rem + 1.0638vw, 2.5rem)',
      'font-weight': 'bold',
      'color': theme.header_text_color
    };
  }

  getTabButtonStyles(isActive: boolean) {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return isActive
      ? { 'background-color': theme.active_button_background_color, 'color': theme.active_button_text_color, 'border-bottom': `3px solid ${theme.active_button_background_color}` }
      : { 'background-color': 'transparent', 'color': theme.inactive_button_text_color };
  }

  getAccentBackgroundColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { background: theme.accent_background_color, padding: '50px 0px' };
  }

  getSocialMediaIconBackgroundColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { background: theme.social_media_button_background_color, color: '#FFFFFF', fill: '#FFFFFF' };
  }

  getFooterTitleTextColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { background: theme.footer_background_color, color: theme.footer_text_color, position: 'relative', 'z-index': 1, 'padding-right': '10px' };
  }

  getFooterBackgroundColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { background: theme.footer_background_color };
  }

  addAlpha(color: string, alpha: number): string {
    if (!color) return '';
    color = color.trim();
    if (color.startsWith('rgba')) return color.replace(/rgba\s*\(([^,]+),([^,]+),([^,]+),[^)]+\)/, `rgba($1, $2, $3, ${alpha})`);
    if (color.startsWith('rgb')) return color.replace(/rgb\s*\(([^)]+)\)/, `rgba($1, ${alpha})`);
    if (color.startsWith('#')) {
      let hex = color.replace('#', '');
      if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return color;
  }

  getQuortBackgroundColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    const color = theme.social_media_button_background_color;
    return { background: this.addAlpha(color, 0.1), 'border-left': `4px solid ${color}`, padding: '20px', 'font-size': '24px', 'font-style': 'italic', 'font-weight': '300' };
  }

  getTaglineStyleColor() {
    return { color: this.brandTheme?.social_media_button_background_color, 'font-size': '18px 3vw 30px', 'font-weight': '500' };
  }

  getAccentBackgroundGdentColor() {
    return { background: `linear-gradient(90deg, ${this.brandTheme?.accent_background_color}, transparent)` };
  }
}
