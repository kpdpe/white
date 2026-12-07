import { campaignImpactLabels } from '../../../../shared/channel-detail/campaign-impact';
import { descriptionPreview } from '../../../../shared/channel-detail/description-preview';
import { formatEventDate, eventTimeZone, validEventDate } from '../../new-ui-events/event-presentation';
import { Component, ElementRef, Inject, OnDestroy, OnInit, PLATFORM_ID, ViewChild } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { FacebookService } from '../../../../services/facebook.service';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { isPlatformBrowser } from '@angular/common';
import Swal from 'sweetalert2';
import { CampaignService } from '../../../../services/campaign.service';
import { CarouselButtonVisibility, CarouselSwipeMode } from "@syncfusion/ej2-angular-navigations";
import { saveAs } from 'file-saver';
import { NgxSpinnerService } from 'ngx-spinner';
import { HandleErrors, ToastMessage } from '../../../../_helpers/commonfunction';
import { environment } from '../../../../../environments/environment';
import { CommonService } from '../../../../services/common.service';
import { Subject, Subscription, timer } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { SqlService } from '../../../../services/sql.service';
import { AuthenticationService } from '../../../../services/authentication.service';
import { SlickCarouselComponent } from 'ngx-slick-carousel';
declare const FB: any;

@Component({
  selector: 'app-campaign',
  templateUrl: './campaign.component.html',
  styleUrls: ['../../../../shared/channel-showcase/public-tile-header.css', './campaign.component.css', '../../../../shared/public-featured/public-featured.css', './campaign-balanced-branding.css', '../../../../shared/channel-detail/channel-detail-layout.css']
})
export class CampaignComponent implements OnInit, OnDestroy {
  @ViewChild('campaignMediaDialog') campaignMediaDialog?: ElementRef<HTMLDialogElement>;
  descriptionExpanded = false;
  campaignPanel: 'about' | 'details' | 'updates' = 'about';
  detailsPanel: 'gifts' | 'updates' = 'gifts';
  mediaFilters = ['All', 'Videos', 'Photos'];
  mediaFilter = 'All'; mediaLimit = 6;
  activeMediaVideo: SafeResourceUrl | null = null;
  activeMediaPhoto = ''; activeMediaTitle = ''; mediaError = '';
  campaignCopyMessage = ''; campaignCopyFallback = false; campaignLoadError = false;
  private campaignSelectionChanged = new Subject<void>();
  private destroyed = new Subject<void>();
  get generalFundCampaign(): any { return (this.openCampaignsData || []).find(item => item.show_campaign && item.qrcode_id && String(item.campaign || '').trim().toLowerCase() === 'general fund'); }
  get otherCampaigns(): any[] { return (this.openCampaignsData || []).filter(item => item.show_campaign && item.qrcode_id !== this.campaign?.qrcode_id); }
  get campaignTagline(): string {
    const tagline = typeof this.campaign?.tagline === 'string' ? this.campaign.tagline.trim() : '';
    if (tagline) return tagline;
    return String(this.campaign?.campaign || '').trim().toLowerCase() === 'general fund'
      ? 'Support Our Mission Through the General Fund'
      : '';
  }

  // Reference-approved content belongs only to this organization's General Fund.
  // Other campaigns continue to use their explicit author-supplied impact labels.
  get referenceImpactItems(): string[] {
    return this.campaign?.owner_id === '1d3a11d5-ece9-4a24-ab3a-1b601fa15861'
      && this.campaign?.qrcode_id === '80982d62-07e9-4c3a-a9d3-cff45891c001'
      ? ['Primary Care', 'Dental Services', 'Mental Health Counseling', 'Community Wellness'] : [];
  }
  get campaignImpactItems(): string[] {
    return this.referenceImpactItems.length ? this.referenceImpactItems : campaignImpactLabels(this.campaign);
  }

  readonly missionPreviewLimit = 500;
  get missionPreview(): string { return descriptionPreview(this.campaign?.description || '', this.missionPreviewLimit); }
  get campaignHighlights() {
    const icons: Record<string, string> = {
      'Cleanup Supplies': 'bi-bucket', 'Protective Gear': 'bi-shield-check',
      'Trash Removal': 'bi-trash', 'Volunteer Support': 'bi-people',
      'Construction Materials': 'bi-bricks', 'Skilled Labor': 'bi-tools',
      'Leadership Training': 'bi-mortarboard', 'Mentorship': 'bi-person-check',
      'Community Projects': 'bi-people', 'Clean Water': 'bi-droplet',
      'Shelter Support': 'bi-house-heart', 'Meals & Nutrition': 'bi-basket',
      'Primary Care': 'bi-heart-pulse', 'Dental Services': 'bi-emoji-smile',
      'Mental Health Counseling': 'bi-person-heart', 'Community Wellness': 'bi-people'
    };
    return this.campaignImpactItems.map(label => ({label, icon: icons[label] || 'bi-heart'}));
  }
  get campaignGivingSummary(): string {
    const actions = this.campaign?.call_to_action_buttons;
    const options = [
      actions?.give_now ? 'One-time gifts' : '',
      actions?.recurring_donation ? 'recurring giving' : '',
      actions?.sponsor ? 'sponsorships' : '',
      actions?.pledge_future_donation ? 'future pledges' : ''
    ].filter(Boolean);
    return options.length ? options.join(', ') + '.' : 'Explore this campaign and share it with others.';
  }

  campaignDate(value: unknown): string {
    let dateValue: unknown = value;
    if (value instanceof Date) {
      if (!Number.isFinite(value.getTime())) return '';
      dateValue = value.toISOString();
    }
    if (typeof dateValue !== 'string' || dateValue.includes('0001') || !validEventDate(dateValue)) return '';
    // Calendar-only campaign dates must not shift to the preceding day.
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return formatEventDate(dateValue + 'T12:00:00Z', 'UTC', 'date');
    return formatEventDate(dateValue, eventTimeZone(this.campaignsData), 'date');
  }

  get campaignLocation(): string {
    if (String(this.campaign?.campaign || '').trim().toLowerCase() !== 'general fund') return '';
    const value = this.campaignsData?.organization_public_location?.display;
    return typeof value === 'string' ? value.trim() : '';
  }

  get campaignMapUrl(): string {
    const query = this.campaignsData?.organization_public_location?.map_query;
    return this.campaignLocation && typeof query === 'string' && query.trim()
      ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query.trim())
      : '';
  }

  get campaignTimeZone(): string {
    return eventTimeZone(this.campaignsData);
  }

  campaignTime(value: unknown): string {
    // A calendar date has no stored time; do not invent midnight.
    if (typeof value !== 'string' || /^\d{4}-\d{2}-\d{2}$/.test(value) || !this.campaignDate(value)) return '';
    return formatEventDate(value, this.campaignTimeZone, 'time');
  }

  get hasFundraisingDetails(): boolean {
    return !!(this.campaignLocation || this.campaignDate(this.campaign?.start_date) || this.campaignDate(this.campaign?.end_date) || this.donataionData?.length);
  }

  get campaignTabs(): string[] {
    return ['about', 'details', 'updates'];
  }

  navigateCampaignTabs(event: KeyboardEvent): void {
    const tabs = this.campaignTabs;
    const index = tabs.indexOf(this.campaignPanel);
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    this.campaignPanel = tabs[next] as 'about' | 'details' | 'updates';
    const list = (event.target as HTMLElement).closest('[role="tablist"]');
    (list?.querySelectorAll('button')[next] as HTMLElement)?.focus();
  }

  get supportingChannels(): any[] {
    return [
      { label: 'Events', description: 'Join upcoming events and support our mission.', icon: 'bi-calendar-event', navigation: this.common.eventNavigationData, flag: 'isEventNavigationLinkVisible' },
      { label: 'Stores', description: 'Shop products that support our cause.', icon: 'bi-shop', navigation: this.common.storeNavigationData, flag: 'isStoreNavigationLinkVisible' },
      { label: 'Raffles', description: 'Explore raffles supporting our mission.', icon: 'bi-ticket-perforated', navigation: this.common.raffleNavigationData, flag: 'isRaffleNavigationLinkVisible' },
      { label: 'Auctions', description: 'Bid on items that support our cause.', icon: 'bi-hammer', navigation: this.common.auctionNavigationData, flag: 'isAuctionNavigationLinkVisible' },
      { label: 'Classes', description: 'Find classes and workshops in our community.', icon: 'bi-mortarboard', navigation: this.common.classNavigationData, flag: 'isClassNavigationLinkVisible' }
    ].filter(channel => channel.navigation?.[channel.flag]);
  }

  private videoEmbed(raw: string): string | null {
    try {
      const url = new URL(raw);
      if (url.protocol !== 'https:') return null;
      const host = url.hostname.toLowerCase();
      let id = '';
      if (host === 'youtu.be') id = url.pathname.slice(1);
      else if (['youtube.com', 'www.youtube.com', 'www.youtube-nocookie.com'].includes(host)) id = url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).pop() || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id;
      if (['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(host)) {
        id = url.pathname.split('/').filter(Boolean).pop() || '';
        if (/^[0-9]+$/.test(id)) return 'https://player.vimeo.com/video/' + id;
      }
    } catch {}
    return null;
  }
  get communityMedia(): any[] {
    const videos = (this.bulletinVideosData || []).map((item, i) => {
      const embed = this.videoEmbed(item.video_url);
      const id = embed?.includes('youtube-nocookie') ? embed.split('/').pop() : null;
      return {kind:'Video', name:item.name || 'Community video ' + (i+1), url:item.video_url, thumbnail:id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : ''};
    });
    const photos = (this.bulletinImageData || []).map((item,i) => ({kind:'Photo', name:item.name || 'Community photo ' + (i+1), url:item.Url, thumbnail:item.Url}));
    const mixed = []; for(let i=0; i<Math.max(videos.length,photos.length); i++) { if(videos[i]) mixed.push(videos[i]); if(photos[i]) mixed.push(photos[i]); } return mixed;
  }
  get filteredCommunityMedia(): any[] { return this.communityMedia.filter(item => this.mediaFilter === 'All' || item.kind === (this.mediaFilter === 'Videos' ? 'Video' : 'Photo')); }
  get visibleCommunityMedia(): any[] { return this.filteredCommunityMedia.slice(0,this.mediaLimit); }
  setMediaFilter(filter: string): void { this.mediaFilter = filter; this.mediaLimit = 6; }
  openCampaignMedia(url: string, title: string): void {
    this.activeMediaPhoto = ''; this.activeMediaTitle = title; const embed = this.videoEmbed(url);
    this.mediaError = embed ? '' : 'This video cannot be played here.';
    this.activeMediaVideo = embed ? this.domSanitizer.bypassSecurityTrustResourceUrl(embed + '?autoplay=1') : null;
    this.campaignMediaDialog?.nativeElement.showModal();
  }
  openCampaignPhoto(url: string, title: string): void { this.activeMediaVideo = null; this.mediaError = ''; this.activeMediaPhoto = url; this.activeMediaTitle = title; this.campaignMediaDialog?.nativeElement.showModal(); }
  closeMediaBackdrop(event: MouseEvent): void { if(event.target === this.campaignMediaDialog?.nativeElement) this.campaignMediaDialog.nativeElement.close(); }
  get publicCampaignUrl(): string { return (typeof location === 'undefined' ? this.domain_url : location.origin) + '/campaign?' + new URLSearchParams({organizationid:this.campaign?.owner_id || '',qrcode_id:this.campaign?.qrcode_id || ''}).toString(); }
  async copyCampaignLink(): Promise<void> { try { await navigator.clipboard.writeText(this.publicCampaignUrl); this.campaignCopyMessage = 'Campaign link copied.'; this.campaignCopyFallback = false; } catch { this.campaignCopyMessage = 'Select and copy the link below.'; this.campaignCopyFallback = true; } }
  retryCampaigns(): void { this.getDashboardInfo(this.organization_Id || this.qrcode_id, !this.organization_Id); }
  @ViewChild('imageSlider') imageSlider!: SlickCarouselComponent;
  campaign: any;
  campaignsData: any;
  openCampaignsData: any;
  imageLoad: boolean = false;
  domainName: string = environment.domain;
  faceBookLikeUrl: string = '';
  twitterUrl: string = '';
  whatsappUrl: string = '';
  threadsUrl: string = '';
  nextDoorUrl: string = '';
  tiktokUrl: string = '';
  qrId: any;
  qrcode_id: any;
  fatchedParams: any;
  isQrId: boolean = true;
  orgId = '';
  heading: any;
  description: any;
  img_url: any;
  emailURL: any;
  domain_url = environment.domain_url;
  outlookURL: any;
  instagramUrl: string = '';
  shareFoodId: any;
  showVideoFlag: boolean = false;
  youtubeVideoUrl: SafeResourceUrl = '';
  public buttonsVisibility: CarouselButtonVisibility = "VisibleOnHover";
  public autoPlay: Boolean = false;
  public loop: Boolean = true;
  public carouselSwipe: CarouselSwipeMode = ~CarouselSwipeMode.Touch & ~CarouselSwipeMode.Mouse;
  pageSize = 3;
  campaignViewDataList: any = [];
  currentPage = 1;
  isSinglePageView = false;
  isAllCampaignView = false;
  last_index = 1000;
  counter = 1000;
  isLoggedIn: boolean = false;
  status: any;
  donataionData: any = [];
  bulletinVideosData: any = [];
  campaignUpdatesData: any = [];
  updatePage = 1;
  readonly updatesPerPage = 3;
  expandedUpdates = new Set<any>();
  get updatePageCount(): number { return Math.max(1, Math.ceil(this.campaignUpdatesData.length / 3)); }
  get visibleUpdates(): any[] { return this.campaignUpdatesData.slice((this.updatePage - 1) * 3, this.updatePage * 3); }
  changeUpdatePage(delta: number): void { this.updatePage = Math.max(1, Math.min(this.updatePageCount, this.updatePage + delta)); this.expandedUpdates.clear(); }
  toggleUpdate(update: any): void { if (this.expandedUpdates.has(update)) this.expandedUpdates.delete(update); else this.expandedUpdates.add(update); }
  updateText(update: any): string {
    const text = String(update?.description || '');
    if (this.expandedUpdates.has(update) || text.length <= 200) return text;
    const preview = text.slice(0, 200), boundary = preview.lastIndexOf(' ');
    return preview.slice(0, boundary > 100 ? boundary : 200) + '…';
  }
  isCampaignUpdateLoading = false;
  isRecentGiftsLoading = false;
  hoverbtn = true;
  showTxt = "Show More";
  isCampaignReadMoreRefresh = false;
  firstCount = 1000;
  emailId: any;
  actionId: any;
  organization_Id: any;
  sponsored_give_now_url: any;
  sponsored_campaign_id: any;
  individualid: any;
  sponsored_qrcode_url: any;
  sponsored_tinyurl: any;
  public subscription: Subscription;
  campaignDataEventSubscription: any;
  tempCampaignsData: any;
  showImagesSection: boolean = false;
  showVideosSection: boolean = false;
  bulletinImageData: any[] = [];
  brandTheme: any;
  personalizationSettings: any;
  isActive: number = 1;
  isEmbedded = false;
  isSocialOpen = false;
  currentImageIndex = 0;
  imageSliderKey = 0;
  currentVideoIndex = 0;
  innerWidth = typeof window !== 'undefined' ? window.innerWidth : 0;

  constructor(
    private campaignService: CampaignService,
    private faceBook: FacebookService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    private toastMessage: ToastMessage,
    private domSanitizer: DomSanitizer,
    public common: CommonService,
    private spinnerService: NgxSpinnerService,
    private handleErrors: HandleErrors,
    public sqlService: SqlService,
    @Inject(PLATFORM_ID) private _platformId: Object,
    public authService: AuthenticationService
  ) {
    this.activatedRoute.queryParams.pipe(takeUntil(this.destroyed)).subscribe((params: any) => {
      this.fatchedParams = params;
      this.emailId = params['emailid'];
      this.actionId = params['actionid'];
      this.organization_Id = params['organizationid'];
      this.qrcode_id = params.qrcode_id;

      // localStorage only (new tab, state never survives across tabs)
      let sponsorState = null;
      if (isPlatformBrowser(this._platformId)) {
        sponsorState = JSON.parse(localStorage.getItem('sponsored_state'));
      }

      if (sponsorState) {
        this.sponsored_campaign_id = sponsorState['sponsored_campaign_id'];
        this.sponsored_give_now_url = sponsorState['give_now_url'];
        this.sponsored_tinyurl = sponsorState['tinyurl_shortcode'];
        this.sponsored_qrcode_url = sponsorState['qrcode_url'];
      }

      if (!this.campaignsData && !this.common.isCampaignDataLoading) {
        if (params.organizationid) {
          this.getDashboardInfo(params.organizationid, false);
        } else if (params.qrcode_id) {
          this.getDashboardInfo(params.qrcode_id, true);
        }
      } else if (this.campaignsData) {
        this.processCampaignData();
      }
    });
  }

  ngOnDestroy(): void {
    this.campaignSelectionChanged.next(); this.campaignSelectionChanged.complete();
    this.destroyed.next(); this.destroyed.complete();
    if (this.campaignDataEventSubscription) {
      this.campaignDataEventSubscription?.unsubscribe();
    }
  }

  trackByImage(index: number, item: any): string {
    return item?.Url || index.toString();
  }
  trackByVideo(index: number, item: any): string {
  return item?.video_url || item?.video_url_safe || index.toString();
}
  slideConfig = {
    "slidesToShow": 2,
    "slidesToScroll": 1,
    'centerPadding': '60px',
    "infinite": true,
    "autoplay": true,
    'arrows': false,
    'vertical': true,
    "adaptiveHeight": true,
    "autoplaySpeed": 1500,
    "verticalSwiping": false,
    'touchMove': true,
    "rows": 3,
    "slidesPerRow": 4
  };

  private readonly commonSliderConfig: any = {
    slidesToShow: 1,
    slidesToScroll: 1,
    centerPadding: '0px',

    infinite: false,
    autoplay: false,
    arrows: false,
    dots: true,

    vertical: false,
    adaptiveHeight: true,
    touchMove: true,
    autoplaySpeed: 1500,
    verticalSwiping: false,

    // Desktop = 4 columns × 3 rows = 12 cards
    rows: 3,
    slidesPerRow: 4,

    responsive: [
      {
        breakpoint: 1200,
        settings: {
          rows: 3,
          slidesPerRow: 3
        }
      },
      {
        breakpoint: 992,
        settings: {
          rows: 2,
          slidesPerRow: 2
        }
      },
      {
        breakpoint: 768,
        settings: {
          rows: 2,
          slidesPerRow: 2
        }
      },
      {
        breakpoint: 576,
        settings: {
          rows: 4,
          slidesPerRow: 1
        }
      }
    ]
  };
  
  private readonly common2SliderConfig: any = {
    slidesToShow: 1,
    slidesToScroll: 1,
    centerPadding: '0px',

    infinite: false,
    autoplay: false,
    arrows: false,
    dots: true,

    vertical: false,
    adaptiveHeight: true,
    touchMove: true,
    autoplaySpeed: 1500,
    verticalSwiping: false,

    // Desktop = 4 columns × 3 rows = 12 cards
    rows: 3,
    slidesPerRow: 4,

    responsive: [
      {
        breakpoint: 1200,
        settings: {
          rows: 3,
          slidesPerRow: 3
        }
      },
      {
        breakpoint: 992,
        settings: {
          rows: 2,
          slidesPerRow: 2
        }
      },
      {
        breakpoint: 768,
        settings: {
          rows: 2,
          slidesPerRow: 2
        }
      },
      {
        breakpoint: 576,
        settings: {
          rows: 4,
          slidesPerRow: 1
        }
      }
    ]
  };
  private readonly common3SliderConfig: any = {
    slidesToShow: 1,
    slidesToScroll: 1,
    centerPadding: '0px',

    infinite: false,
    autoplay: false,
    arrows: false,
    dots: true,

    vertical: false,
    touchMove: true,
    autoplaySpeed: 1500,
    verticalSwiping: false,

    responsive: [
      {
        breakpoint: 1200,
        settings: {
          rows: 3,
          slidesPerRow: 3
        }
      },
      {
        breakpoint: 992,
        settings: {
          rows: 2,
          slidesPerRow: 2
        }
      },
      {
        breakpoint: 768,
        settings: {
          rows: 2,
          slidesPerRow: 2
        }
      },
      {
        breakpoint: 576,
        settings: {
          rows: 4,
          slidesPerRow: 1
        }
      }
    ]
  };
  

campaignconfig: any = structuredClone(this.commonSliderConfig);
videoConfig: any = structuredClone(this.commonSliderConfig);
imageConfig: any = structuredClone(this.commonSliderConfig);


  selectedImage: string | null = null;

  openImagePopup(imageUrl: string): void {
    this.selectedImage = imageUrl;
  }

  closeImagePopup(): void {
    this.selectedImage = null;
  }

  ngOnInit() {
    this.updateEmbeddedState(this.router.url);
    this.router.events.pipe(takeUntil(this.destroyed)).subscribe(() => {
      this.updateEmbeddedState(this.router.url);
    });
    
    this.tempCampaignsData = this.common.campaignData;
    if (this.common.campaignData) { this.campaignsData = this.common.campaignData; this.personalizationSettings = this.campaignsData.personalization_settings; this.processCampaignData(); }
    this.campaignDataEventSubscription = this.common.getCampaignInfoEventTrigger().subscribe((data: any) => {
      if (data?.loadError) { this.campaignLoadError = true; this.spinnerService.hide(); }
      if (!data?.isLoading && data.data) {
        this.campaignLoadError = false;
        this.tempCampaignsData = data.data;
        this.campaignsData = data.data;
        this.processCampaignData();
        this.brandTheme = this.campaignsData?.brand_theme;
        this.personalizationSettings = this.campaignsData?.personalization_settings;
      }
    });
    this.showVideoFlag = false;
  }

  private updateEmbeddedState(url: string): void {
    const urlTree = this.router.parseUrl(url);
    const embedded = urlTree.queryParams['embedded'];
    this.isEmbedded = embedded === '1';
  }

  processCampaignData() {
    if (this.campaignsData?.account_type === 'user' && this.campaignsData.selected_individual_campaign) { this.showCampain(this.campaignsData.selected_individual_campaign, 0); return; }
    if (this.campaignsData?.open_campaigns) {
      const openCampaigns = this.campaignsData?.open_campaigns;
      this.openCampaignsData = openCampaigns?.filter(campaign => campaign?.show_campaign);
    }

    let selectDataList = [];
    if (this.qrcode_id) {
      selectDataList = this.openCampaignsData?.filter((x: any) => {
        return x.qrcode_id == this.qrcode_id?.trim();
      });
    }

    if (selectDataList?.length > 0) {
      this.showCampain(selectDataList[0], 0);
    } else if (this.openCampaignsData?.length > 0) {
      this.showCampain(this.openCampaignsData[0], 0);
    }
  }

  getCurrentCampaign(campaignsData) {
    let currentCampaign = campaignsData?.open_campaigns?.filter((x: any) => {
      return x.qrcode_id == this.qrcode_id?.trim();
    });
    if (currentCampaign && currentCampaign?.length > 0) {
      return currentCampaign[0];
    } else if (this.tempCampaignsData?.open_campaigns?.length > 0) {
      return this.tempCampaignsData?.open_campaigns[0];
    }
  }

  toggleSkil() {
    if (this.counter < this.firstCount) {
      this.counter = this.campaign?.description.length;
      this.showTxt = "Show less";
    } else {
      this.counter = this.last_index;
      this.showTxt = "Show More";
    }
  }

  async iframeClicked() {
    this.checkIfLoggedIn((isLoggedIn: boolean) => {
      if (!isLoggedIn) {
        setTimeout(() => { }, 1500);
      }
    });
  }

  checkIfLoggedIn(callback: (isLoggedIn: boolean) => void): void {
    FB.getLoginStatus(response => {
      this.status = response.status;
      if (response.status === 'connected') {
        callback(true);
      } else {
        callback(false);
      }
    });
  }

  likeButton() {
    if (this.status !== 'connected') {
      this.toastMessage.Error("Please login into your facebook account");
      setTimeout(() => {
        window.open("https://www.facebook.com/login", "_blank");
      }, 1500);
    }
  }

  getDashboardInfo(data: string, isQrId: boolean) {
    if (this.common.isCampaignDataLoading) {
      return;
    }

    this.spinnerService.show();
    this.common.isCampaignDataLoading = true;
    this.campaignLoadError = false;

    this.campaignService.getCampaigns(data, isQrId).pipe(takeUntil(this.destroyed)).subscribe(
      res => {
        this.campaignLoadError = false;
        this.campaignsData = res;
        this.common.isCampaignDataLoading = false;
        this.common.emitCampaignInfo({ isLoading: false, data: res });

        if (res?.open_campaigns) {
          const openCampaigns = this.campaignsData?.open_campaigns;
          this.openCampaignsData = openCampaigns?.filter(campaign => campaign?.show_campaign);
        }

        if (res) {
          if (res?.account_type == "organization") {
            let selectDataList = this.openCampaignsData?.filter((x: any) => {
              return x.qrcode_id == this.qrcode_id?.trim();
            });

            if (selectDataList?.length > 0) {
              this.showCampain(selectDataList[0], 0);
            } else if (this.openCampaignsData?.length > 0) {
              this.showCampain(this.openCampaignsData[0], 0);
            }

            this.brandTheme = this.campaignsData?.brand_theme;
            this.personalizationSettings = this.campaignsData?.personalization_settings;
          } else if (res?.account_type == "user") {
            this.showCampain(this.campaignsData['selected_individual_campaign'], this.isActive);
          }
          this.spinnerService.hide();
        }

      },
      error => {
        this.spinnerService.hide();
        this.common.isCampaignDataLoading = false;
        this.campaignLoadError = true;
        // The inline error and Try again action provide persistent recovery.
      }
    );
  }

  onPageChange(args: any) {
    if (args.currentPage) {
      let start = (args.currentPage - 1) * this.pageSize;
      this.campaignViewDataList = this.openCampaignsData.slice(start, start + this.pageSize);
    }
  }

  showCampain(data: any, index: number) {
    if (!data) return;
    this.campaignSelectionChanged.next();
    this.mediaFilter = 'All'; this.mediaLimit = 6; this.campaignCopyMessage = ''; this.campaignCopyFallback = false;
    this.showImagesSection = false;
    this.showVideosSection = false;
    this.showVideoFlag = false;
    this.bulletinImageData = [];
    this.bulletinVideosData = [];

    const queryParams: Params = { qrcode_id: data.qrcode_id, organizationid: data.owner_id };
    this.fatchedParams = { ...queryParams };
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: this.fatchedParams,
      queryParamsHandling: 'merge',
    });

    if (this.campaign?.qrcode_id !== data.qrcode_id || this.campaign?.owner_id !== data.owner_id) this.descriptionExpanded = false;
    this.campaignPanel = 'about';
    this.campaign = data;
    this.setMetaData(this.campaign);

    const campDesciption = (this.campaign?.description || '').substring(0, this.firstCount);
    this.last_index = campDesciption.lastIndexOf(' ');
    if (this.last_index > this.firstCount) this.last_index = this.firstCount;
    this.counter = this.last_index;

    this.showTxt = "Show More";
    timer(200).subscribe(() => {
      this.isCampaignReadMoreRefresh = true;
    });

    if (this.emailId && this.actionId) {
      this.common.updateActionTracking(this.organization_Id, this.emailId, this.actionId, 'Donation').subscribe(
        res => { },
        error => { }
      );
    }

    this.faceBookLikeUrl = 'https://www.facebook.com/plugins/like.php?href=https%3A%2F%2F' + this.domainName + '.gogiveanywhere.com%2F%3Fqrcode_id%3D' + this.campaign.qrcode_id + '&width=108&layout=button_count&action=like&size=large&share=false&height=21&appId=818089353281779';
    this.twitterUrl = 'http://twitter.com/share?text=' + this.campaign.campaign.replace(/&/g, "%26") + '%20&url=https%3A%2F%2F' + this.domainName + '.gogiveanywhere.com%2F%3Fqrcode_id%3D' + this.campaign.qrcode_id;

    if (this.campaign?.show_full_page) {
      this.isSinglePageView = true;
      this.isAllCampaignView = false;
    } else {
      this.isSinglePageView = false;
      this.isAllCampaignView = true;
    }

    if (this.campaignsData?.account_type == "user") {
      this.setDefaultBulletinImages(this.campaignsData?.bulletin_items);
      this.setDefaultBulletinVideos(this.campaignsData?.bulletin_items);
    } else if (this.campaignsData?.account_type == "organization") {
      this.getBulletinImages(data.owner_id);
      this.getBulletnVideos(data.owner_id);
    }

    this.donataionData = [];
    this.campaignUpdatesData = [];
    this.updatePage = 1; this.expandedUpdates.clear();
    this.getCampaignUpdates(data.qrcode_id);
    this.getTransactionData();

    if (this.sponsored_campaign_id) {
      this.campaign.sponsored_campaign_id = this.sponsored_campaign_id;
      this.campaign.give_now_url = this.sponsored_give_now_url;
      this.campaign.tiny_url_code = this.sponsored_tinyurl;
      this.campaign.qrcode_url = this.sponsored_qrcode_url;

      if (isPlatformBrowser(this._platformId)) {
        localStorage.removeItem('sponsored_state'); // ← was sessionStorage, now localStorage
      }
    }
  }

  setMetaData(campaign: any): void {
    if (!campaign) return;

    const imageUrl = campaign?.image_url?.trim() || '';
    const tinyurl = this.common.getTinyUrl(campaign?.tiny_url_code,`${this.publicCampaignUrl}`);
    const campaignTitle = `${campaign?.campaign}`;
    const campaignDescription = (campaign?.description || '').substring(0, 160) || '';
    this.title.setTitle(campaignTitle);
    this.meta.removeTag("property='og:title'");
    this.meta.addTag({ property: 'og:title', content: campaignTitle });
    this.meta.removeTag("property='og:description'");
    this.meta.addTag({ property: 'og:description', content: campaignDescription });
    this.meta.removeTag("property='og:image'");
    this.meta.addTag({ property: 'og:image', content: imageUrl });
    this.meta.removeTag("property='og:url'");
    this.meta.addTag({ property: 'og:url', content: tinyurl });
    this.meta.removeTag("property='og:image:width'");
    this.meta.addTag({ property: 'og:image:width', content: '1200' });
    this.meta.removeTag("property='og:image:height'");
    this.meta.addTag({ property: 'og:image:height', content: '630' });
    this.meta.removeTag("property='og:type'");
    this.meta.addTag({ property: 'og:type', content: 'website' });
    this.meta.removeTag("property='fb:app_id'");
    this.meta.addTag({ property: 'fb:app_id', content: '818089353281779' });
    // ===== TWITTER =====
    this.meta.removeTag("name='twitter:card'");
    this.meta.addTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.removeTag("name='twitter:title'");
    this.meta.addTag({ name: 'twitter:title', content: campaignTitle });
    this.meta.removeTag("name='twitter:description'");
    this.meta.addTag({ name: 'twitter:description', content: campaignDescription });
    this.meta.removeTag("name='twitter:image'");
    this.meta.addTag({ name: 'twitter:image', content: imageUrl });
    // ===== Standard meta =====
    this.meta.removeTag("name='description'");
    this.meta.addTag({ name: 'description', content: campaignDescription });
  }

  setDynamicMetaData(): void {
    this.setMetaData(this.campaign);
  }

  openShareDialogue(): void {
    if (!this.campaign?.campaign) return;

    this.spinnerService.show();
    this.setDynamicMetaData();

    setTimeout(() => {
      this.spinnerService.hide();

      const shareUrl = this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`);

      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
        '_blank',
        'width=600,height=500'
      );
    }, 500);
  }

  twitterShare(): void {
    if (!this.campaign?.campaign) return;
    this.spinnerService.show();
    this.setDynamicMetaData();
    setTimeout(() => {
      this.spinnerService.hide();
      this.twitterUrl = 'http://twitter.com/share?text=' +
        this.campaign.campaign.replace(/&/g, "%26") + '%20&url=' +
        `${this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`)}`;
      window.open(this.twitterUrl);
    }, 500);
  }

  whatsappShare(): void {
    if (!this.campaign?.campaign) return;
    this.spinnerService.show();
    this.setDynamicMetaData();
    setTimeout(() => {
      this.spinnerService.hide();
      this.whatsappUrl = `https://api.whatsapp.com/send?phone=&text=` +
        `${this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`)}`;
      window.open(this.whatsappUrl);
    }, 500);
  }

  tiktokShare(): void {
    if (!this.campaign?.campaign) return;
    this.spinnerService.show();
    this.setDynamicMetaData();
    setTimeout(() => {
      this.spinnerService.hide();
      navigator.clipboard.writeText(`${this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`)}`);
      this.tiktokUrl = `https://www.tiktok.com/upload`;
      Swal.fire({
        title: "Share on TikTok!",
        text: "(Note: Before click, please make sure you are logged in into TikTok)",
        iconHtml: '<img loading="lazy" src="../../../assets/images/tiktok.png">',
        buttonsStyling: false,
        confirmButtonText: "<i><img loading='lazy' src=''></i> Copy Link",
        showCancelButton: false,
        showCloseButton: true,
        returnFocus: false,
        focusConfirm: true,
        cancelButtonText: "<i><img loading='lazy' src='../../../assets/images/tiktok.png'></i> TikTok",
        backdrop: 'swal2-backdrop-hide',
        customClass: {
          icon: 'no-border',
          confirmButton: "border-dark btn btn-light fw-semibold",
          cancelButton: "border-dark btn btn-light fw-semibold"
        }
      }).then((result) => {
        if (result.dismiss === Swal.DismissReason.cancel || result.isConfirmed) {
          window.open(this.tiktokUrl, "_blank");
        }
      });
    }, 500);
  }

  threadShare(): void {
    if (!this.campaign?.campaign) return;
    this.spinnerService.show();
    this.setDynamicMetaData();
    setTimeout(() => {
      this.spinnerService.hide();
      navigator.clipboard.writeText(`${this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`)}`);
      this.threadsUrl = `https://www.threads.net/login`;
      Swal.fire({
        title: "Share on Threads!",
        text: "(Note: Before click, please make sure you are logged in into Threads)",
        iconHtml: '<img loading="lazy" src="../../../assets/images/threads.png">',
        buttonsStyling: false,
        confirmButtonText: "<i><img loading='lazy' src=''></i> Copy Link",
        showCancelButton: false,
        showCloseButton: true,
        returnFocus: false,
        focusConfirm: true,
        cancelButtonText: "<i><img loading='lazy' src='../../../assets/images/threads.png'></i> Threads",
        backdrop: 'swal2-backdrop-hide',
        customClass: {
          icon: 'no-border',
          confirmButton: "border-dark btn btn-light fw-semibold",
          cancelButton: "border-dark btn btn-light fw-semibold"
        }
      }).then((result) => {
        if (result.dismiss === Swal.DismissReason.cancel || result.isConfirmed) {
          window.open(this.threadsUrl, "_blank");
        }
      });
    }, 500);
  }

  nextdoorShare(): void {
    if (!this.campaign?.campaign) return;
    this.spinnerService.show();
    this.setDynamicMetaData();
    setTimeout(() => {
      this.spinnerService.hide();
      const bodyText = `${this.campaign.campaign}\n\n${this.campaign.description}\n\nClick the link - ${this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`)}`;
      const encodedText = encodeURIComponent(bodyText);
      const nextdoorUrl = `https://nextdoor.com/sharekit/?source={Share%20Source}&body=${encodedText}`;
      window.open(nextdoorUrl);
    }, 500);
  }

  instagramUrlShare(): void {
    if (!this.campaign?.campaign) return;
    this.spinnerService.show();
    this.setDynamicMetaData();
    setTimeout(() => {
      this.spinnerService.hide();
      navigator.clipboard.writeText(`${this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`)}`);
      this.instagramUrl = `https://www.instagram.com/direct/inbox`;
      Swal.fire({
        title: "Share on Instagram!",
        text: "(Note: Before click, please make sure you are logged in into Instagram)",
        iconHtml: '<img loading="lazy" src="../../../assets/images/Instagram.png">',
        buttonsStyling: false,
        confirmButtonText: "<i><img loading='lazy' src=''></i> Copy Link",
        showCancelButton: false,
        showCloseButton: true,
        returnFocus: false,
        focusConfirm: true,
        cancelButtonText: "<i><img loading='lazy' src='../../../assets/images/Instagram.png'></i> Instagram",
        backdrop: 'swal2-backdrop-hide',
        customClass: {
          icon: 'no-border',
          confirmButton: "border-dark btn btn-light fw-semibold",
          cancelButton: "border-dark btn btn-light fw-semibold"
        }
      }).then((result) => {
        if (result.dismiss === Swal.DismissReason.cancel || result.isConfirmed) {
          window.open(this.instagramUrl, "_blank");
        }
      });
    }, 500);
  }

  emailUrl(): void {
    if (!this.campaign?.campaign) return;
    this.spinnerService.show();
    this.setDynamicMetaData();
    setTimeout(() => {
      this.spinnerService.hide();
      let subject = this.campaign.campaign;
      let description = `${this.campaign.description} +\n+ Tap the link - ${this.common.getTinyUrl(this.campaign?.tiny_url_code, `${this.domain_url}${this.router.url}`)}`;
      let str = description.replace("\n", "%0A%0A");
      let dtr = str.replace("&", "and");
      this.emailURL = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=&su=${subject}&body=${dtr}&ui=2&tf=1&pli=1&bcc=`;
      this.outlookURL = `https://outlook.office.com/?path=/mail/action/compose&to=&subject=${subject}&body=${dtr}`;
      Swal.fire({
        title: "Choose the platform!",
        text: "(Note: Before click, please make sure you are logged in into outlook or email)",
        icon: "question",
        buttonsStyling: false,
        confirmButtonText: "<i><img loading='lazy' src='../../../assets/images/icons8-microsoft-outlook-2019.svg'></i> Outlook",
        showCancelButton: true,
        showCloseButton: true,
        returnFocus: false,
        focusConfirm: false,
        cancelButtonText: "<i><img loading='lazy' src='../../../assets/images/icons8-gmail-30.svg'></i> Gmail",
        backdrop: 'swal2-backdrop-hide',
        customClass: {
          confirmButton: "border-dark btn btn-light fw-semibold",
          cancelButton: "border-dark btn btn-light fw-semibold",
        }
      }).then((result) => {
        if (result.dismiss === Swal.DismissReason.cancel) {
          window.open(this.emailURL, "_blank");
        }
        if (result.isConfirmed) {
          window.open(this.outlookURL, "_blank");
        }
      });
    }, 500);
  }

  allsocialmediaShare() { }

  getQRCodeURL(campaign: any) {
    let accountInfo = this.authService.getAccount();
    if (campaign) {
      let param = '&whitelabel=0';
      if (this.emailId) param += `&emailid=${this.emailId}&qrcode_id=${campaign.qrcode_id}`;
      if (this.actionId) param += `&actionid=${this.actionId}&qrcode_id=${campaign.qrcode_id}`;
      if (campaign.qrcode_id) param += `&qrcode_id=${campaign.qrcode_id}`;
      param += `&organizationid=${campaign.owner_id}`;
      if (accountInfo) param += "&payeraccountid=" + accountInfo.id;

      const giveNowUrl: any = (campaign === this.campaign && this.sponsored_give_now_url?.trim()) ? this.sponsored_give_now_url : campaign?.give_now_url?.trim();

      if (giveNowUrl) {
        window.location.href = giveNowUrl + param;
      } else {
        const qrCodeId: any = (campaign === this.campaign && this.sponsored_campaign_id?.trim()) ? this.sponsored_campaign_id : campaign?.qrcode_id
        this.campaignService.getQRCodeURL(qrCodeId).pipe(takeUntil(this.destroyed)).subscribe((res: any) => {
          this.spinnerService.hide();
          window.location.href = res + param;
        });
      }
    }
  }

  redirectToRecuringsetup(orgId: any, qrId: any) {
    const destination = new URL(`/individual/recuringsetup/${encodeURIComponent(qrId)}`, environment.recurringGivingBaseUrl);
    destination.searchParams.set('iswhitelabel', 'true');
    if (orgId) destination.searchParams.set('ownerId', orgId);
    if (this.emailId) destination.searchParams.set('emailid', this.emailId);
    if (this.actionId) destination.searchParams.set('actionid', this.actionId);
    // Keep the giving flow in this tab so popup restrictions cannot block it.
    window.location.assign(destination.toString());
  }

  redirectToFutureDonation(orgId: any, qrId: any) {
    const URL = environment.website_domain;
    const base = `https://${URL}.com/individual/pledgedonation/${qrId}?iswhitelabel=true`;
    const redirectingURL = (this.emailId && this.actionId) ? `${base}&emailid=${this.emailId}&actionid=${this.actionId}` : `${base}&ownerId=${orgId}`;
    window.open(redirectingURL, "_blank");
  }

  redirectToSponsor(orgId: any, qrId: any) {
    const URL = environment.website_domain;
    const base = `https://${URL}.com/sponsor/${orgId}/${qrId}`;
    const redirectingURL = (this.emailId && this.actionId) ? `${base}?emailid=${this.emailId}&actionid=${this.actionId}` : base;
    window.open(redirectingURL, "_blank");
  }

  selectCampaign(qrcode_id: string, owner_id: string) {
    this.qrcode_id = qrcode_id;
    let url = `/campaign?qrcode_id=${this.qrcode_id}&organizationid=${owner_id}`;
    if (this.router.url.includes('giveanywhere')) url = `/giveanywhere?qrcode_id=${this.qrcode_id}&organizationid=${owner_id}`;
    else if (this.router.url.includes('givenow')) url = `/givenow?qrcode_id=${this.qrcode_id}&organizationid=${owner_id}`;
    else if (this.router.url.includes('gogive')) url = `/gogive?qrcode_id=${this.qrcode_id}&organizationid=${owner_id}`;
    if (this.emailId) url += '&emailid=' + this.emailId;
    if (this.actionId) url += '&actionid=' + this.actionId;
    this.isCampaignReadMoreRefresh = false;
    const ele = document.querySelector("#mvLTabs");
    this.common.scrollTo(ele);
    this.router.navigateByUrl(url);
  }

  showVideo(videoURl: any) {
    this.showVideoFlag = !this.showVideoFlag;
    this.youtubeVideoUrl = this.getTrustedVideoURL(videoURl);
  }

  getTrustedVideoURL(videoURl: any): SafeResourceUrl {
    let srclink = videoURl;
    if (srclink.startsWith('https://www.youtube.com/watch?v=')) {
      let embedlink = srclink.replace('watch?v=', 'embed/');
      return this.domSanitizer.bypassSecurityTrustResourceUrl(embedlink + '?loop=1&autoplay=1&mute=0');
    } else if (srclink.startsWith('https://youtu.be')) {
      let embedlink = srclink.replace('https://youtu.be', 'https://www.youtube.com/embed/');
      return this.domSanitizer.bypassSecurityTrustResourceUrl(embedlink + '?loop=1&autoplay=1&mute=0');
    } else {
      return this.domSanitizer.bypassSecurityTrustResourceUrl(srclink);
    }
  }

  getBulletinImages(organizationid: string) {
    this.campaignService.getBulletinImage(organizationid).pipe(takeUntil(this.campaignSelectionChanged)).subscribe(
      res => {
        if (res && res.images && res.images.length > 0) {
          this.setBulletinImages(res);
        } else {
          this.clearImages();
        }
      },
      () => this.clearImages()
    );
  }

  downloadQrCode(qrCodeUrl: any) {
    window.saveAs(qrCodeUrl, 'QrCode');
  }

  downloadPoster(posterURL: any) {
    saveAs(posterURL, "poster.pdf");
  }

  onRowSelected(index: any) {
    if (index && index['qrcode_id'] && index['owner_id']) {
      this.selectCampaign(index['qrcode_id'], index['owner_id']);
    }
  }

  pageViewChange(fromType: string) {
    if (fromType == 'isSinglePageView') this.isAllCampaignView = !this.isSinglePageView;
    else if (fromType == 'isAllCampaignView') this.isSinglePageView = !this.isAllCampaignView;
  }

  async getTransactionData() {
    const selectedCampaign = this.campaign;
    try {
      this.isRecentGiftsLoading = true;
      let filterQuery = "(campaign = '" + this.campaign.campaign?.replace(/'/g, "''") + "' or campaignId = '" + this.campaign.qrcode_id + "' ) and organizationid = '" + this.campaign.owner_id + "' and transactionDate is not null ";
      let query = "SELECT * FROM transactionreport where " + filterQuery + " order by transactionDate desc nulls last limit 5";
      let request = { "sql_statement": query, "data_source": "postgres" };
      let resultData: any = await this.sqlService.getQueryResultAsync(request);

      this.donataionData = [];
      let resultDataAlter = [];
      const defaultProfileImage = '/assets/images/profile-holder.png';

      for (var i = 0; i < resultData?.data_set?.length; i++) {
        let row = resultData?.data_set[i];
        const normalizedRow: Record<string, any> = {};
        Object.keys(row || {}).forEach(key => normalizedRow[key.toLowerCase()] = row[key]);
        const giverName = normalizedRow['givername'];
        const donorName = typeof giverName === 'string' ? giverName.trim() : '';
        const rawTransactionDate = normalizedRow['transactiondate'];
        const parsedTransactionDate = rawTransactionDate ? new Date(rawTransactionDate) : null;
        let data: any = {
          transactionDate: parsedTransactionDate && !isNaN(parsedTransactionDate.getTime()) ? parsedTransactionDate : null,
          transactionDateDemo: rawTransactionDate,
          campaignName: normalizedRow['campaign'],
          donorName: donorName || 'Anonymous',
          email: normalizedRow['giveremail'],
          amount: normalizedRow['giveamount'] ? parseFloat(normalizedRow['giveamount']) : 0.0,
          processingFee: normalizedRow['processingfee'] ? parseFloat(normalizedRow['processingfee']) : 0.0,
          isRecurring: normalizedRow['recurring'] ? (/true/).test(normalizedRow['recurring']) : false,
          profileImage: normalizedRow['payerprofileimage'] || defaultProfileImage,
          donationType: normalizedRow['campaigntype'],
        };
        data.payType = data.isRecurring ? "Recurring" : "One time";
        data.totalAmount = data.amount - data.processingFee;
        if (data.donationType?.trim() == 'offering') data.donationType = 'donate';
        resultDataAlter.push(data);
      }
      this.donataionData = resultDataAlter;
      this.isRecentGiftsLoading = false;
    } catch (e) {
      this.isRecentGiftsLoading = false;
    }
  }

  getBulletnVideos(organizationid: any) {
  this.campaignService.getBulletinVideos(organizationid).pipe(takeUntil(this.campaignSelectionChanged)).subscribe(
    (res: any[]) => {

      const newVideos: any[] = [];

      if (res && res.length > 0) {
        res.forEach((v: any, i: number) => {

          if (v?.video_url?.trim()) {
            newVideos.push({
              name: v.name || `Video ${i + 1}`,
              video_url: v.video_url,
              video_url_safe: this.getTrustedVideoURL(v.video_url.trim())
            });
          }

        });
      }

      this.bulletinVideosData = newVideos;
      this.showVideosSection = newVideos.length > 0;
    },

    () => this.clearVideos()
  );
}

  clearVideos() {
    this.bulletinVideosData = [];
    this.showVideosSection = false;
  }

  getCampaignUpdates(campaignId: any) {
    this.isCampaignUpdateLoading = true;
    this.campaignService.getCampaignUpdates(campaignId).pipe(takeUntil(this.campaignSelectionChanged)).subscribe(
      (res: any) => {
        this.isCampaignUpdateLoading = false;
        if (res && res.length > 0) {
          this.campaignUpdatesData = res.sort((a: any, b: any) => {
            return (Date.parse(b.create_date) || 0) - (Date.parse(a.create_date) || 0);
          });
        }
      },
      error => { this.isCampaignUpdateLoading = false; }
    );
  }

  currentImageIndex2 = 0;
  currentVideoIndex2 = 0;

  setDefaultBulletinImages(bulletinDefaultData: any) {
    this.bulletinImageData = [];
    if (bulletinDefaultData && bulletinDefaultData.length > 0) {
      bulletinDefaultData.forEach((element: any) => {
        if (element?.bulletin_type === 'image' && element?.bulletin_data && element.bulletin_data.trim()) {
          this.bulletinImageData.push({ Url: element.bulletin_data });
        }
      });
      this.currentImageIndex = 0;
    }
    this.showImagesSection = this.bulletinImageData.length > 0;
  }

  setBulletinImages(imagesData: any) {

  const newImages: any[] = [];

  if (imagesData?.images?.length) {
    imagesData.images.forEach((img: { Url: string; name?: string }) => {
      if (img?.Url?.trim()) {
        newImages.push({
          Url: img.Url
        });
      }
    });
  }

  this.bulletinImageData = newImages;
  this.showImagesSection = newImages.length > 0;

  this.imageSliderKey++;

  // Let Angular create the new ngxSlickItem elements
  setTimeout(() => {
    this.refreshImageSlider();
  }, 100);
}

private refreshImageSlider(): void {

  if (!this.imageSlider) {
    return;
  }

  try {

    // Destroy current Slick instance
    if (this.imageSlider.initialized) {
      this.imageSlider.unslick();
    }

    // Re-create Slick after Angular has rendered bulletinImageData
    setTimeout(() => {
      if (this.bulletinImageData?.length) {
        this.imageSlider.initSlick();
      }
    }, 50);

  } catch (error) {
    console.error('Image slider refresh error:', error);
  }
}

  clearImages() {
    this.bulletinImageData = [];
    this.showImagesSection = false;
  }

  slideImages(direction: 'prev' | 'next') {
    const slider = document.querySelector('.image-slider') as HTMLElement;
    if (!slider) return;
    const scrollAmount = 300 + 16;
    slider.scrollLeft += direction === 'next' ? scrollAmount : -scrollAmount;
  }

  setDefaultBulletinVideos(bulletinDefaultData: any) {

  const videosData = bulletinDefaultData?.filter(
    (x: any) =>
      x?.bulletin_type === 'video' &&
      x?.bulletin_data?.trim()
  ) || [];

  this.bulletinVideosData = videosData.map(
    (video: any, index: number) => ({
      name: video.name || `Video ${index + 1}`,
      video_url: video.bulletin_data,
      video_url_safe: this.getTrustedVideoURL(
        video.bulletin_data.trim()
      )
    })
  );

  this.currentVideoIndex = 0;
  this.showVideosSection = this.bulletinVideosData.length > 0;
}

  slideVideos(direction: 'prev' | 'next') {
    const slider = document.querySelector('.video-slider') as HTMLElement;
    if (!slider) return;
    slider.scrollLeft += direction === 'next' ? 416 : -416;
  }

  updateAutoplay(url): SafeResourceUrl {
    if (!url) return '';
    const newUrl = url.changingThisBreaksApplicationSecurity
      .replace('autoplay=1', 'autoplay=0')
      .replace('mute=1', 'mute=0');
    return this.domSanitizer.bypassSecurityTrustResourceUrl(newUrl);
  }

  afterChange(e) { }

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

  getHeaderBackgroundColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { background: theme.header_background_color, opacity: 1 };
  }

  getHeaderFontColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { 'font-size': 'clamp(1.875rem, 1.5426rem + 1.0638vw, 2.5rem)', 'font-weight': 'bold', 'color': `${theme?.header_text_color}` };
  }

  getTabButtonStyles(isActive: boolean) {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return isActive
      ? { 'background-color': `${theme?.active_button_background_color}`, 'color': `${theme?.active_button_text_color}`, 'border-bottom': `3px solid ${theme?.active_button_background_color}` }
      : { 'background-color': 'transparent', 'color': `${theme?.inactive_button_text_color}` };
  }

  getAccentBackgroundColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { 'background': `${theme?.accent_background_color}`, 'padding': '50px 0px' };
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
    const theme22 = { ...this.defaultBrandTheme, ...this.brandTheme };
    const color22 = theme22.social_media_button_background_color;
    return { 'background': this.addAlpha(color22, 0.1), 'border-left': `4px solid ${color22}`, 'padding': '20px', 'font-size': '24px', 'font-style': 'italic', 'font-weight': '300' };
  }

  getTaglineStyleColor() {
    return { 'color': `${this.brandTheme?.social_media_button_background_color}`, 'font-size': '18px 3vw 30px', 'font-weight': '500' };
  }

  getAccentBackgroundGdentColor() {
    return { 'background': `linear-gradient(90deg, ${this.brandTheme?.accent_background_color}, transparent)` };
  }

  getSocialMediaIconBackgroundColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { 'background': `${theme.social_media_button_background_color}`, 'color': '#FFFFFF', 'fill': '#FFFFFF' };
  }

  getFooterTitleTextColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { 'background': `${theme?.footer_background_color}`, 'color': `${theme?.footer_text_color}`, 'position': 'relative', 'z-index': 1, 'padding-right': '10px' };
  }

  getFooterBackgroundColor() {
    const theme = { ...this.defaultBrandTheme, ...this.brandTheme };
    return { 'background': `${theme?.footer_background_color}` };
  }

  toggleSocial() {
    this.isSocialOpen = !this.isSocialOpen;
  }
}
