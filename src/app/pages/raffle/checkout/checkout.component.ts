import { saveChannelCart } from '../../../shared/order-payment/channel-cart';
import { raffleOrderLine } from '../../../shared/raffle-bundle-cart';
import { sponsorshipCheckoutError, sponsorshipCheckoutLines } from '../../../shared/sponsorship-checkout';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DropDownListComponent } from '@syncfusion/ej2-angular-dropdowns';
import { NgxSpinnerService } from 'ngx-spinner';
import { environment } from '../../../../environments/environment';
import { AccountService } from '../../../services/account.service';
import { AuthenticationService } from '../../../services/authentication.service';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';
import { RaffleService } from '../../../services/raffle.service';
import { HandleErrors, ToastMessage } from '../../../_helpers/commonfunction';
import { ValidatorService } from '../../../_helpers/validator.service';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['../../../shared/order-payment/channel-cart.css', './checkout.component.css']
})
export class CheckoutComponent implements OnInit, OnDestroy {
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
  cartRaffles: any = [];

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
  campaignDataEventSubscription: any;
  @ViewChild('ddlSelectShippingAddress')
  public ddlSelectShippingAddress: DropDownListComponent;
  banner_url: any;
  banner_title: any;
  actionId: any;
  emailId: any;
  promoCodeForm: FormGroup;
  discountAmount: number;
  promoCodeType: any;
  price_amount: number;
  private modalRef: NgbModalRef;
  raffleId: any;
  cartRaffleIds: any = [];

  discountCategoryItems: any[] = [];

  raffleDetails: any;
  raffleList: any[] = []

  finalTotal: any
  logoutEventSubscription: any;
  signInResultEventSubscription: any;
  promoCodeIdFromRes: any;

  constructor(private router: Router, private route: ActivatedRoute
    , private raffleService: RaffleService, private spinnerService: NgxSpinnerService
    , private campaignService: CampaignService, private _fb: FormBuilder, private modalService: NgbModal
    , public common: CommonService, public authService: AuthenticationService, private accountService: AccountService
    , private handleErrors: HandleErrors, private toastMessage: ToastMessage) {
    this.route.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      if (params.qrcode_id) {
        this.qrcode_id = params.qrcode_id;
      }
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
      if (params.emailid || params.actionid) {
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
    this.form = new FormGroup({
      raffles: this._fb.array([], {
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
    this.cartData = this.common.getCart(this.organizationid, this.common.raffleCartType);
    if (this.cartData && this.cartData.raffles?.length > 0) {
      // this.getStoreItemFromCart();
      this.cartRaffles = this.cartData.raffles;
      //this.setFormData();
      // this.getRaffleFromCart();
      //this.cartRaffles = this.cartData.raffles;
    }
    this.getUserProfile();
    // this.getOrganizationRaffles()
    this.promoCodeForm = new FormGroup({
      promo_code: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
    })


    // Load raffle list first
    this.loadRaffleList().then(() => {
      this.cartData = this.common.getCart(this.organizationid, this.common.raffleCartType);
      if (this.cartData && this.cartData.raffles?.length > 0) {
        this.cartRaffles = this.cartData.raffles;
        this.getRaffleFromCart();
      }
    });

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
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Raffle-Checkout').subscribe(res => {

      },
        error => {

        });
    }
  }

  loadRaffleList(): Promise<void> {
    return new Promise((resolve) => {
      this.raffleService.getOrganizationRaffles(this.organizationid).subscribe(res => {
        if (res) {
          this.raffleList = res.filter((x: any) => x.open);
        }
        resolve();
      });
    });
  }

  get hasPrizeEntries():boolean{return (this.cartRaffles||[]).some(row=>!!row.raffle_prize_id);}

  setFormData() {
    if (this.cartRaffles?.length > 0) {
      let mainRaffleFormGroupArray = <FormArray>this.form.controls['raffles'];

      for (var i = 0; i < this.cartRaffles.length; i++) {
        let raffle = this.cartRaffles[i];

        // Find correct raffle details
        let raffleDetail;
        if (raffle.raffle_prize_id) {
          // For prizes
          raffleDetail = this.raffleList.find(r => r.event_id === raffle.raffle_id);
        } else {
          // For raffle tickets
          raffleDetail = this.raffleList.find(r => r.event_id === raffle.event_id);
        }

        const bundle = raffle.bundle_id ? raffleDetail?.raffle_bundles?.find(b => b.bundle_id === raffle.bundle_id && b.available) : null;
        let newFormgroup = new FormGroup({
          bundle_id: new FormControl(raffle.bundle_id || ''),
          bundle_name: new FormControl(bundle?.name || raffle.bundle_name || ''),
          entries_per_bundle: new FormControl(bundle?.entries_per_bundle || 1),
          bundle_unavailable: new FormControl(!!raffle.bundle_id && !bundle),
          event_id: new FormControl(raffle.event_id),
          quantity: new FormControl(raffle.quantity, [Validators.required, Validators.min(1)]),
          event_datetime: new FormControl(raffle.event_datetime),
          notes: new FormControl(null),
          name: new FormControl(raffle.name),
          price: new FormControl(bundle ? bundle.price : (raffleDetail?.price ?? raffle.price)),
          image_url: new FormControl(raffle.image_url),
          temp_id: new FormControl(raffle.temp_id),
          isSelected: new FormControl(true),
          raffle_id: new FormControl(raffle.raffle_id),
          raffleName: new FormControl(raffleDetail?.name), // Use the name instead of event_id
          prize_value: new FormControl(raffle.prize_value),
          isPrize: new FormControl(!!raffle.raffle_prize_id),
          prize_id: new FormControl(raffle.raffle_prize_id),
          event: new FormControl(null),
          tickets: new FormControl(raffle.tickets)
        });
        mainRaffleFormGroupArray.controls.push(newFormgroup);
      }

      mainRaffleFormGroupArray.updateValueAndValidity();
    }
  }

  getRaffleControls(): any {
    if (this.form.get('raffles')) {
      let formarray = this.form.get('raffles') as FormArray;
      return formarray;
      //return (this.form.controls["attributes"] as FormArray).controls as FormGroup[];
    }
    return [];
  }

  showList: boolean = false;  // Controls the visibility of the ul

  toggleList(visible: boolean): void {
    this.showList = visible;
  }


  getSelectedItemsCheckoutCount(): any {
    let count = 0;
    if (this.form.get('raffles')) {

      const control = <FormArray>this.form.controls['raffles'];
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

  removeRaffleFromCartBeforeCreate(removeRaffleFromCart: any, currentCartRaffle: any) {
    let isAlreadyExist = removeRaffleFromCart.some((x: any) => {
      return x.event_id == currentCartRaffle.event_id && x.temp_id == currentCartRaffle.temp_id
    });
    if (!isAlreadyExist) {
      removeRaffleFromCart.push({
        event_id: currentCartRaffle.event_id,
        temp_id: currentCartRaffle.temp_id
      });
    }

  }


  // getDashboardInfo() {
  //   this.spinnerService.show(this.camapaignInfoSpinnerName);
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe(res => {
  //     this.spinnerService.hide(this.camapaignInfoSpinnerName);
  //     this.campaignsData = res;
  //     let isRaffleheaderData = res?.available_service_info.filter((s: any) => {
  //       return s.name == "raffle"
  //     })
  //     if (isRaffleheaderData && isRaffleheaderData.length > 0) {
  //       this.banner_url = isRaffleheaderData[0].banner_icon;
  //       this.banner_title = isRaffleheaderData[0].banner_title;
  //     }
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

  deleteRaffle(raffle: any, formIndex: number) {
    let mainRaffleFormGroupArray = <FormArray>this.form.controls['raffles'];

    mainRaffleFormGroupArray.removeAt(formIndex);
    var removeIndex = this.cartData.raffles.map((item: any) => item.temp_id).indexOf(raffle.temp_id);
    this.cartData.raffles.splice(removeIndex, 1);
    this.common.addToCart(this.cartData, this.common.raffleCartType);

    // Reapply the promo code after quantity change
    if (this.promoCodeForm.controls["promo_code"].value) {
      this.applyPromoCode();
    }
  }

  getTotal() {
    return this.calculateCartTotal();
  }

  removeCheckoutSponsorship(item: any): void {
    this.cartData.sponsorshipPackages = this.getSponsorshipPackages().filter(p => p !== item);
    this.common.addToCart(this.cartData, this.common.raffleCartType);
  }

  onCheckout() {
    const sponsorshipError = sponsorshipCheckoutError(this.getSponsorshipPackages().filter(item => item.isSelected !== false));
    if (sponsorshipError) { this.toastMessage.Error(sponsorshipError); return; }
    // Allow sponsorship-only checkout when no raffle ticket form rows are selected.
    const hasSponsorshipPackages = this.getSponsorshipPackageCount() > 0;
    if ((this.form.valid || hasSponsorshipPackages) && !this.checkIfChidlFormInvalid()) {

      let request: any = {
      };
      //  request.save_address = false;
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



      if (this.getRaffleControls().controls.some(c => c.value.isSelected && c.value.bundle_unavailable)) {
        this.toastMessage.Error('A selected bundle is no longer available. Remove it and select another.'); return;
      }
      if (this.promoCodeForm.value.promo_code?.trim() && this.getRaffleControls().controls.some(c => c.value.isSelected && c.value.bundle_id)) {
        this.toastMessage.Error('Promo codes cannot be combined with raffle bundles.'); return;
      }
      let event_tickets = [];
      const control = <FormArray>this.form.controls['raffles'];
      for (let i = 0; i < control.length; i++) {
        const formGroup = <FormGroup>control.controls[i];
        if (!formGroup.value.isSelected) {
          continue;
        }
        try { event_tickets.push(raffleOrderLine(formGroup.value)); }
        catch (error) { this.toastMessage.Error(error instanceof Error ? error.message : 'Invalid raffle quantity.'); return; }
      }

      request.event_tickets = event_tickets;
      request.contact_info = contact_info;

      // let appliedPromoCodes = [];
      // if (this.promoCodeForm.value.promo_code?.trim()) {
      //   appliedPromoCodes.push({
      //     category: "raffle",
      //     category_ids: this.cartRaffleIds,
      //     promo_code: this.promoCodeForm.value.promo_code?.trim(),
      //     discount_amount: this.discountAmount
      //   });
      // }
      let appliedPromoCodes = [{
        category: "raffle",
        promo_code: this.promoCodeForm.value.promo_code?.trim(),
        promo_code_id: this.promoCodeIdFromRes,
        discount_category_items: this.discountCategoryItems.map(
          (d_items: any) => ({
            category_id: d_items.category_id,
            price: d_items.price,
            discount_price: d_items.discount_price,
            quantity: d_items.quantity,
            discount_amount: d_items.discount_amount
          }
        )),
        discount_amount: this.discountAmount
      }];

      request.applied_promo_codes = appliedPromoCodes;
      // console.log("request", request);

      // Keep the raffle request aligned with the existing Event checkout contract.
      const sponsorships = sponsorshipCheckoutLines(this.getSponsorshipPackages());
      if (sponsorships.length) request.sponsorship_checkouts = sponsorships;

      this.spinnerService.show();
      this.raffleService.checkout(this.organizationid, request).subscribe((res: any) => {

        if (res && res?.order_id?.trim()) {
          saveChannelCart('raffle', res.order_id, this.cartData);
          // redirect to payment intake page


          let paymentIntakeURL = environment.paymentIntakeUrl;
          paymentIntakeURL += "raffle?type=raffle&orderid=" + res?.order_id;
          //paymentIntakeURL += "&organizationid=" + this.organizationid;
          //if (this.emailId && this.actionId) {
          //  paymentIntakeURL += "&emailid=" + this.emailId + "&actionid=" + this.actionId;
          //}
          //if (this.qrcode_id) {
          //  paymentIntakeURL += "&qrcode_id=" + this.qrcode_id;
          //}
          if (this.authService.isUserLoggedIn()) {
            paymentIntakeURL += "&payeraccountid=" + this.accountInfo.id;
          }
          let queryParams = new URLSearchParams(this.fetchedParams).toString();
          paymentIntakeURL += '&' + queryParams;


          try {
            // clear cart data
            let mainRaffleFormGroupArray = <FormArray>this.form.controls['raffles'];
            let removeFormData = [];
            if (mainRaffleFormGroupArray.length > 0) {
              for (let i = 0; i < mainRaffleFormGroupArray.length; i++) {
                const formGroup = <FormGroup>mainRaffleFormGroupArray.controls[i];
                if (formGroup.value.isSelected) {
                  var removeIndex = this.cartData.raffles.map((item: any) => item.temp_id).indexOf(formGroup.value.temp_id);
                  this.cartData.raffles.splice(removeIndex, 1);
                  removeFormData.push(formGroup.value);
                }

              }

              for (var i = 0; i < removeFormData.length; i++) {
                //let removeIndex = mainProductFormGroupArray.controls.map((item: any) => { item.value.temp_id }).indexOf(removeFormData[i].temp_id);
                //mainProductFormGroupArray.removeAt(removeIndex);

                for (var j = 0; j < mainRaffleFormGroupArray.length; j++) {
                  const formGroup = <FormGroup>mainRaffleFormGroupArray.controls[j];
                  if (formGroup.value.temp_id == removeFormData[i].temp_id) {
                    mainRaffleFormGroupArray.removeAt(j);
                    break;
                  }
                }
              }
            }
            this.cartData.sponsorshipPackages = (this.cartData.sponsorshipPackages || []).filter(item => item.isSelected === false);
            this.common.addToCart(this.cartData, this.common.raffleCartType);
          }
          catch (e) {

          }
          this.router.navigate(['/checkout/payment/raffle', res.order_id], {queryParams: this.fetchedParams});
          this.spinnerService.hide();



        }
        else {
          this.toastMessage.Error("Error occured, Please try again");
          this.spinnerService.hide();
        }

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
    else {

      this.showErroFormErroMessage();

    }
  }
  checkIfChidlFormInvalid() {
    let isInvalid = false;
    const control = <FormArray>this.form.controls['raffles'];
    for (let i = 0; i < control.length; i++) {
      const formGroup = <FormGroup>control.controls[i];
      if (formGroup.value.isSelected && formGroup.invalid) {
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
    this.common.markAsTouchedFormControl(this.form);

    const control = <FormArray>this.form.controls['raffles'];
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
    this.userProfileData = null;
    this.resetContactInfoFormGroup();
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
    this.router.navigate(['/searchorder'], { queryParams: this.fetchedParams });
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


  //   const currentQuantity = raffle.value.quantity || 0;
  //   raffle.controls["quantity"].setValue(currentQuantity + 1);

  //   if (this.promoCodeForm.get('promo_code').value) {
  //     this.removePromoCode();
  //   }
  // }

  // // Method to remove one item
  // removeOne(raffle: FormGroup, index: number) {
  //   const currentQuantity = raffle.value.quantity || 0;
  //   if (currentQuantity > 0) {
  //     raffle.controls["quantity"].setValue(currentQuantity - 1);
  //   }

  //   if (this.promoCodeForm.get('promo_code').value) {
  //     this.removePromoCode();
  //   }
  // }


  // Update the addOne method

  addOne(raffle: FormGroup, index: number) {
    const currentQuantity = raffle.get('quantity').value || 0;
    raffle.get('quantity').setValue(currentQuantity + 1);
    this.updateCartQuantity(raffle.value.event_id, currentQuantity + 1);

    if (this.promoCodeForm.get('promo_code').value) {
      this.removePromoCode();
    }
  }

  removeOne(raffle: FormGroup, index: number) {
    const currentQuantity = raffle.get('quantity').value || 0;
    if (currentQuantity > 1) {
      raffle.get('quantity').setValue(currentQuantity - 1);
      this.updateCartQuantity(raffle.value.event_id, currentQuantity - 1);
    }

    if (this.promoCodeForm.get('promo_code').value) {
      this.removePromoCode();
    }
  }


  updateCartQuantity(eventId: string, newQuantity: number) {
    let cartData = this.common.getCart(this.organizationid, this.common.raffleCartType);
    if (cartData && cartData.raffles) {
      cartData.raffles = cartData.raffles.map((item: any) => {
        if (item.event_id === eventId) {
          return { ...item, quantity: newQuantity };
        }
        return item;
      });
      this.common.addToCart(cartData, this.common.raffleCartType);
    }
  }


  calculateCartTotal(): number {
    let total = 0;
    const raffleControls = this.getRaffleControls();

    raffleControls.controls.forEach((control: AbstractControl) => {
      const formGroup = control as FormGroup;
      const quantity = formGroup.get('quantity')?.value || 0;
      const price = formGroup.get('price')?.value || 0;
      if (formGroup.get('isSelected')?.value) {
        total += (price * quantity);
      }
    });

    this.finalTotal = total;
    // Sponsorship package value must be included in the amount shown at checkout.
    total += this.getSponsorshipPackageTotal();
    this.finalTotal = total;

    return total;
  }

  getRaffleFromCart() {
    this.spinnerService.show();
    this.raffleService.getOrganizationRaffles(this.organizationid).subscribe(res => {
      if (res) {
        this.raffleList = res.filter((x: any) => x.open);

        // Update cart raffles with their raffle names
        if (this.cartData && this.cartData.raffles) {
          this.cartRaffles = this.cartData.raffles.map(raffle => {
            let raffleDetail;
            if (raffle.raffle_prize_id) {
              // If it's a prize, find the raffle it belongs to
              raffleDetail = this.raffleList.find(r => r.event_id === raffle.raffle_id);
            } else {
              // If it's a raffle ticket, use its own event_id
              raffleDetail = this.raffleList.find(r => r.event_id === raffle.event_id);
            }

            return {
              ...raffle,
              raffleName: raffleDetail?.name || raffleDetail?.event_id
            };
          });
        }
        this.cartRaffles = this.cartData.raffles;
        this.setFormData();
      }
      this.spinnerService.hide();
    }, error => {
      this.spinnerService.hide();
    });
  }

  onSelectedChange(raffle: any) {
    let mainProductFormGroupArray = <FormArray>this.form.controls['raffles'];
    mainProductFormGroupArray.updateValueAndValidity();

    if (raffle.value.isSelected) {
      raffle.controls["quantity"].setValidators([Validators.required, Validators.min(1)]);

    }
    else {
      raffle.controls["quantity"].clearValidators();
    }
    raffle.controls["quantity"].updateValueAndValidity();
  }
  openPromoCodeModal(content: any) {
    this.modalRef = this.modalService.open(content, { centered: true });
    this.promoCodeForm.controls["promo_code"].setValue(null);
    this.discountAmount = 0;
    this.discountCategoryItems = [];
  }

  closePromoCodeModal(): void {
    if (this.modalRef) {
      this.modalRef.close();
    }
    this.promoCodeForm.controls["promo_code"].setValue(null);
    // this.addPromoCodeModal.hide();
  }

  removePromoCode() {
    this.promoCodeForm.controls["promo_code"].setValue(null);
    this.discountAmount = 0;
    this.discountCategoryItems = [];
  }

  applyPromoCode() {
    if (this.promoCodeForm.valid) {
      this.promoCodeForm.controls["promo_code"].setValue(this.promoCodeForm.value.promo_code?.trim());

      let categoryItems: any = this.cartData.raffles.map((item: any, index: number) => {
        const raffleControl = this.getRaffleControls().at(index);
        const quantity = raffleControl.get('quantity')?.value || 0;        

        return {
          category_id: item.event_id,
          price: item.price,
          quantity: quantity // Use the updated quantity
        };
      });

      let request: any = {
        organization_id: this.organizationid,
        category: "raffle",
        category_items: categoryItems,
        promo_code: this.promoCodeForm.value.promo_code?.trim(),
        price_amount: this.getTotal()
      }

      this.spinnerService.show();
      this.common.applyPromoCodes(this.organizationid, request).subscribe((res: any) => {
        this.spinnerService.hide();
        if (res) {
          if (this.modalRef) {
            this.modalRef.close();
          }

          // Calculate the sum of (price * quantity) for all items in discount_category_items
          const totalPriceAmount = res.discount_category_items.reduce((total: number, item: any) => {
            return total + (item.price * item.quantity);
          }, 0);

          this.discountCategoryItems = res.discount_category_items;

          // Assign other values from the response
          this.price_amount = totalPriceAmount;
          this.discountAmount = res.discount_amount;
          this.promoCodeType = res.promo_code_type;
          this.promoCodeIdFromRes = res.promo_code_id;
        }
      },
        (error: any) => {
          this.spinnerService.hide();
          if (error.status === 400) {
            const invalidPromoCode = this.promoCodeForm.value.promo_code?.trim();
            this.promoCodeForm.controls['promo_code'].setErrors({ invalidPromoCode: `Invalid Promo Code: ${invalidPromoCode}` });
          }
        }
      );
    }
    else {
      this.common.markAsTouchedFormControl(this.promoCodeForm);
    }
  }

  getTotalWithPromocodes() {
    let total = this.getTotal();
    let amountAfterPromocode = (total - this.discountAmount);
    return amountAfterPromocode > 0 ? amountAfterPromocode : 0;
  }

  getPercentage() {
    const discount_percentage = (this.discountAmount / this.price_amount) * 100;
    return Math.round(discount_percentage);
  }

  getPromoType() {
    switch (this.promoCodeType) {
      case 'percent_discount':
        return 'Discount';
        break;
      case 'fixed_amount_discount':
        return 'Off';
        break;

      default:
        return '';
        break;
    }
  }

  isDiscountApplicable(categoryId: string): boolean {
    return !!this.discountCategoryItems.find(item => item.category_id === categoryId);
  }

  getDiscountPrice(categoryId: string): number | null {
    const discountItem = this.discountCategoryItems.find(item => item.category_id === categoryId);
    return discountItem ? discountItem.discount_price : null;
  }

  getDiscountAmount(category_id: string): number | null {
    const discountItem = this.discountCategoryItems.find(item => item.category_id === category_id);
    return discountItem ? discountItem.discount_amount : null;
  }

  getDiscountTotal(categoryId: string, quantity: number): number | null {
    const discountItem = this.discountCategoryItems.find(item => item.category_id === categoryId);
    return discountItem ? discountItem.discount_price * quantity : null;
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
    return this.getSelectedItemsCheckoutCount() + this.getSponsorshipPackageCount();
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

    if (availableQuantity > 0 && currentQuantity >= availableQuantity) {
      return;
    }

    packageItem.quantity = currentQuantity + 1;
    this.common.addToCart(this.cartData, this.common.raffleCartType);
  }

  removeSponsorshipQuantity(packageItem: any): void {
    const currentQuantity = Number(packageItem?.quantity || 1);
    if (currentQuantity <= 1) return;

    packageItem.quantity = currentQuantity - 1;
    this.common.addToCart(this.cartData, this.common.raffleCartType);
  }

}
