import { HttpClient } from '@angular/common/http';
import { EventEmitter, Inject, Injectable } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { map } from 'rxjs/operators';
import { Router } from '@angular/router';
import { DOCUMENT } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class CommonService {
  public isCampaignDataLoading: boolean = false;
  private campaignsData: any; // Adjust type as needed

  private campaignsDataSubject = new BehaviorSubject<any>(null); // Initialize with null or default value
  campaignsData$ = this.campaignsDataSubject.asObservable();

  private metaDataSubject = new BehaviorSubject<any>(null);
  metaData$ = this.metaDataSubject.asObservable();

  domain_url = environment.domain_url;

  constructor(
    @Inject(DOCUMENT) private document: Document,
    private domSanitizer: DomSanitizer,
    private http: HttpClient,
    private meta: Meta,
    private router: Router,
    private title: Title
  ) { }

  baseUrl = environment.baseUrl;

  isNavigationLinkVisible = false;

  storeCartType = "store";
  eventCartType = "event";
  auctionCartType = "auction";
  raffleCartType = "raffle";
  classCartType = "class"
  storeNavigationData: any = {
    isStoreNavigationLinkVisible: false,
    routerLink: [],
    queryParams: {},
  };
  showNavigationLink() {
    this.isNavigationLinkVisible = true;
  }

  setCampaignsData(data: any): void {
    this.campaignsDataSubject.next(data); // Update the BehaviorSubject with new data
    this.campaignData = data;
  }

  getCartContents(organizationId: string): any {
    const cartData = localStorage.getItem(this.raffleCartKey);
    if (!cartData) return null;

    try {
      const parsedCart = JSON.parse(cartData);
      return parsedCart.organization_id === organizationId ? parsedCart : null;
    } catch (e) {
      return null;
    }
  }

  classNavigationData: any = {
    isClassNavigationLinkVisible: false,
    routerLink: [],
    queryParams: {},
  };

  eventNavigationData: any = {
    isEventNavigationLinkVisible: false,
    routerLink: [],
    queryParams: {},
  };

  auctionNavigationData: any = {
    isAuctionNavigationLinkVisible: false,
    routerLink: [],
    queryParams: {},
  }
  raffleNavigationData: any = {
    isRaffleNavigationLinkVisible: false,
    routerLink: [],
    queryParams: {},
  };

  communityNavigationData: any = {
    isCommunityNavigationLinkVisible: false,
    routerLink: [],
    queryParams: {},
  }

  setStoreNavigationLinkData(linkVisible: boolean, routerLink: any, queryParams: any) {
    this.storeNavigationData.isStoreNavigationLinkVisible = linkVisible;
    this.storeNavigationData.routerLink = routerLink;
    this.storeNavigationData.queryParams = queryParams;
  }

  setEventNavigationLinkData(linkVisible: boolean, routerLink: any, queryParams: any) {
    this.eventNavigationData.isEventNavigationLinkVisible = linkVisible;
    this.eventNavigationData.routerLink = routerLink;
    this.eventNavigationData.queryParams = queryParams;
  }

  setClassNavigationLinkData(linkVisible: boolean, routerLink: any, queryParams: any) {
    this.classNavigationData.isClassNavigationLinkVisible = linkVisible;
    this.classNavigationData.routerLink = routerLink;
    this.classNavigationData.queryParams = queryParams;
  }

  setAuctionNavigationLinkData(linkVisible: boolean, routerLink: any, queryParams: any) {
    this.auctionNavigationData.isAuctionNavigationLinkVisible = linkVisible;
    this.auctionNavigationData.routerLink = routerLink;
    this.auctionNavigationData.queryParams = queryParams;
  }

  setRaffleNavigationLinkData(linkVisible: boolean, routerLink: any, queryParams: any) {
    this.raffleNavigationData.isRaffleNavigationLinkVisible = linkVisible;
    this.raffleNavigationData.routerLink = routerLink;
    this.raffleNavigationData.queryParams = queryParams;
  }

  setCommunityNavigationLinkData(linkVisible: boolean, routerLink: any, queryParams: any) {
    this.communityNavigationData.isCommunityNavigationLinkVisible = linkVisible;
    this.communityNavigationData.routerLink = routerLink;
    this.communityNavigationData.queryParams = queryParams;
  }


  markAsTouchedFormControl(formGroup: FormGroup) {
    for (let inner in formGroup.controls) {
      formGroup.get(inner).markAsTouched();
      formGroup.get(inner).markAsDirty();

    }
    this.scrollToError()
  }

  scrollTo(el: Element): void {
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  scrollToError(): void {
    const firstElementWithError = document.querySelector('.ng-invalid[formControlName]');
    this.scrollTo(firstElementWithError);
  }

  setUpNavigationMenu(campaignsData: any, id: any, fetchedParams: any) {
    if (campaignsData) {
      if (campaignsData?.account_type == "user") {

        // go back
        this.isNavigationLinkVisible = false;
      }
      else if (campaignsData?.account_type == "organization") {
        this.isNavigationLinkVisible = true;
        if (campaignsData.available_services?.length > 0) {
          let isStoreAvailableData: any = [];
          let isEventAvailableData: any = [];
          let isAuctionAvailableData: any = [];
          let isRaffleAvailableData: any = [];
          let isClassAvailableData: any = [];
          let isCommunityAvailableData: any = [];

          isEventAvailableData = campaignsData.available_services.filter((s: any) => {
            return s.Key == "event" && s.Value
          })

          isClassAvailableData = campaignsData.available_services.filter((s: any) => {
            return s.Key == "class" && s.Value
          })

          isStoreAvailableData = campaignsData.available_services.filter((s: any) => {
            return s.Key == "store" && s.Value
          })

          isAuctionAvailableData = campaignsData.available_services.filter((s: any) => {
            return s.Key == "auction" && s.Value
          })

          isRaffleAvailableData = campaignsData.available_services.filter((s: any) => {
            return s.Key == "raffle" && s.Value
          })

          isCommunityAvailableData = campaignsData.available_services.filter((s: any) => {
            return s.Key == "community" && s.Value
          })

          this.setEventNavigationLinkData(false, [], fetchedParams);
          this.setStoreNavigationLinkData(false, [], fetchedParams);
          this.setAuctionNavigationLinkData(false, [], fetchedParams);
          this.setClassNavigationLinkData(false, [], fetchedParams);
          this.setCommunityNavigationLinkData(false, [], fetchedParams);
          if (isStoreAvailableData && isStoreAvailableData.length > 0) {
            if (campaignsData.storefronts?.length > 0) {
              // create store link for header menu
              campaignsData.storefronts = campaignsData.storefronts.filter((x: any) => {
                return x.open
              });

              let isOpenStoreAny = campaignsData.storefronts.some((x: any) => {
                return x.open
              });
              if (isOpenStoreAny) {
                let storefront_id = campaignsData.storefronts[0].storefront_id;
                if (id) {

                  storefront_id = id;
                }
                this.setStoreNavigationLinkData(true, ['/shop', storefront_id], fetchedParams);
              } else {
                this.setStoreNavigationLinkData(true, ['/shop'], fetchedParams);
              }
            }
          }
          if (isEventAvailableData && isEventAvailableData.length > 0) {
            this.setEventNavigationLinkData(true, ['/event'], fetchedParams);
          }
          if (isAuctionAvailableData && isAuctionAvailableData.length > 0) {
            this.setAuctionNavigationLinkData(true, ['/auction'], fetchedParams);
          }

          if (isRaffleAvailableData && isRaffleAvailableData.length > 0) {
            this.setRaffleNavigationLinkData(true, ['/raffle'], fetchedParams);
          }

          if (isClassAvailableData && isClassAvailableData.length > 0) {
            this.setClassNavigationLinkData(true, ['/class'], fetchedParams);
          }

          if (isCommunityAvailableData && isCommunityAvailableData.length > 0) {
            this.setCommunityNavigationLinkData(true, ['/community'], fetchedParams);
          }
        }
      }
    }
  }


  getCart(organizationId: any, type: string) {
    if (type == this.storeCartType) {
      let data = localStorage.getItem(this.productCartKey);
      if (data) {
        try {
          let cartData = JSON.parse(data);
          if (organizationId == cartData.organization_id) {
            return cartData;
          }

        }
        catch (e) {
          this.emptyCart(type);
        }


      }
    }
    else if (type == this.classCartType) {
      let data = localStorage.getItem(this.classCartKey);
      if (data) {
        try {
          let cartData = JSON.parse(data);
          if (organizationId == cartData.organization_id) {
            return cartData;
          }

        }
        catch (e) {
          this.emptyCart(type);
        }


      }
    }
    else if (type == this.eventCartType) {
      let data = localStorage.getItem(this.eventCartKey);
      if (data) {
        try {
          let cartData = JSON.parse(data);
          if (organizationId == cartData.organization_id) {
            return cartData;
          }

        }
        catch (e) {
          this.emptyCart(type);
        }


      }
    }
    else if (type == this.auctionCartType) {
      let data = localStorage.getItem(this.auctionCartKey);
      if (data) {
        try {
          let cartData = JSON.parse(data);
          if (organizationId == cartData.organization_id) {
            return cartData;
          }

        }
        catch (e) {
          this.emptyCart(type);
        }


      }
    }
    else if (type == this.raffleCartType) {
      let data = localStorage.getItem(this.raffleCartKey);
      if (data) {
        try {
          let cartData = JSON.parse(data);
          if (organizationId == cartData.organization_id) {
            return cartData;
          }

        }
        catch (e) {
          this.emptyCart(type);
        }


      }
    }

    return null;

  }

  addToCart(data: any, type: string) {
    let cartData = JSON.stringify(data);
    if (type == this.storeCartType) {
      localStorage.setItem(this.productCartKey, cartData);
    }
    else if (type == this.eventCartType) {
      localStorage.setItem(this.eventCartKey, cartData);
    }
    else if (type == this.auctionCartType) {
      localStorage.setItem(this.auctionCartKey, cartData);
    }
    else if (type == this.raffleCartType) {
      localStorage.setItem(this.raffleCartKey, cartData);
    }
    else if (type == this.classCartType) {
      localStorage.setItem(this.classCartKey, cartData);
    }
  }

  emptyCart(type: string) {
    if (type == this.storeCartType) {
      localStorage.removeItem(this.productCartKey);
    }
    else if (type == this.eventCartType) {
      localStorage.removeItem(this.eventCartKey);
    }
    else if (type == this.auctionCartKey) {
      localStorage.removeItem(this.auctionCartKey);
    }
    else if (type == this.raffleCartType) {
      localStorage.removeItem(this.raffleCartKey);
    }
    else if (type == this.classCartType) {
      localStorage.removeItem(this.classCartKey);
    }
  }
  productCartKey = 'ProductCart';
  eventCartKey = 'EventCart';
  auctionCartKey = 'AuctionCart';
  raffleCartKey = 'RaffleCart';
  classCartKey = 'ClassCart';

  getCartProductBadge(organizationId: any, type: string) {
    let cart: any = this.getCart(organizationId, type);
    if (cart && cart.products && cart.products?.length > 0) {
      return cart.products?.length;
    }
    return 0;
  }

  getTrustedVideoURL(videoURl: any): SafeResourceUrl {
    let srclink = videoURl;

    if (srclink.startsWith('https://www.youtube.com/watch?v=')) {
      let embedlink = srclink.replace('watch?v=', 'embed/')
      let embedlinkFunctions = embedlink + '?loop=1&autoplay=1&mute=1'
      return this.domSanitizer.bypassSecurityTrustResourceUrl(embedlinkFunctions);
    } else if (srclink.startsWith('https://youtu.be')) {
      let embedlink = srclink.replace('https://youtu.be', 'https://www.youtube.com/embed/')
      let embedlinkFunctions = embedlink + '?loop=1&autoplay=1&mute=1'
      return this.domSanitizer.bypassSecurityTrustResourceUrl(embedlinkFunctions);
    }
    else {
      return this.domSanitizer.bypassSecurityTrustResourceUrl(srclink);
    }
  }

    getCartClassBadge(organizationId: any, type: string) {
    let cart: any = this.getCart(organizationId, type);
    if (cart && cart.classTypes && cart.classTypes?.length > 0) {
      return cart.classTypes?.length;
    }
    return 0;
  }

  getCartEventBadge(organizationId: any, type: string): number {
    const cart: any = this.getCart(organizationId, type);

    if (!cart) {
      return 0;
    }

    const ticketCount = Array.isArray(cart.ticketTypes)
      ? cart.ticketTypes.reduce(
          (total: number, item: any) =>
            total + Math.max(0, Number(item?.quantity ?? 1) || 0),
          0
        )
      : 0;

    const sponsorshipCount = Array.isArray(cart.sponsorshipPackages)
      ? cart.sponsorshipPackages.reduce(
          (total: number, item: any) =>
            total + Math.max(0, Number(item?.quantity ?? 1) || 0),
          0
        )
      : 0;

    return ticketCount + sponsorshipCount;
  }

  // getCartEventBadge(organizationId: any, type: string) {
  //   let cart: any = this.getCart(organizationId, type);
  //   if (cart && cart.ticketTypes && cart.ticketTypes?.length > 0) {
  //     return cart.ticketTypes?.length;
  //   }
  //   return 0;
  // }

  getCartRaffleBadge(organizationId: any, type: string) {
    let cart: any = this.getCart(organizationId, type);
    if (cart && cart.raffles && cart.raffles?.length > 0) {
      return cart.raffles?.length;
    }
    return 0;
  }

  updateActionTracking(organization_Id, emailId, actionId, action_page) {
    const payload = {
      account_id: organization_Id,
      email_id: emailId,
      action_id: actionId,
      action_tracking: {
        action_id: actionId,
        //action_name: "Donation",
        action_page: action_page,
        action_amount: 0,
        action_outcome: ""
      }
    };
    const body = payload;
    return this.http.put(`${this.baseUrl}/organization/tracking/email/${emailId}/status`, body).pipe(map(res => res));
  }

  public getActionTracking(emailid: any, actionData: any): Observable<any> {
    const body = actionData;
    return this.http.put(`${this.baseUrl}/organization/tracking/email/${emailid}/status`, body).pipe(map(res => res));
  }

  public applyPromoCodes(organizationId: any, promoCodeData: any) {
    const body = promoCodeData;
    return this.http.post(`${this.baseUrl}/organization/${organizationId}/promocodes/discount`, body).pipe(map(res => res));
  }

  campaignData: any;
  getCampaignInfoEventTrigger() {
    return this.campaignInfoEventTrigger;
  }

  campaignInfoEventTrigger: EventEmitter<any> = new EventEmitter<any>();
  emitCampaignInfo(data: any) {
    this.campaignInfoEventTrigger.emit(data);
    if (data.data) {
      this.campaignData = data.data;
    }
  }

  public getReferralLink(account_id: any) {
    return this.http.get(`${this.baseUrl}/${account_id}/referral/link`);
  }

  public getReferralProgram(programId: any) {
    return this.http.get(`${this.baseUrl}/referral/program/${programId}`);
  }

  public getLongUrl(shortCode: string) {
    return this.http.get(`${this.baseUrl}/data/tinyurl/${shortCode}`);
  }

  getTinyUrl(shortCode: string, currentPageUrl: string): string {
    if (shortCode?.trim()) {
      return `${environment.tinyurl_domain_url}/${shortCode}`;
    } else {
      return currentPageUrl;
    }
  }

  getSpotlightData() {
    return this.http.get(`${this.baseUrl}/give/spotlight`)
  }

  checkIfURLHasQueryString(url: any) {
    return url?.includes('?')
  }

  getURLForWithQueryStriingJoiner(url: any) {
    return this.checkIfURLHasQueryString(url) ? '&' : '?';
  }

  getAttachQueryWithURL(url: any, params: any) {
    let queryString = new URLSearchParams(params).toString();
    return `${url}${this.getURLForWithQueryStriingJoiner(url)}${queryString}`;

  }

  private additionalInfoKey = 'gany_additional_info';
  classAdditionalInfoKey = 'ClassAdditionalInfo';
  eventAdditionalInfoKey = 'EventAdditionalInfo';
  ticketTypeAdditionalInfoKey = 'TicketTypeAdditionalInfo';

  getAllAdditionalInfo(organizationId: any): any {
    const data = localStorage.getItem(this.additionalInfoKey);
    if (data) {
      try {
        let additionalInfo = JSON.parse(data);
        if (organizationId == additionalInfo.organization_id) {
          return additionalInfo;
        }
      } catch (e) {
        this.clearAllAdditionalInfo();
      }
    }

    return {
      organization_id: organizationId, [this.classAdditionalInfoKey]: {}, [this.eventAdditionalInfoKey]: {}
    };
  }

  saveAllAdditionalInfo(data: any): void {
    const serialized = JSON.stringify(data);
    localStorage.setItem(this.additionalInfoKey, serialized);
  }

  addAdditionalInfo(organizationId: any, moduleType: string, moduleId: string, tickettypeid: string, info: any): void {
    const all = this.getAllAdditionalInfo(organizationId);
    if (moduleType == 'class') {
      if (!all[this.classAdditionalInfoKey]) {
        all[this.classAdditionalInfoKey] = {};
      }
      all[this.classAdditionalInfoKey][moduleId] = info;
    } else if (moduleType == 'event') {
      if (!all[this.eventAdditionalInfoKey]) {
        all[this.eventAdditionalInfoKey] = {};
      }
      all[this.eventAdditionalInfoKey][moduleId] = info;
    } else if (moduleType == 'tickettype') {
      all[this.eventAdditionalInfoKey] ??= {};
      all[this.eventAdditionalInfoKey][moduleId] ??= {};
      all[this.eventAdditionalInfoKey][moduleId][this.ticketTypeAdditionalInfoKey] ??= {};

      all[this.eventAdditionalInfoKey][moduleId][this.ticketTypeAdditionalInfoKey][tickettypeid] = info;
    }

    this.saveAllAdditionalInfo(all);
  }

  getAdditionalInfo(organizationId: any, moduleType: 'class' | 'event' | 'tickettype', moduleId: string, tickettypeid: string): any {
    const all = this.getAllAdditionalInfo(organizationId);

    if (moduleType === 'class') {
      return all[this.classAdditionalInfoKey]?.[moduleId] || null;
    }
    else if (moduleType === 'event') {
      return all[this.eventAdditionalInfoKey]?.[moduleId] || null;
    }
    else if (moduleType === 'tickettype') {
      return all[this.eventAdditionalInfoKey]?.[moduleId]?.[this.ticketTypeAdditionalInfoKey]?.[tickettypeid] || null;
    }

    return null;
  }

  removeAdditionalInfo(organizationId: any, moduleType: 'class' | 'event' | 'tickettype', moduleId: string, tickettypeid: string): void {
    const all = this.getAllAdditionalInfo(organizationId);

    if (moduleType === 'class' && all[this.classAdditionalInfoKey]?.[moduleId]) {
      delete all[this.classAdditionalInfoKey][moduleId];
    }
    else if (moduleType === 'event' && all[this.eventAdditionalInfoKey]?.[moduleId]) {
      delete all[this.eventAdditionalInfoKey][moduleId];
    }
    else if (moduleType === 'tickettype' && all[this.eventAdditionalInfoKey]?.[moduleId]?.[this.ticketTypeAdditionalInfoKey]?.[tickettypeid]) {
      delete all[this.eventAdditionalInfoKey][moduleId][this.ticketTypeAdditionalInfoKey][tickettypeid];
    }

    this.saveAllAdditionalInfo(all);
  }

  clearAllAdditionalInfo(): void {
    localStorage.removeItem(this.additionalInfoKey);
  }

  applyGlobalTheme(theme: any) {
    const css = `
      /* 1. Header & Hero Section */
      .hero-section-bg-color {
        background: ${theme.header_background_color} !important;
        opacity: 1 !important;
      }

      .dividerSplit{
        background :  ${theme.accent_background_color} !important;
      }

      .banner-txt-color {
        font-size: clamp(1.875rem, 1.5426rem + 1.0638vw, 2.5rem) !important;
        font-weight: bold !important;
        color: ${theme.header_text_color} !important;
      }

      .ribbon-bg-color {
        background: ${theme.ribbon_background_color} !important;
      }
      
      .ribbon-txt-color p {
        color: ${theme.ribbon_text_color} !important;
      }
      
      /* 2. Accent Sections (Updates/Bulletin) */
      .data-section-bg-color {
        background: ${theme.accent_background_color} !important;
        padding: 50px 0px !important;
      }
      
      /* 3. Navigation Buttons & Tabs - UPDATED FOR BANNER COLOR */
      .nav-tab-button {
        background-color: transparent !important;
        /* Using Banner Color for text and border when inactive */
        color: ${theme.active_button_background_color} !important; 
        border: 1px solid ${theme.active_button_background_color} !important;
        border-radius: 4px; /* Optional: matches your UI kit */
        transition: all 0.2s ease-in-out;
        padding: 8px 16px;
        display: inline-block;
      }

      /* Hover effect: transitions to the active button colors */
      .nav-tab-button:hover {
        background-color: ${theme.active_button_background_color} !important;
        color: ${theme.active_button_text_color} !important;
        border-color: ${theme.active_button_background_color} !important;
        cursor: pointer;
      }

      /* Active State */
      .nav-tab-button.active {
        background-color: ${theme.active_button_background_color} !important;
        color: ${theme.active_button_text_color} !important;
        border-color: ${theme.active_button_background_color} !important;
      }

      /* 4. Social Media Icons */
      .social-media-icon-bg-color {
        background: ${theme.social_media_button_background_color} !important;
        color: #FFFFFF !important;
        fill : #FFFFFF !important;
      }

      /* 5. Footer Styles */
      .list-title-bg-color {
        background: ${theme.footer_background_color} !important;
      }

      .list-header-txt-color {
        background: ${theme.footer_background_color} !important;
        color: ${theme.footer_text_color} !important;
        position: relative !important;
        z-index: 1 !important;
        padding-right: 10px !important;
      }
    `;

    let styleElement = this.document.getElementById('dynamic-brand-theme') as HTMLStyleElement;
    if (!styleElement) {
      styleElement = this.document.createElement('style');
      styleElement.id = 'dynamic-brand-theme';
      this.document.head.appendChild(styleElement);
    }
    styleElement.textContent = css;
  }

  public getOrganizationSponsorshipPackages(organizationId: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationId}/sponsorship/packages`).pipe(map(res => res));
  }

  public getOrganizationModuleList(organizationId: any, module: any): Observable<any> {
    return this.http.get(`${this.baseUrl}/organization/${organizationId}/${module}`).pipe(map(res => res));
  }

  // /organization/{organizationid}/tickets
  // /organization/{organizationid}/auctions
  // /organization/{organizationid}/raffles
}
