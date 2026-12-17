import { finalize } from 'rxjs/operators';
import { SponsorshipContactComponent } from '../../../shared/sponsorship-contact.component';
import { saveChannelCart } from '../../../shared/order-payment/channel-cart';
import { EventService } from '../../../services/event.service';
import { environment } from '../../../../environments/environment';
import { sponsorshipCheckoutError, sponsorshipCheckoutLines } from '../../../shared/sponsorship-checkout';
import { AuctionService } from './../../../services/auction.service';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DropDownListComponent } from '@syncfusion/ej2-angular-dropdowns';
import { NgxSpinnerService } from 'ngx-spinner';
// import { environment } from '../../../../environments/environment.stage';
import { AccountService } from '../../../services/account.service';
import { AuthenticationService } from '../../../services/authentication.service';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';
import { HandleErrors, ToastMessage } from '../../../_helpers/commonfunction';
import { ValidatorService } from '../../../_helpers/validator.service';


@Component({
  selector: 'app-auction-checkout',
  templateUrl: './auction-checkout.component.html',
  styleUrls: ['../../../shared/order-payment/channel-cart.css', './auction-checkout.component.css']
})
export class AuctionCheckoutComponent implements OnInit, OnDestroy {
  storeItemId: any;
  storeId: any;
  qrcode_id: any;
  organizationid: any;
  value = "";
  storeDetail: any = [];
  fetchedParams: any;
  pageSize = 4;
  currentPage = 1
  storeItems: any = [];

  storeitemSpinnerName = "storeitemSpinner";
  userProfileSpinnerName = "userProfileSpinner"
  camapaignInfoSpinnerName = "camapaignInfoSpinner"
  campaignsData: any;
  isStoreItemLoading = false;
  isStoreLoading = false;

  selectedAttributes: any;
  form: FormGroup;
  cartData: any;
  cartAuctions: any = [];

  countinueAsGuest = false;
  allowedToCheckout = false;
  isLoginClicked = false;
  isForgetPassword = false;
  isResetPassword = false;
  isIndividualSignUp = false;
  isVerification = false;
  accountInfo: any;
  userShippingAddress: any = [];
  userProfileData: any;
  shippingProfileDropDownFields: Object = { text: 'name', value: 'name' };
  selectShippingAddress: any;
  @ViewChild('ddlSelectShippingAddress')
  public ddlSelectShippingAddress: DropDownListComponent;
  banner_url: any;
  banner_title: any;
  checkoutData: any;
  auctionId: any;
  itemId : any;
  emailId: any;
  actionId: any;
  campaignDataEventSubscription: any;
  logoutEventSubscription: any;
  signInResultEventSubscription: any;
  constructor(private router: Router, private route: ActivatedRoute
    , private spinnerService: NgxSpinnerService, private eventService: EventService, private auctionService : AuctionService
    , private campaignService: CampaignService, private _fb: FormBuilder
    , public common: CommonService, public authService: AuthenticationService, private accountService: AccountService
    , private handleErrors: HandleErrors, private toastMessage: ToastMessage) {
    this.route.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      this.itemId = params.itemid;
      this.auctionId = params.auctionid
      if (params.qrcode_id) {
        this.qrcode_id = params.qrcode_id;
      }
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
      if(params.emailid || params.actionid){
        this.emailId = params.emailid;
        this.actionId = params.actionid;
      }
    });

    if (!this.organizationid) {
      history.back();
    }



    // this.getDashboardInfo();

  }
  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
    this.signInResultEventSubscription?.unsubscribe();
    this.logoutEventSubscription?.unsubscribe();
  }
  ngOnInit(): void {
    this.spinnerService.show();
    this.form = new FormGroup({
      auctions: this._fb.array([], {
        validators: ValidatorService.atLeastOneCheckboxCheckedValidator(1, 'isSelected')
      }),
      total: new FormControl(null),
      contactInfo: new FormGroup({
        /*name: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),*/
        first_name: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
        last_name: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
        //  name: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
        email: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator, ValidatorService.emailValidator]),
        //   shippingAddress: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
        //  state: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
        //  zipCode: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator, Validators.pattern(/(^\d{5}$)|(^\d{5}-\d{4}$)/)]),
        phone: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator, Validators.minLength(10)]),
      })
    });
    this.cartData = this.common.getCart(this.organizationid, this.common.auctionCartType);
    if (this.cartData && this.cartData.auctions?.length > 0) {
      // this.getStoreItemFromCart();
      this.cartAuctions = this.cartData.auctions;
      //this.setFormData();
      this.getAuctionFromCart();
      //this.cartAuctions = this.cartData.auctions;
    } else { this.spinnerService.hide(); }
    this.getUserProfile();
    this.logoutEventSubscription = this.authService.getLogoutEventTrigger().subscribe((data: any) => {
      this.onLogout();
    });

    this.signInResultEventSubscription = this.authService.getSignInResultEventTrigger().subscribe((data: any) => {
      if (data?.isLoggedIn) {
        this.countinueAsGuest = false;
        this.getUserProfile();
      }
    });

    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Auction-Checkout').subscribe(res => {

      },
        error => {

        });
    }
  }

  onSelectedChange(auction: FormGroup) {
    let  mainAuctionFormGroupArray = <FormArray>this.form.controls['auctions'];
     mainAuctionFormGroupArray.updateValueAndValidity();

    if (auction.value.isSelected) {
      auction.controls["quantity"].setValidators([Validators.required, Validators.min(1)]);

    }
    else {
      auction.controls["quantity"].clearValidators();
    }
    auction.controls["quantity"].updateValueAndValidity();
  }

  setFormData() {
    if (this.cartAuctions?.length > 0) {

      let  mainAuctionFormGroupArray = <FormArray>this.form.controls['auctions'];

      for (var i = 0; i < this.cartAuctions.length; i++) {
        let auction = this.cartAuctions[i];


        let newFormgroup = new FormGroup({
          event_id: new FormControl(auction.event_id),
          quantity: new FormControl(auction.quantity, [Validators.required, Validators.min(1)]),
          event_datetime: new FormControl(auction.event_datetime),
          notes: new FormControl(null),
          name: new FormControl(auction.name),
          price: new FormControl(auction.price),
          image_url: new FormControl(auction.image_url),
          temp_id: new FormControl(auction.temp_id),
          isSelected: new FormControl(true)
        });
         mainAuctionFormGroupArray.controls.push(newFormgroup);
      }

       mainAuctionFormGroupArray.updateValueAndValidity();


    }
  }
  getAuctionControls(): any {
    if (this.form.get('auctions')) {
      let formarray = this.form.get('auctions') as FormArray;
      return formarray;
      //return (this.form.controls["attributes"] as FormArray).controls as FormGroup[];
    }
    return [];
  }

  getSelectedItemsCheckoutCount(): any {
    let count = 0;
    if (this.form.get('auctions')) {

      const control = <FormArray>this.form.controls['auctions'];
      for (let i = 0; i < control.length; i++) {
        const formGroup = <FormGroup>control.controls[i];
        if (formGroup.value.isSelected) {
          count++;
        }

      }

      //return (this.form.controls["attributes"] as FormArray).controls as FormGroup[];
    }
    return count;
  }
  getContactForm(): any {
    if (this.form.controls["contactInfo"]) {
      return this.form.controls["contactInfo"] as FormGroup;
    }
    return null;


  }

  removeAuctionFromCartBeforeCreate(removeAuctionFromCart: any, currentCartAuction: any) {
    let isAlreadyExist = removeAuctionFromCart.some((x: any) => {
      return x.event_id == currentCartAuction.event_id && x.temp_id == currentCartAuction.temp_id
    });
    if (!isAlreadyExist) {
      removeAuctionFromCart.push({
        event_id: currentCartAuction.event_id,
        temp_id: currentCartAuction.temp_id
      });
    }

  }


  // getDashboardInfo() {
  //   this.spinnerService.show(this.camapaignInfoSpinnerName);
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe(res => {
  //     this.spinnerService.hide(this.camapaignInfoSpinnerName);
  //     this.campaignsData = res;
  //     this.banner_url = res.available_service_info[3].banner_icon;
  //     this.banner_title = res.available_service_info[3].banner_title;
  //     let isAuctionheaderData = res?.available_service_info.filter((s: any) => {
  //       return s.name == "auction"
  //     })
  //     this.spinnerService.hide();
  //   }
  //     ,
  //     error => {
  //       this.spinnerService.hide(this.camapaignInfoSpinnerName);

  //     }
  //   );
  // }

  quantityInc(product: FormGroup) {
    if (product.controls["quantity"].valid) {
      let quantity = parseInt(product.value.quantity);
      product.controls["quantity"].setValue(quantity + 1);
    }
    else {
      product.controls["quantity"].setValue(1);
    }

  }

  quantityDec(product: FormGroup,) {
    if (product.controls["quantity"].valid) {
      let quantity = parseInt(product.value.quantity);
      if (quantity > 1) {
        product.controls["quantity"].setValue(quantity - 1);
      }

    }
  }

  deleteAuction(auction: any, formIndex: number) {
    let  mainAuctionFormGroupArray = <FormArray>this.form.controls['auctions'];

     mainAuctionFormGroupArray.removeAt(formIndex);
    var removeIndex = this.cartData.auctions.map((item: any) => item.temp_id).indexOf(auction.temp_id);
    this.cartData.auctions.splice(removeIndex, 1);
    this.common.addToCart(this.cartData, this.common.auctionCartType);

  }

  getTotal() {
    let  mainAuctionFormGroupArray = <FormArray>this.form.controls['auctions'];
    let total = 0.00;
    if ( mainAuctionFormGroupArray.length > 0) {
      for (let i = 0; i <  mainAuctionFormGroupArray.length; i++) {
        const formGroup = <FormGroup> mainAuctionFormGroupArray.controls[i];
        if (formGroup.valid && formGroup.value.isSelected) {
          total += formGroup.value.price * parseInt(formGroup.value.quantity);
        }
      }
    }

    total += this.getSponsorshipPackageTotal();

    return total;
  }

  removeCheckoutSponsorship(item: any): void {
    this.cartData.sponsorshipPackages = this.getSponsorshipPackages().filter(p => p !== item);
    this.common.addToCart(this.cartData, this.common.auctionCartType);
  }

  @ViewChild(SponsorshipContactComponent) sponsorshipContact?: SponsorshipContactComponent;

  submitting = false;

  onCheckout() {
    if (this.submitting) return;
    const sponsorshipError = sponsorshipCheckoutError(this.getSponsorshipPackages().filter(item => item.isSelected !== false));
    if (sponsorshipError) {
      const missingInfo = this.getSponsorshipPackages().find(item => item.isSelected !== false && item.require_additional_info && !item.additional_info?.trim());
      if (missingInfo) this.sponsorshipContact?.focusAdditionalInfo(missingInfo);
      this.toastMessage.Error(sponsorshipError); return;
    }
    if (this.getSponsorshipPackages().length) {
      if (this.getSelectedItemsCheckoutCount()) {
        this.toastMessage.Error('Purchase sponsorship separately from auction bids.'); return;
      }
      if (this.form.controls['contactInfo'].invalid) { this.showErroFormErroMessage(); return; }
      const item = this.getSponsorshipPackages()[0];
      const contact = this.form.controls['contactInfo'].getRawValue();
      const request = { organization_id: this.organizationid, email: contact.email,
        payer_account_id: this.authService.isUserLoggedIn() ? this.accountInfo.id : undefined,
        order_items: [], applied_promo_codes: [],
        sponsorship_checkouts: sponsorshipCheckoutLines(this.getSponsorshipPackages()).map(line => ({
          ...line, sponsor: { ...line.sponsor, email: contact.email, phone: contact.phone }
        })) };
      this.spinnerService.show();
      this.submitting = true;
      this.eventService.checkout(this.organizationid, request).pipe(finalize(() => this.submitting = false)).subscribe({ next: res => {
        this.spinnerService.hide();
        if (!res?.ticket_order_id) { this.toastMessage.Error('Unable to create sponsorship order.'); return; }
        saveChannelCart('auction', res.ticket_order_id, this.cartData);
        this.cartData.sponsorshipPackages = (this.cartData.sponsorshipPackages || []).filter(p => p.isSelected === false);
        this.common.addToCart(this.cartData, this.common.auctionCartType);
        const url = new URL('event', environment.paymentIntakeUrl);
        const params = new URLSearchParams(this.fetchedParams);
        params.set('type', 'event'); params.set('orderid', res.ticket_order_id);
        params.set('organizationid', this.organizationid);
        if (request.payer_account_id) params.set('payeraccountid', request.payer_account_id);
        this.router.navigate(['/checkout/payment/auction', res.ticket_order_id], {queryParams: this.fetchedParams});
      }, error: error => {
        this.spinnerService.hide();
        const message = error?.error?.message || error?.error?.responseStatus?.message || error?.message || '';
        if (/additional sponsor information is required/i.test(message)) {
          this.sponsorshipContact?.focusAdditionalInfo(item);
          this.common.addToCart(this.cartData, this.common.auctionCartType);
          this.toastMessage.Error('Enter the required additional sponsor information in the highlighted field, then continue to payment.');
          return;
        }
        this.handleErrors.HandleError(error);
      } });
      return;
    }
    if (this.form.invalid || this.checkIfChidlFormInvalid()) {
      this.showErroFormErroMessage();
      return;
    }
    {

      let request: any = {
      };

      if (this.authService.isUserLoggedIn()) {
        request.payer_account_id = this.accountInfo.id;
      }

      let contactInfoFromGroup = this.form.controls['contactInfo'] as FormGroup;
      let contact_info: any = {
        first_name: contactInfoFromGroup.getRawValue().first_name,
        last_name: contactInfoFromGroup.getRawValue().last_name,
        phone: contactInfoFromGroup.value.phone,
        email: contactInfoFromGroup.getRawValue().email
      }
      let bid_price : any = this.form.get('auctions').value[0]?.quantity.bid_price


      this.checkoutData = {
        contact_info : contact_info,
        bid_price : bid_price
      }
      this.spinnerService.show();
      this.submitting = true;
      this.auctionService.postAuctionItem(this.organizationid, this.auctionId, this.itemId, this.checkoutData).pipe(finalize(() => this.submitting = false)).subscribe((res: any) => {
        //   let paymentIntakeURL = environment.paymentIntakeUrl;
        //   paymentIntakeURL += "auction?type=auction&orderid=" + this.auctionId;
        // paymentIntakeURL += "&itemid=" + this.itemId;
        // paymentIntakeURL += "&organizationid=" + this.organizationid;
        // if (this.authService.isUserLoggedIn()) {
        //   paymentIntakeURL += "&payeraccountid=" + this.accountInfo.id;
        // }
        // window.location.href = paymentIntakeURL;
        let queryParams: any = {
          qrcode_id: this.fetchedParams.qrcode_id,
          organizationid: this.fetchedParams.organizationid,
        };

        // Check if emailId and actionId are present, then add them to queryParams
        if (this.emailId && this.actionId) {
          queryParams.emailid = this.emailId;
          queryParams.actionid = this.actionId;
        }

        this.router.navigate(['/success', this.auctionId], {
          queryParams: this.fetchedParams,
        });
        // this.router.navigate(['/success', this.auctionId], {
        //   queryParams: {
        //     qrcode_id: this.fetchedParams.qrcode_id,
        //     organizationid: this.fetchedParams.organizationid,
        //   },
        // });
        this.deleteAuction(this.getAuctionControls().controls, 0)

        this.spinnerService.hide();

      },
        (error: any) => {
          this.handleErrors.HandleError(error);
          this.spinnerService.hide();
          if (error.status == 401) { // Token Expired Or Unauthorized
            this.onLogout();
          }
        }
      );



    }
  }

  checkIfChidlFormInvalid() {
    let isInvalid = false;
    const control = <FormArray>this.form.controls['auctions'];
    for (let i = 0; i < control.length; i++) {
      const formGroup = <FormGroup>control.controls[i];
      if (formGroup.invalid) {
        isInvalid = true;
        break;
      }
    }

    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    if (contactInfoGroup?.invalid) {
      isInvalid = true;

    }

    return isInvalid;

  }
  showErroFormErroMessage() {
    setTimeout(() => document.querySelector<HTMLElement>('.purchase-page input.ng-invalid, .purchase-page ejs-maskedtextbox.ng-invalid input')?.focus());
    this.common.markAsTouchedFormControl(this.form);

    const control = <FormArray>this.form.controls['auctions'];
    for (let i = 0; i < control.length; i++) {
      const formGroup = <FormGroup>control.controls[i];
      if (formGroup?.invalid) {
        this.common.markAsTouchedFormControl(formGroup);

      }

    }
    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    if (contactInfoGroup?.invalid) {
      this.common.markAsTouchedFormControl(contactInfoGroup);

    }
  }


  onCreateAccount() {
    this.isIndividualSignUp = true;
    this.authService.emitSignInAndSignUpEventTrigger({ isIndividualSignUpClicked: true })
  }
  onLogin() {
    this.isLoginClicked = true;
    this.authService.emitSignInAndSignUpEventTrigger({ isLoginClicked: true })
  }

  onGuestCheckout() {
    this.countinueAsGuest = true;
    this.allowedToCheckout = true;
    this.resetContactInfoFormGroup();
  }

  getSignInResult(data: any) {
    if (data.isCancel) {
      if (data.isForgetPassword) {
        this.isForgetPassword = true;

      }
      this.isLoginClicked = false;
      this.allowedToCheckout = false;
    }
    else if (data.isLoggedIn) {
      this.isLoginClicked = false;
      this.getUserProfile();
    }
  }

  getForgetPasswordResult(data: any) {

    this.isForgetPassword = false;
    this.allowedToCheckout = false;
    if (data.isCancel) {
      this.isLoginClicked = true;
    }
    else if (data.isSuccess) {
      this.isLoginClicked = false;
      // update password
      this.isResetPassword = true;
    }
  }
  getResetPasswordResult(data: any) {
    this.isResetPassword = false;
    if (data.isCancel) {
      this.isForgetPassword = false;
      this.isLoginClicked = true;
      this.allowedToCheckout = false;
    }
    else if (data.isSuccess) {
      this.isLoginClicked = true;

      // update password
    }
  }


  getVerificationResult(data: any) {
    this.isVerification = false;
    this.isIndividualSignUp = false;

    this.allowedToCheckout = false;

    if (data.isCancel) {
      this.isLoginClicked = false;
    }
    else if (data.isSuccess) {
      this.isLoginClicked = true;
    }
  }



  getSignUpResult(data: any) {
    this.isIndividualSignUp = false;
    if (data.isCancel) {
      this.allowedToCheckout = false;
    }
    else if (data.isSignUp) {
      this.isVerification = true;
    }
  }

  onGuestCheckoutCancel() {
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
        this.spinnerService.hide();
        if (res) {
          this.allowedToCheckout = true;
          this.userProfileData = res;
          const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
          contactInfoGroup.reset();
          contactInfoGroup.controls["email"].setValue(this.userProfileData?.email?.trim());
          contactInfoGroup.controls["email"].disable();
          contactInfoGroup.controls["first_name"].setValue(this.userProfileData?.first_name?.trim());
          contactInfoGroup.controls["last_name"].setValue(this.userProfileData?.last_name?.trim());
          contactInfoGroup.controls["phone"].setValue(this.userProfileData?.phone_number?.trim());

          if (res.shipping_addresses && res.shipping_addresses.length > 0) {
            //this.userShippingAddress = res.shipping_addresses;
            //this.addDefaultShippingProfile();

          }

        }

      }, error => {
        // handle error
        this.handleErrors.HandleError(error);
        this.spinnerService.hide();
        if (error.status == 401) { // Token Expired Or Unauthorized
          this.onLogout();



        }
      });
    }
  }

  addDefaultShippingProfile() {
    let defaultData = {
      name: "Create Shipping Profile",

    };
    this.selectShippingAddress = defaultData.name;
    this.userShippingAddress.splice(2, 0, defaultData);
  }

  onShippingProfileChange(data: any) {
    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    this.resetContactInfoFormGroup();

    if (data.value) {
      let address: any = this.ddlSelectShippingAddress.getDataByValue(data.value);
      if (address?.address) {
        //let address: any = {
        //  street_1: contactInfoFromGroup.value.shippingAddress,
        //  postal_code: contactInfoFromGroup.value.zipCode,
        //  state: contactInfoFromGroup.value.state,
        //  phone: contactInfoFromGroup.value.phoneNumber
        //};
        //request.email = contactInfoFromGroup.value.email;
        contactInfoGroup.controls["shippingAddress"].setValue(address.address.street_1);
        contactInfoGroup.controls["zipCode"].setValue(address.address.postal_code);
        contactInfoGroup.controls["state"].setValue(address.address.state);
        contactInfoGroup.controls["phone"].setValue(address.phone);
        contactInfoGroup.controls["name"].setValue(address.name);
        contactInfoGroup.controls["name"].disable();
        contactInfoGroup.controls["email"].disable();




      }
      else {
        contactInfoGroup.controls["name"].enable();
        contactInfoGroup.controls["email"].disable();
        contactInfoGroup.controls["name"].clearValidators();
        contactInfoGroup.controls["name"].addValidators([Validators.required, ValidatorService.noWhitespaceValidator, ValidatorService.shippingProfileNameValidator(this.userProfileData.shipping_addresses)]);
        contactInfoGroup.controls["name"].updateValueAndValidity();

      }


    }

  }

  onLogout() {
    this.authService.onLogout();
    this.countinueAsGuest = false;
    this.allowedToCheckout = false;
  }

  resetContactInfoFormGroup() {
    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    contactInfoGroup.reset();
    contactInfoGroup.controls["email"].enable();
    contactInfoGroup.controls["email"].setValue(this.userProfileData?.email?.trim());

    contactInfoGroup.controls["first_name"].setValue(this.userProfileData?.first_name?.trim());
    contactInfoGroup.controls["last_name"].setValue(this.userProfileData?.last_name?.trim());
    contactInfoGroup.controls["phone"].setValue(this.userProfileData?.phone_number?.trim());



  }
  goBack() {
    history.back();
  }
  onSearchClick() {
    this.router.navigate(['/searchorder']);
  }

  inputnumber = 1;

  plus() {
    this.inputnumber = this.inputnumber + 1;
  }
  minus() {
    if (this.inputnumber! >= 1) {
      this.inputnumber = this.inputnumber - 1;
    }
  }

  addOne(auction: FormGroup, index: number) {

    const currentQuantity = auction.value.quantity || 0;
    auction.controls["quantity"].setValue(currentQuantity + 1);
  }

  // Method to remove one item
  removeOne(auction: FormGroup, index: number) {
    const currentQuantity = auction.value.quantity || 0;
    if (currentQuantity > 0) {
      auction.controls["quantity"].setValue(currentQuantity - 1);
    }
  }

  getAuctionFromCart() {
    this.cartAuctions = this.cartData.auctions;
    let result = this.cartData.auctions.map((x: any) => x.auction_item_id);
    let removeAuctionsFromCart: any = [];
    let bookabaleAuctions = [];
    for (var i = 0; i < this.cartData.auctions.length; i++) {
      var current = this.cartData.auctions[i];
      // if (current?.drawing_datetime) {
      //   if (new Date().getTime() > new Date(current?.drawing_datetime).getTime() ) {
      //     this.removeAuctionFromCartBeforeCreate(removeAuctionsFromCart, current);
      //     continue;
      //   }
      // }
      bookabaleAuctions.push(current);


    }

    if (removeAuctionsFromCart.length > 0) {
      for (var i = 0; i < removeAuctionsFromCart.length; i++) {
        var removeIndex = this.cartData.auctions.map((item: any) => item.temp_id).indexOf(removeAuctionsFromCart[i].temp_id);
        this.cartData.auctions.splice(removeIndex, 1);
      }
      this.common.addToCart(this.cartData, this.common.auctionCartType);
    }

    this.cartAuctions = this.cartData.auctions;
    this.setFormData();
    // this.spinnerService.hide();
    //}
    //else {
    //  // remove all
    //  this.common.emptyCart(this.common.eventCartType);
    //  this.cartTicketTypes = [];
    //  this.spinnerService.hide(this.eventSpinnerName);
    //}

  }

  getSponsorshipPackages(): any[] {
    return Array.isArray(this.cartData?.sponsorshipPackages)
      ? this.cartData.sponsorshipPackages
      : [];
  }

  getSponsorshipPackageCount(): number {
    return this.getSponsorshipPackages().reduce(
      (total: number, item: any) => total + Number(item?.quantity || 1),
      0
    );
  }

  getCheckoutItemCount(): number {
    return this.getAuctionControls().controls.filter(
      (control: any) => control?.value?.isSelected
    ).length + this.getSponsorshipPackageCount();
  }

  getSponsorshipPackageTotal(): number {
    return this.getSponsorshipPackages().reduce(
      (total: number, item: any) =>
        total + Number(item?.price || 0) * Number(item?.quantity || 1),
      0
    );
  }

  addSponsorshipQuantity(packageItem: any): void {
    const currentQuantity = Number(packageItem?.quantity || 1);
    const availableQuantity = Number(
      packageItem?.quantity_remaining ?? packageItem?.quantity_available ?? 0
    );

    if (availableQuantity > 0 && currentQuantity >= availableQuantity) return;

    packageItem.quantity = currentQuantity + 1;
    this.common.addToCart(this.cartData, this.common.auctionCartType);
  }

  removeSponsorshipQuantity(packageItem: any): void {
    const currentQuantity = Number(packageItem?.quantity || 1);
    if (currentQuantity <= 1) return;

    packageItem.quantity = currentQuantity - 1;
    this.common.addToCart(this.cartData, this.common.auctionCartType);
  }

  removeSponsorshipPackage(packageItem: any): void {
    this.cartData.sponsorshipPackages = this.getSponsorshipPackages().filter(
      (item: any) => item?.temp_id !== packageItem?.temp_id
    );
    this.common.addToCart(this.cartData, this.common.auctionCartType);
  }

}
