import { isPlatformBrowser } from '@angular/common';
import { auctionItemStatus } from '../../../shared/channel-showcase/auction-presentation';
import { finalize } from 'rxjs/operators';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { FacebookService } from '../../../services/facebook.service';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { CarouselButtonVisibility, CarouselSwipeMode } from "@syncfusion/ej2-angular-navigations";
import { NgxSpinnerService } from 'ngx-spinner';
import { CommonService } from '../../../services/common.service';
import { environment } from '../../../../environments/environment';
import { CampaignService } from '../../../services/campaign.service';
import { AuctionService } from '../../../services/auction.service';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { HandleErrors, ToastMessage } from '../../../../app/_helpers/commonfunction';
import { AuthenticationService } from '../../../services/authentication.service';
import { AccountService } from '../../../services/account.service';
// import Swal from 'sweetalert2';

@Component({
  selector: 'app-silentauction',
  templateUrl: './silentauction.component.html',
  styleUrls: ['./silentauction.component.css']
})
export class SilentauctionComponent {
  campaign: any;
  campaignsData: any;
  storeDropDownFields: Object = { text: 'name', value: 'event_id' };
  imageLoad: boolean = false;
  isActive!: number;
  domainName: string = environment.domain;
  faceBookLikeUrl: string = '';
  twitterUrl: string = '';
  whatsappUrl: string = '';
  threadsUrl: string = '';
  nextDoorUrl: string = '';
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
  bulletinImageData: any;
  public buttonsVisibility: CarouselButtonVisibility = "VisibleOnHover";
  public autoPlay: Boolean = false;
  public loop: Boolean = true;
  public carouselSwipe: CarouselSwipeMode = ~CarouselSwipeMode.Touch & ~CarouselSwipeMode.Mouse;
  pageSize = 3;
  campaignViewDataList: any = [];
  currentPage = 1
  isSinglePageView = false;
  isAllCampaignView = false;
  page = false;
  // showMore = false;
  last_index = 60;
  counter = 60;
  maxBidAmount: any;
  current_price: any;
  start_price: any;
  checkoutData: any;
  donataionData: any = [];
  bulletinVideosData: any = [];
  campaignUpdatesData: any = [];

  isCampaignUpdateLoading = false;
  isRecentGiftsLoading = false;
  hoverbtn = true;
  showTxt = "Show More"
  firstCount = 100
  organizationid: any;
  auctionId: any;
  fetchedParams: any;
  auctionData: any;
  banner_url: any;
  banner_title: any;
  auctionList: any = [];
  auction: any = [];
  bidsList: any = [];
  noEventFounds = false;
  bidForm: FormGroup;
  selectEvent: any;
  date: any;
  now: any;
  days: any;
  hours: any;
  minutes: any;
  seconds: any
  targetDate: any;
  targetTime: any;
  difference: number;
  countinueAsGuest = false;
  allowedToCheckout = false;
  cartData: any;
  userShippingAddress: any = [];
  campaignDataEventSubscription: any;

  months: Array<string> = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  event_date: any;
  auctionItems: any;
  auction_img: any;
  itemId: any;
  accountInfo: any;
  selectShippingAddress: null;
  userProfileData: any;
  isbid: boolean = true;
  emailId: any;
  actionId: any;
  currentAuction: any = [];

  constructor(@Inject(PLATFORM_ID) private platformId: object, 
    private auctionService: AuctionService,
    private campaignService: CampaignService,
    private faceBook: FacebookService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    private toastMessage: ToastMessage,
    private handleErrors: HandleErrors,
    public authService: AuthenticationService,
    private domSanitizer: DomSanitizer,
    public common: CommonService,
    private _fb: FormBuilder,
    private spinnerService: NgxSpinnerService,
    private formBuilder: FormBuilder,
    private accountService: AccountService,
    // @Inject(PLATFORM_ID) private _platformId: Object
  ) {
    // this.meta.addTags([
    //   { property: "og:title", content: this.heading },
    //   { property: "og:description", content: this.description },
    //   { property: "og:image", itemprop: "image", content: this.img_url },
    // ])
    this.activatedRoute.queryParams.subscribe((params: any) => {
      if (JSON.stringify(params) !== '{}') {
        this.organizationid = params.organizationid;
        this.qrcode_id = params.qrcode_id;
        this.fetchedParams = params;
        this.itemId = params.itemid
        this.emailId = params.emailid
        this.actionId = params.actionid
      }
    });
    this.activatedRoute.params.subscribe((params) => {
      this.auctionId = params['auctionid'];
      // if (!this.auctionList || this.auctionList.length == 0) {
      //   this.getOrganizationAuction();
      // } else {
      //   let selecAuctionDataList = this.auctionList?.filter((x: any) => {
      //     return x.auctionId == this.auctionId;
      //   });

        // if (selecAuctionDataList && selecAuctionDataList.length > 0) {
        //   this.showEvent(selecAuctionDataList[0], 0);
        // } else {
        //   this.showEvent(this.auctionList[0], 0);
        // }
      // }

    });
  }

  // ngAfterViewInit() {
  //
  //   this.spinnerService.hide();

  // }

  ngOnInit() {
    this.spinnerService.show();
    this.bidForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      first_name: [''],
      last_name: [''],
      bid_price: ['', [Validators.required, this.bidIncrementValidator()]]
    });

    if (!this.organizationid) {
      return;
    }
    // this.getAuctionItemBids();
    // this.getDashboardInfo();
    this.getOrganizationAuctionItem();
    this.getAuction();
    this.showVideoFlag = false;
    this.authService.getLogoutEventTrigger().subscribe((data: any) => {
      this.onLogout();
    });
    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Auction-Item-Bid-Silent').subscribe(res => {

      },
        error => {

        });
    }
  }

  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }


  get f() {
    return this.bidForm.controls;
  }

  bidIncrementValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const startingProductPrice = this.auctionItems?.start_price;
      const currentBidPrice = this.auctionItems?.current_price;
      const enteredBidPrice = control.value;

      if (!enteredBidPrice) {
        return { 'required': true, 'message': 'Bid Amount is required.' };
      }

      if (currentBidPrice) {
        if (enteredBidPrice <= currentBidPrice) {
          return { 'invalidBidPrice': true, 'message': 'Bid amount must be higher than the current bid.' };
        }
      } else if (this.start_price) {
        if (enteredBidPrice <= startingProductPrice) {
          return { 'invalidBidPrice': true, 'message': 'Bid amount must be higher than the starting price.' }
        }
      }

      return null; // Bid price is valid
    };
  }

  tickTock() {
    this.now = new Date().getTime();
    this.days = Math.floor(this.difference / (3600 * 24));
    this.hours = Math.floor((this.difference % (3600 * 24)) / 3600);
    this.minutes = Math.floor((this.difference % 3600) / 60);
    this.seconds = Math.floor(this.difference % 60);
  }


  toggleSkil() {
    if (this.counter < 101) {
      this.counter = this.campaign?.description.length;
      this.showTxt = "Show less";
    } else {
      this.counter = this.last_index;
      this.showTxt = "Show More"
    }
  }

  // getDashboardInfo() {
  //   this.campaignService
  //     .getCampaigns(this.organizationid, false)
  //     .subscribe((res) => {
  //       this.campaignsData = res;
  //       this.banner_url = res.available_service_info[3].banner_icon;
  //       this.banner_title = res.available_service_info[3].banner_title;
  //       this.spinnerService.hide();

  //     });
  // }

  // getOrganizationAuction() {
  //   this.auctionService.getOrganizationAuction(this.organizationid).subscribe(res => {
  //     res = res.filter((x:any)=> x.open == true);
  //     this.auctionData = res;
  //     // this.spinnerService.hide();
  //     if (res && res) {
  //       this.auctionList = res;
  //       // .filter((x: any) => {
  //       // return x.open
  //       // });
  //       if (this.auctionList.length > 0) {
  //         this.common.showNavigationLink();
  //         // is selected
  //         let isSelected = false;

  //         this.auctionList?.forEach((x: any, index: number) => {
  //           if (x.event_id == this.auctionId) {
  //             this.isActive = index;
  //             isSelected = true;
  //           }
  //         });
  //         if (isSelected) {
  //           let selectEvent = this.auctionList[this.isActive];

  //           setInterval(() => {
  //             this.tickTock();
  //             this.difference = this.targetTime - this.now;
  //             this.difference = this.difference / (1000);

  //             if (!isNaN(this.days)) {
  //               this.days = Math.floor(this.difference / (3600 * 24));
  //             } else {
  //               this.days = "-";
  //             }
  //           }, 1000);


  //           if (this.isActive + 1 > this.pageSize) {
  //             let gotopage = this.auctionList.length / this.pageSize + 1;
  //             this.pageSettings = {
  //               pageSize: this.pageSize,
  //               currentPage: gotopage,
  //             };
  //             let start = (gotopage - 1) * this.pageSize;

  //             this.currentPage = gotopage;
  //           } else {
  //           }
  //           // this.showEvent(selectEvent, this.isActive);
  //         } else {
  //           this.router.navigate(['/auction', this.auctionList[0].event_id], {
  //             queryParams: this.fetchedParams,
  //           });
  //         }
  //       } else {
  //         this.noEventFounds = true;
  //       }
  //     }
  //     else {
  //       this.noEventFounds = true;
  //     }
  //   })
  // }


  getOrganizationAuctionItem() {
    this.auctionService.getAuctionBidDetail(this.organizationid, this.auctionId, this.itemId).subscribe(res => {
      this.auctionItems = res;
      this.getAuctionItemBids();
      this.current_price = this.auctionItems?.current_price
      this.start_price = this.auctionItems?.start_price

      let incrementPrice: number = this.auctionItems?.increment_price;
      if (this.current_price) {
        this.maxBidAmount = this.current_price + incrementPrice;
      } else {
        this.maxBidAmount = this.start_price + incrementPrice;
      }
      // this.maxBidAmount = this.auctionItems?.current_price + this.auctionItems?.increment_price
      this.bidForm.patchValue({
        bid_price: this.maxBidAmount
      });
      this.auction_img = this.auctionItems?.image_url
      this.event_date = this.auctionItems?.end_datetime;
      this.targetDate = new Date(this.event_date);
      this.targetTime = this.targetDate.getTime();

      let currentTime = `${this.months[this.targetDate.getMonth()]
        } ${this.targetDate.getDate()}, ${this.targetDate.getFullYear()}`;

      if (isPlatformBrowser(this.platformId)) setInterval(() => {
        this.tickTock();
        this.difference = this.targetTime - this.now;
        this.difference = this.difference / (1000);

        if (!isNaN(this.days)) {
          this.days = Math.floor(this.difference / (3600 * 24));
        } else {
          this.days = "-";
          this.hours = "-";
          this.minutes = "-";
          this.seconds = "-";
        }
      }, 1000);
      // this.showEvent(this.selectEvent, this.isActive);
    })
  }

  getAuctionItemBids() {
    this.isRecentGiftsLoading = true;
    this.auctionService.getAuctionItemBids(this.organizationid, this.auctionId, this.itemId).subscribe(res => {
      this.isRecentGiftsLoading = false;
      this.bidsList = res;
    }, error => {
      this.isRecentGiftsLoading = false;
    });
  }

  // showEvent(data: any, index: number) {
  //   // this.spinnerService.hide();
  //   const queryParams: Params = {
  //     qrcode_id: this.qrcode_id,
  //     organizationid: this.organizationid,
  //   };
  //   this.router.navigate([], {
  //     relativeTo: this.activatedRoute,
  //     queryParams: queryParams,
  //     queryParamsHandling: 'merge', // remove to replace all query params by provided
  //   });

  //   this.setAddress(data);
  //   this.auction = data;
  //   this.common.setEventNavigationLinkData(
  //     true,
  //     ['/auction', this.auction.event_id],
  //     queryParams
  //   );
  //   this.isActive = index;

  //   this.auction = this.auctionList[index]

  //   this.title.setTitle(this.auction?.name);
  //   this.meta.updateTag({
  //     property: 'og:title',
  //     content: `${this.auction?.name}`,
  //   });
  //   this.meta.updateTag({
  //     property: 'og:description',
  //     content: this.auction?.description,
  //   });
  //   this.meta.updateTag({
  //     property: 'og:url',
  //     content: `${this.domain_url}${this.router.url}`,
  //   }); // it will contain the live url
  //   this.meta.updateTag({
  //     property: 'og:image',
  //     content: this.auction?.image_url,
  //   });
  //   this.meta.updateTag({ property: 'og:image:width', content: '300' });
  //   this.meta.updateTag({ property: 'og:image:height', content: '200' });
  //   this.meta.updateTag({ property: 'og:type', content: 'website' });
  //   this.meta.updateTag({ property: 'fb:app_id', content: '818089353281779' });

  //   this.title.setTitle(this.auction?.name);
  //   this.meta.updateTag({
  //     property: 'twitter:title',
  //     content: `${this.auction?.name}`,
  //   });
  //   this.meta.updateTag({
  //     property: 'twitter:description',
  //     content: this.auction?.description,
  //   });
  //   this.meta.updateTag({
  //     property: 'twitter:site',
  //     content: `${this.domain_url}${this.router.url}`,
  //   }); // it will contain the live url
  //   this.meta.updateTag({
  //     property: 'twitter:image',
  //     content: this.auction?.image_url,
  //   });
  //   this.meta.updateTag({
  //     property: 'twitter:card',
  //     content: 'summary_large_image',
  //   });
  //   this.faceBookLikeUrl = `https://www.facebook.com/plugins/like.php?href=${this.domain_url}${this.router.url}&width=108&layout=button_count&action=like&size=large&share=false&height=21&appId=818089353281779`;
  //   // this.spinnerService.hide();
  // }

  // setAddress(auctiontData: any) {
  //   let address: any = [];
  //   let locationAddress = '';
  //   if (auctiontData?.location) {
  //     if (
  //       auctiontData?.location?.street_1 &&
  //       auctiontData?.location?.street_1?.trim()
  //     ) {
  //       address.push(auctiontData?.location?.street_1?.trim());
  //     }
  //     if (
  //       auctiontData?.location?.street_2 &&
  //       auctiontData?.location?.street_2?.trim()
  //     ) {
  //       address.push(auctiontData?.location?.street_2?.trim());
  //     }
  //     if (auctiontData?.location?.city && auctiontData?.location?.city?.trim()) {
  //       address.push(auctiontData?.location?.city?.trim());
  //     }
  //     if (auctiontData?.location?.state && auctiontData?.location?.state?.trim()) {
  //       address.push(auctiontData?.location?.state?.trim());
  //     }
  //     if (
  //       auctiontData?.location?.country_name &&
  //       auctiontData?.location?.country_name?.trim()
  //     ) {
  //       address.push(auctiontData?.location?.country_name?.trim());
  //     }
  //     if (
  //       auctiontData?.location?.postal_code &&
  //       auctiontData?.location?.postal_code?.trim()
  //     ) {
  //       address.push(auctiontData?.location?.postal_code?.trim());
  //     }
  //     locationAddress = address.join(', ');
  //     auctiontData.locationAddress = locationAddress;
  //   }
  // }

  // onAuctionChange(args: any): void {
  //   this.router.navigate(['/auction/auctionitems', args.value], { queryParams: this.fetchedParams }).then(() => {
  //     window.location.reload();
  //   });;

  // }

  get biddingStatus(): string {
    if (!this.auctionItems || !this.currentAuction?.[0]) return 'Bidding unavailable';
    return auctionItemStatus(this.auctionItems, this.currentAuction[0]);
  }

  isSubmitting = false;

  onSubmit() {
    if (this.isSubmitting) {
      return;
    }
    if (this.biddingStatus !== 'Bidding open') {
      this.toastMessage.Error('Bidding is not currently available for this item.');
      return;
    }
    if (this.bidForm.invalid) {
      this.bidForm.markAllAsTouched();
      return;
    }

    this.checkoutData = {
      contact_info: {
        email: this.bidForm.value.email,
        phone: this.bidForm.value.phone,
        first_name: this.bidForm.value.first_name,
        last_name: this.bidForm.value.last_name
      },
      bid_price: this.bidForm.controls.bid_price.value
    };
    this.isSubmitting = true;
    this.spinnerService.show();
    this.auctionService.postAuctionItem(this.organizationid, this.auctionId, this.itemId, this.checkoutData)
      .pipe(finalize(() => {
        this.isSubmitting = false;
        this.spinnerService.hide();
      }))
      .subscribe({
        next: () => {
          this.router.navigate(['/auction/success', this.auctionId], {
            queryParams: this.fetchedParams,
          });
        },
        error: error => this.handleErrors.HandleError(error)
      });
  }
  // onAutoBid() {
  //   this.spinnerService.show();
  //   this.checkoutData = {
  //     contact_info: { email: this.bidForm.value.email, phone: this.bidForm.value.phone, first_name: this.bidForm.value.first_name, last_name: this.bidForm.value.last_name },
  //     bid_price: this.maxBidAmount
  //   }
  //   this.auctionService.postAuctionItem(this.organizationid, this.auctionId, this.itemId, this.checkoutData).subscribe(res => {
  //     // let paymentIntakeURL = environment.paymentIntakeUrl;
  //     // paymentIntakeURL += "auction?type=auction&orderid=" + this.auctionId;
  //     // paymentIntakeURL += "&itemid=" + this.itemId;
  //     // paymentIntakeURL += "&organizationid=" + this.organizationid;
  //     // if (this.authService.isUserLoggedIn()) {
  //     //   paymentIntakeURL += "&payeraccountid=" + this.accountInfo.id;
  //     // }
  //     // this.spinnerService.show();
  //     // window.location.href = paymentIntakeURL;

  //     let _queryParams: any = {
  //       qrcode_id: this.fetchedParams.qrcode_id,
  //       organizationid: this.fetchedParams.organizationid,
  //     };

  //     if (this.emailId && this.actionId) {
  //       _queryParams.emailid = this.emailId;
  //       _queryParams.actionid = this.actionId;
  //     }

  //     this.router.navigate(['/success', this.auctionId], {
  //       queryParams: _queryParams,
  //     });

  //     // this.router.navigate(['/success', this.auctionId], {
  //     //   queryParams: {
  //     //     qrcode_id: this.fetchedParams.qrcode_id,
  //     //     organizationid: this.fetchedParams.organizationid,
  //     //   },
  //     // });
  //   })
  // }


  showErroFormErroMessage() {
    this.common.markAsTouchedFormControl(this.bidForm);

    const control = <FormArray>this.bidForm.controls['auctions'];
    for (let i = 0; i < control.length; i++) {
      const formGroup = <FormGroup>control.controls[i];
      if (formGroup?.invalid) {
        this.common.markAsTouchedFormControl(formGroup);
      }
    }
  }

  onLogout() {
    this.authService.onLogout();
    this.countinueAsGuest = false;
    this.allowedToCheckout = false;
  }

  getUserProfile() {

    this.selectShippingAddress = null;
    if (this.authService.isUserLoggedIn()) {
      this.accountInfo = this.authService.getAccount();
      this.userShippingAddress = [];
      // this.addDefaultShippingProfile();
      this.spinnerService.show();
      this.accountService.getUserProfile(this.accountInfo).subscribe((res: any) => {
        // this.spinnerService.hide();
        if (res) {
          this.allowedToCheckout = true;
          this.userProfileData = res;
          const contactInfoGroup = this.bidForm.controls['contactInfo'] as FormGroup;
          contactInfoGroup.reset();
          contactInfoGroup.controls["email"].setValue(this.userProfileData?.email?.trim());
          contactInfoGroup.controls["email"].disable();
          contactInfoGroup.controls["first_name"].setValue(this.userProfileData?.first_name?.trim());
          contactInfoGroup.controls["last_name"].setValue(this.userProfileData?.last_name?.trim());
          contactInfoGroup.controls["phone"].setValue(this.userProfileData?.phone_number?.trim());
        }

      }, error => {
        // handle error
        this.handleErrors.HandleError(error);
        // this.spinnerService.hide();
        if (error.status == 401) { // Token Expired Or Unauthorized
          this.onLogout();
        }
      });
    }
  }

  getAuction(){
    this.spinnerService.show();
    this.auctionService.getOrganizationAuction(this.organizationid).subscribe((res: any) => {
      if (res) {
        this.currentAuction = res.filter((auction: any) => auction.event_id === this.auctionId);
      }

      this.spinnerService.hide();
    })
  }
}
