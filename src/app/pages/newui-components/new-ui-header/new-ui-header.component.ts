import { Component, ElementRef, HostListener, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { SidebarComponent } from '@syncfusion/ej2-angular-navigations';
import { AuthenticationService } from '../../../services/authentication.service';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';
import { environment } from '../../../../environments/environment';
import { filter } from 'rxjs/operators';
import { AccountService } from '../../../services/account.service';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { HandleErrors, ToastMessage } from '../../../_helpers/commonfunction';
import { Util } from '../../../_helpers/util';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-new-ui-header',
  templateUrl: './new-ui-header.component.html',
  styleUrls: ['./new-ui-header.component.css']
})
export class NewUiHeaderComponent implements OnInit, OnDestroy {
  @Input() eventsPresentation = false;
  fatchedParams: any;
  sub: any
  qrId: any;
  homeActive: boolean = false
  aboutActive: boolean = false
  isMobileMenuOpen: boolean = false;
  isMoreMenuOpen = false;

  toggleMoreMenu(): void {
    this.isMoreMenuOpen = !this.isMoreMenuOpen;
  }

  @HostListener('document:click', ['$event'])
  closeMoreMenuOutside(event: MouseEvent): void {
    const menu = this.elementRef.nativeElement.querySelector('.moreiconsParentmenu');
    if (!menu?.contains(event.target as Node)) this.isMoreMenuOpen = false;
  }

  @HostListener('keydown.escape')
  closeMoreMenu(): void {
    this.isMoreMenuOpen = false;
    const focused = this.elementRef.nativeElement.ownerDocument.activeElement;
    if (this.elementRef.nativeElement.querySelector('.moreiconsParentmenu')?.contains(focused)) {
      (focused as HTMLElement)?.blur();
    }
  }
  campaignsData: any;
  storeId: any;
  campaign: any;
  showMyAccountMenu: boolean = false;
  isEmbedded = false;

  @ViewChild('sidebar') sidebar?: SidebarComponent;
  public closeOnDocumentClick: boolean = true;
  public type: string = 'Over';
  public target: string = '.content';
  public enablePersistence: boolean = true;
  currentUrl = "";
  campaignDataEventSubscription: any;
  public onCreated(args: any) {
    (this.sidebar as SidebarComponent).element.style.visibility = '';
  }
  btnClick() {
    (this.sidebar as SidebarComponent).position = "Right";
    this.sidebar?.show();
  }
  closeClick() {
    this.sidebar?.hide();
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
    this.isMoreMenuOpen = false;
  }
  private modalRef: NgbModalRef;

  availableServiceInfo: any[] = [];
  availableServiceMap: { [key: string]: { banner_title: string, banner_icon: string } } = {};

  defaultTheme: any = {
    "name": "default",
    "header_background_color": "#663399",
    "header_text_color": "#FFFFFF",
    "ribbon_background_color": "#0DB95D",
    "ribbon_text_color": "#FFFFFF",
    "accent_background_color": "#FAFAFA",
    "active_button_background_color": "#502488",
    "inactive_button_text_color": "#502488",
    "active_button_text_color": "#FFFFFF",
    "social_media_button_background_color": "#663399",
    "footer_background_color": "#663399",
    "footer_text_color": "#FFFFFF",
    "type": "platform"
  }

  constructor(
    private elementRef: ElementRef<HTMLElement>,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private campaignService: CampaignService,
    public common: CommonService,
    public authService: AuthenticationService,
    private accountService: AccountService,
    private modalService: NgbModal,
    private handleErrors: HandleErrors,private spinnerService: NgxSpinnerService,
    private toastMessage: ToastMessage
  ) {
    router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    )
      .subscribe((event: any) => {
        this.currentUrl = event?.url;
        this.closeMobileMenu();
        // Only fetch if campaignsData doesn't exist AND not already loading
        if (!this.campaignsData && !this.common.isCampaignDataLoading) {
          if (!this.currentUrl?.split('/')[1]?.startsWith('home')) {
            const hasIndividualId = this.currentUrl.includes('individualid');
            const isReferral = this.currentUrl?.split('/')[1]?.startsWith('referral');
            const isIndSponsor = this.currentUrl?.split('/')[2]?.startsWith('sponsor');
            
            if (!isReferral && !isIndSponsor) {
              // Not referral and not individual sponsor
              this.getDashboardInfo();
            } else if (hasIndividualId && (isReferral || isIndSponsor)) {
              // Referral with individual id or Sponsor with individual id
              this.getProfile();
            }
          }
        }
      });

    this.activatedRoute.queryParams.subscribe(params => {
      this.fatchedParams = params;
    });
  }

  ngOnInit(): void {
    this.spinnerService.show();
    this.authService.getSignInAndSignUpEventTrigger().subscribe((data: any) => {
      if (data?.isIndividualSignUpClicked) {
        this.openSignInModal(false, true);
      }
      else if (data?.isLoginClicked) {
        this.openSignInModal(true, false);
      }
    });

    this.router.events.subscribe(() => {
      const urlTree = this.router.parseUrl(this.router.url);
      const embedded = urlTree.queryParams['embedded'];

      this.isEmbedded = embedded === '1' ;
    });

    this.campaignDataEventSubscription = this.common.getCampaignInfoEventTrigger().subscribe((data: any) => {
      if (!data?.isLoading && data.data) {
        this.campaignsData = data.data;
        this.common.setUpNavigationMenu(data.data, "", this.fatchedParams);
      }
    });

    this.getUserProfile();
  }

  ngOnDestroy(): void {
    this.campaignDataEventSubscription?.unsubscribe();
  }

  getDashboardInfo() {
    // Check if data is already being loaded or exists
    if (this.common.isCampaignDataLoading || this.campaignsData) {
      return;
    }

    if (this.fatchedParams.organizationid) {
      this.common.emitCampaignInfo({ isLoading: true, data: null });
      this.common.isCampaignDataLoading = true;

      this.campaignService.getCampaigns(this.fatchedParams.organizationid, false).subscribe(res => {
        this.campaignsData = res;
        this.common.isCampaignDataLoading = false;
        this.common.emitCampaignInfo({ isLoading: false, data: res });

        const paramsToPass = this.currentUrl.includes('programid')
          ? this.filterParams(['programid', 'referral_code'])
          : this.fatchedParams;

        this.common.setUpNavigationMenu(this.campaignsData, "", paramsToPass);

        if (this.campaignsData) {
          this.availableServiceInfo = this.campaignsData?.available_service_info;
          this.availableServiceInfo.forEach((service: any) => {
            if (service?.available) {
              this.availableServiceMap[service?.name] = {
                banner_title: service?.banner_title?.trim(),
                banner_icon: service?.banner_icon?.trim(),
              }
            }
          });

          let brandTheme: any = this.campaignsData?.personalization_settings?.selected_theme;
          if (!brandTheme || !this.campaignsData?.personalization_settings) {
            this.common.applyGlobalTheme(this.defaultTheme)
          } else {
            this.common.applyGlobalTheme(brandTheme);
          }

        }
        this.spinnerService.hide();
      }, error => {
        this.spinnerService.hide();
        this.common.isCampaignDataLoading = false;
        this.common.emitCampaignInfo({ isLoading: false, data: null, loadError: true });
        if (!this.router.url.split('?')[0].startsWith('/campaign')) this.handleErrors.HandleError(error);
      });
    }
  }

  private filterParams(keysToExclude: string[]): any {
    return Object.keys(this.fatchedParams)
      .filter(key => !keysToExclude.includes(key))
      .reduce((obj, key) => {
        obj[key] = this.fatchedParams[key];
        return obj;
      }, {});
  }

  getIndividualDashboardInfo() {
    this.campaignService.getIndividualCampaigns(this.fatchedParams.organizationid, false).subscribe(res => {
      this.campaignsData = res;
      this.common.setUpNavigationMenu(this.campaignsData, "", this.fatchedParams);
    });
  }

  showHomeBgcolor() { }

  showAboutBgcolor() { }

  redirectToWebsite() {
    let URL = environment.website_domain
    let redirectingURL = `https://` + URL + `.com/home`
    window.open(redirectingURL, "_blank");
  }

  onLogout() {
      this.closeMobileMenu();
    this.userProfileData = null;
    this.authService.onLogout();
    this.authService.emitLogoutEventTrigger({ logout: true });
  }

  signin() {
    let URL = environment.website_domain
    let redirectingURL = `https://` + URL + `.com/auth/login`
    window.open(redirectingURL, "_blank");
  }

  signup() {
    let URL = environment.website_domain
    let redirectingURL = `https://` + URL + `.com/signup/individualsignup`
    window.open(redirectingURL, "_blank");
  }

  getProfile() {    
    if (this.fatchedParams.individualid) {
      this.accountService.getIndividualProfile(this.fatchedParams.individualid).subscribe(res => {
        this.campaignsData = res;
        this.common.applyGlobalTheme(this.defaultTheme);
        this.common.emitCampaignInfo({ isLoading: false, data: res });
      });
    }
  }

  @ViewChild('signInModal') signInModal: any;

  openSignInModal(isLoginClicked, isIndividualSignUp) {
    this.isLoginClicked = isLoginClicked;
    this.isIndividualSignUp = isIndividualSignUp;
    this.modalRef = this.modalService.open(this.signInModal, {
      backdrop: 'static',
      keyboard: false,
      centered: true
    });
  }

  closeSignInModal(): void {
    if (this.modalRef) {
      this.isForgetPassword = false;
      this.isLoginClicked = false;
      this.isResetPassword = false;
      this.isVerification = false;
      this.isIndividualSignUp = false;
      this.modalRef.close();
    }
  }

  isForgetPassword = false;
  isLoginClicked = false;
  isResetPassword = false;
  isVerification = false;
  isIndividualSignUp = false;

  getSignInResult(data: any) {
    if (data.isCancel) {
      if (data.isForgetPassword) {
        this.isForgetPassword = true;
      }
      else if (data.isSignUp) {
        this.isIndividualSignUp = true;
        return;
      }
      else {
        this.closeSignInModal();
      }
      this.isLoginClicked = false;
    }
    else if (data.isLoggedIn) {
      this.isLoginClicked = false;
      this.closeUpdatePasswordModal();
      this.closeSignInModal();
      this.getUserProfile();
      this.authService.emitSignInResultEventTrigger({ isLoggedIn: true })
    }
  }

  getForgetPasswordResult(data: any) {
    this.isForgetPassword = false;
    if (data.isCancel) {
      this.isLoginClicked = true;
    }
    else if (data.isSuccess) {
      this.isLoginClicked = false;
      this.isResetPassword = true;
    }
  }

  getResetPasswordResult(data: any) {
    this.isResetPassword = false;
    if (data.isCancel) {
      this.isForgetPassword = false;
      this.isLoginClicked = true;
    }
    else if (data.isSuccess) {
      this.isLoginClicked = true;
    }
  }

  getVerificationResult(data: any) {
    this.isVerification = false;
    this.isIndividualSignUp = false;
    if (data.isCancel) {
      this.isLoginClicked = false;
    }
    else if (data.isSuccess) {
      this.isLoginClicked = true;
    }
  }

  getSignUpResult(data: any) {
    this.isIndividualSignUp = false;
    this.isLoginClicked = false;
    if (data.isCancel) {
      if (!this.isLoginClicked) {
        this.closeSignInModal();
      }
    }
    else if (data.isSignUp) {
      this.isVerification = true;
    }
  }

  userProfileData: any;
  getUserProfile() {
    if (this.authService.isUserLoggedIn()) {
      let accountInfo = this.authService.getAccount();
      this.accountService.getUserProfile(accountInfo).subscribe((res: any) => {
        if (res) {
          this.userProfileData = res;
          this.setProfileImage();
        }
      }, error => {
        this.handleErrors.HandleError(error);
        if (error.status == 401) {
          this.onLogout();
        }
      });
    }
  }

  isImageLoading = false;
  setProfileImage() {
    let accountInfo = this.authService.getAccount();
    if (Util.isOrganization(accountInfo.type)) {
      this.userProfileData?.care_ofs?.forEach((element) => {
        let image_url = element.image_url;
        this.isImageLoading = true;
        this.userProfileData.customImageURL = image_url;
      })
    } else {
      this.isImageLoading = true;
      this.userProfileData.customImageURL = this.userProfileData?.image_url;
    }
  }

  onProfileImageLoad(): void {
    this.isImageLoading = false;
  }

  onProfileImageError(): void {
    this.isImageLoading = true;
  }

  getForcePasswordUpdateSignInResult(data) {
    if (data.isForceUpdatePassword) {
      this.openUpdatePasswordModal(data)
    }
  }

  @ViewChild('forceUpdatePasswordModal') forceUpdatePasswordModal: any;
  private forceUpdatePasswordModalRef: NgbModalRef;
  forceUpdatePasswordData: any;

  openUpdatePasswordModal(data) {
    this.forceUpdatePasswordData = data;
    this.forceUpdatePasswordModalRef = this.modalService.open(this.forceUpdatePasswordModal, {
      backdrop: 'static',
      keyboard: false,
      centered: true
    });
  }

  closeUpdatePasswordModal(): void {
    if (this.forceUpdatePasswordModalRef) {
      this.forceUpdatePasswordData = null;
      this.forceUpdatePasswordModalRef.close();
    }
  }

  getForcePasswordUpdateResult(data) {
    if (data.isCancel) {
      this.closeUpdatePasswordModal();
    }
    else if (data.callSignIn) {
      this.forceUpdatePasswordData.signInRequest.new_password = data.updatePasswordFormData.password;
      this.forceUpdatePasswordData.signInRequest.session = this.forceUpdatePasswordData.signInReponse.new_password_required_response.session
      let eventData= {
        callSignIn: data.callSignIn,
        signInRequest: this.forceUpdatePasswordData.signInRequest
      }
      this.authService.emitForceUpdatePasswordEventTrigger(eventData)
    }
  }
}
