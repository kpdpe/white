import { isPlatformBrowser } from '@angular/common';
import { catchError, exhaustMap, finalize, filter, take, timeout } from 'rxjs/operators';
import { sponsorshipCheckoutError, sponsorshipCheckoutLines } from '../../../shared/sponsorship-checkout';
import { Component, OnDestroy, OnInit, ViewChild, Inject, PLATFORM_ID } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { timer, of, Subscription } from 'rxjs';
import { PaymentOrder, paymentAttemptKey } from '../../../shared/order-payment/order-payment.model';
import { environment } from '../../../../environments/environment';
import { AccountService } from '../../../services/account.service';
import { AuthenticationService } from '../../../services/authentication.service';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';
import { EventService } from '../../../services/event.service';
import { HandleErrors, ToastMessage } from '../../../_helpers/commonfunction';
import { ValidatorService } from '../../../_helpers/validator.service';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-new-event-checkout',
  templateUrl: './new-event-checkout.component.html',
  styleUrls: ['../../../shared/order-payment/channel-cart.css', './new-event-checkout.component.css', '../../../shared/order-payment/secure-checkout.css']
})
export class NewEventCheckoutComponent implements OnInit, OnDestroy {

  paymentDetails: any = null;
  @ViewChild('nativePayment') nativePayment: any;
  get paymentItems(): any[] { return this.paymentDetails?.purchased_items || []; }
  get paymentSponsor(): any { return this.paymentDetails?.order?.sponsorship_purchase; }
  paymentItemPrice(item: any): number { return Number(item?.price ?? item?.price_category?.price ?? item?.ticket_type?.price ?? 0); }
  get canEditPaymentCart(): boolean {
    if (!this.paymentOrder || !this.nativePayment?.ready || this.nativePayment?.busy || this.nativePayment?.awaitingConfirmation || this.paymentConfirmationPending) return false;
    try { return !!sessionStorage.getItem('event-cart-before-payment:' + this.paymentOrderId) && !sessionStorage.getItem(paymentAttemptKey(this.organizationid,this.paymentOrderId)); } catch { return false; }
  }
  editPaymentCart(): void {
    if (!this.canEditPaymentCart) return;
    try {
      const cart = JSON.parse(sessionStorage.getItem('event-cart-before-payment:' + this.paymentOrderId));
      if (cart.organization_id !== this.organizationid) return;
      this.common.addToCart(cart, this.common.eventCartType);
      sessionStorage.removeItem(this.paymentStorageKey);
      this.paymentPoll?.unsubscribe();
      window.location.reload();
    } catch { this.paymentStatusMessage = 'Your cart could not be restored. Please contact support.'; }
  }
  paymentUrl = '';
  paymentActive = false;
  paymentConfirmationPending = false;
  paymentOrder: PaymentOrder | null = null;
  paymentOrderId = '';
  paymentStatusMessage = '';
  private paymentPoll?: Subscription;
  private get paymentStorageKey(): string { return 'event-payment:' + this.organizationid; }
  private startNativePayment(url: string, orderId: string): void {
    const parsed = new URL(url);
    const configured = new URL(environment.paymentIntakeUrl);
    if (parsed.protocol !== 'https:' || parsed.origin !== configured.origin) throw new Error('Invalid payment origin');
    this.paymentUrl = parsed.href;
    this.paymentOrderId = orderId;
    this.paymentActive = true;
    this.paymentOrder = null;
    this.checkoutStage = true;
    try { sessionStorage.setItem(this.paymentStorageKey, JSON.stringify({ url: parsed.href, orderId })); } catch {}
    this.paymentPoll?.unsubscribe();
    if (isPlatformBrowser(this.platformId)) this.paymentPoll = timer(0, 5000).pipe(
      exhaustMap(() => this.eventService.getOrderDetails(orderId).pipe(timeout(15000), catchError(() => {
        this.paymentStatusMessage = 'Unable to check payment status right now. We will keep checking.';
        return of(null);
      }))),
      filter((response: any) => {
        if (!response?.order) return false;
        const order = response.order;
        if (response.owner_id !== this.organizationid || (order.ticket_order_id && order.ticket_order_id !== orderId)) {
          this.paymentOrder = null;
          this.paymentStatusMessage = 'This order does not match the current organization. Please return to your event.';
          return false;
        }
        this.paymentDetails = response;
        const status = String(order.status_state || '').trim().toLowerCase();
        this.paymentStatusMessage = 'Payment status: ' + (order.status_state || 'Pending');
        if (status === 'paid') return true;
        const amount = Number(order.total_amount);
        if (['cancelled','canceled','refunded','closed','expired'].includes(status) || order.total_amount == null || !Number.isFinite(amount) || amount < 0) {
          this.paymentOrder = null;
          this.paymentStatusMessage = 'This order is not available for payment. Please view your order status.';
          return false;
        }
        if (!this.paymentOrder) this.paymentOrder = {
          id: orderId, number: order.order_number, organizationId: response.owner_id, amount,
          email: order.email || '', payerAccountId: order.payer_account_id,
          transactionType: 5001, qrCodeType: 'ticket', sponsorUsername: parsed.searchParams.get('sponsor') || undefined,
          emailId: parsed.searchParams.get('emailid') || undefined, actionId: parsed.searchParams.get('actionid') || undefined
        };
        else if (this.paymentOrder.amount !== amount) {
          this.paymentOrder = null;
          this.paymentStatusMessage = 'Your order total changed. Reload this page to review it before paying.';
          this.paymentPoll?.unsubscribe();
        }
        return false;
      }), take(1)
    ).subscribe(() => {
      try { sessionStorage.removeItem(this.paymentStorageKey); sessionStorage.removeItem(paymentAttemptKey(this.organizationid,orderId)); sessionStorage.removeItem('event-cart-before-payment:' + orderId); } catch {}
      this.router.navigate(['/event/event-order', orderId], { queryParams: { organizationid: this.organizationid } });
    });
  }
  checkoutStage = false;
  clearCartPrompt = false;
  submitting = false;
  get cartLineCount(): number { return this.getTicketTypeControls().length + this.getSponsorshipPackages().length; }
  get selectedSponsorships(): any[] { return this.getSponsorshipPackages().filter(item => item.isSelected !== false); }
  get selectedTickets(): number {
    return this.getTicketTypeControls().controls.reduce((count, row) =>
      count + (row.value.isSelected && row.valid ? Number(row.value.quantity) : 0), 0);
  }

  get invalidSelection(): boolean {
    return this.getTicketTypeControls().controls.some(row =>
      row.value.isSelected && (row.invalid || !!row.value.numberOnHandCustomError));
  }

  beginCheckout(): void {
    if (this.getCheckoutItemCount() < 1) return;
    this.checkoutStage = true;
    setTimeout(() => document.getElementById('checkout-contact-heading')?.focus());
  }
  clearEventCart(): void {
    this.getTicketTypeControls().clear();
    this.cartData = { organization_id: this.organizationid, ticketTypes: [], sponsorshipPackages: [] };
    this.cartTicketTypes = [];
    this.common.addToCart(this.cartData, this.common.eventCartType);
    this.removePromoCode();
    this.clearCartPrompt = false;
    this.checkoutStage = false;
  }
  qrcode_id: any;
  organizationid: any;
  fetchedParams: any;
  eventSpinnerName = "eventSpinner";
  userProfileSpinnerName = "userProfileSpinner"
  campaignsData: any;
  form: FormGroup;
  cartData: any;
  cartTicketTypes: any = [];
  countinueAsGuest = false;
  allowedToCheckout = false;
  isLoginClicked = false;
  isForgetPassword = false;
  isResetPassword = false;
  isIndividualSignUp = false;
  isVerification = false;
  accountInfo: any;
  // userShippingAddress: any = [];
  userProfileData: any;
  //shippingProfileDropDownFields: Object = { text: 'name', value: 'name' };
  //selectShippingAddress: any;
  //@ViewChild('ddlSelectShippingAddress')
  //public ddlSelectShippingAddress: DropDownListComponent;
  eventList: any = []
  banner_url: any;
  banner_title: any;
  emailId: any;
  actionId: any;
  isPromoCodePopupVisible = false;
  appliedPromoCodes: string[] = [];
  // @ViewChild('addPromoCodeModal') public addPromoCodeModal: ModalDirective;
  promoCodeForm: FormGroup;
  eventId: any;
  price_amount: number;
  discountAmount: number;
  promoCodeType: any;
  campaignDataEventSubscription: any;
  private modalRef: NgbModalRef;
  cartEventIds: any = [];
  discountCategoryItems: any[] = [];
  logoutEventSubscription: any;
  signInResultEventSubscription: any;
  quantityTouched: boolean = false;
  // isTicketFree:boolean = false;
  promoCodeIdFromRes: any;

  constructor(@Inject(PLATFORM_ID) private platformId: object, private router: Router, private route: ActivatedRoute
    , private eventService: EventService, private spinnerService: NgxSpinnerService
    , private campaignService: CampaignService, private _fb: FormBuilder, private modalService: NgbModal
    , public common: CommonService, public authService: AuthenticationService, private accountService: AccountService
    , private handleErrors: HandleErrors, private toastMessage: ToastMessage
  ) {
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

    // Moved inside — organizationid is now set
    this.cartData = this.common.getCart(this.organizationid, this.common.eventCartType);

    // Sponsorship packages can be purchased without a ticket. In that case
    // there is no ticket response available to provide the event image, so
    // enrich sponsorship cart items from the organization event list.
    this.loadSponsorshipEventDetails();
    
    if (this.cartData && this.cartData.ticketTypes?.length > 0) {
      this.getTicketTypesFromCart();
    }
  });

  

    // if (!this.organizationid) {
    //   history.back();
    // }

    // this.cartData = this.common.getCart(this.organizationid, this.common.eventCartType);
    
    // if (this.cartData && this.cartData.ticketTypes?.length > 0) {
    //   //this.getTicketTypesFromCart();
    //   //this.getOrganizationEvents();
    //   this.getTicketTypesFromCart();
    // }

    // this.getDashboardInfo();
    // this.logoutEventSubscription = this.authService.getLogoutEventTrigger().subscribe((data: any) => {
    //   this.onLogout();
    // });

    this.signInResultEventSubscription = this.authService.getSignInResultEventTrigger().subscribe((data: any) => {
      if (data?.isLoggedIn) {
        this.countinueAsGuest = false;
        this.getUserProfile();
      }
    });
  }

  ngOnDestroy(): void {
    this.paymentPoll?.unsubscribe();
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
    this.signInResultEventSubscription?.unsubscribe();
    this.logoutEventSubscription?.unsubscribe();
  }

  ngOnInit(): void {
    try {
      const saved = JSON.parse(sessionStorage.getItem(this.paymentStorageKey) || 'null');
      if (saved?.url && saved?.orderId && new URL(saved.url).searchParams.get('orderid') === saved.orderId) this.startNativePayment(saved.url, saved.orderId);
    } catch {}
    this.form = new FormGroup({
      ticketTypes: this._fb.array([], {
        validators: ValidatorService.atLeastOneCheckboxCheckedValidator(1, 'isSelected')
      }),
      total: new FormControl(null),
      contactInfo: new FormGroup({
        email: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator, ValidatorService.emailValidator]),
      })
    });

    // contactInfo: new FormGroup({
      // name: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
      // email: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator, ValidatorService.emailValidator]),
      // notes: new FormControl(null),
      //shippingAddress: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
      //state: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
      //zipCode: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator, Validators.pattern(/(^\d{5}$)|(^\d{5}-\d{4}$)/)]),
      //phoneNumber: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator, Validators.minLength(10)]),
    // })

    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Event-Checkout').subscribe(res => {

      },
        error => {

        });
    }

    this.getUserProfile();
    this.authService.getLogoutEventTrigger().subscribe((data: any) => {
      this.onLogout();
    });

    this.promoCodeForm = new FormGroup({
      promo_code: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
    })

    // this.form.controls['quantity'].valueChanges.subscribe((value) => {
    //   if (this.form.controls['quantity'].dirty && value !== null && value !== undefined) {
    //     this.quantityTouched = true;
    //   }
    // });
    const ticketTypeArray = this.form.get('ticketTypes') as FormArray;
    ticketTypeArray.valueChanges.subscribe(() => {
      this.quantityTouched = true;
    });

  }

  // onSelectedChange(ticketType: FormGroup) {
  //   let mainTicketTypeFormGroupArray = <FormArray>this.form.controls['ticketTypes'];
  //   mainTicketTypeFormGroupArray.updateValueAndValidity();

  //   if (ticketType.value.isSelected) {
  //     // ticketType.controls["quantity"].setValidators([Validators.required, Validators.min(1)]);
  //     this.addValidatorsToQuantity(ticketType, ticketType.value.ticketType);
  //   }
  //   else {
  //     ticketType.controls["quantity"].clearValidators();
  //   }
  //   ticketType.controls["quantity"].updateValueAndValidity();
  //   this.checkIfQualityIsValid();
  // }

  onSelectedChange(item: any, itemType: 'ticket' | 'sponsorship' = 'ticket'): void {
    // Sponsorship package
    if (itemType === 'sponsorship') {
      item.isSelected = !!item.isSelected;

      // Save updated sponsorship selection to cart
      this.common.addToCart(
        this.cartData,
        this.common.eventCartType
      );

      // Recalculate promo if one is applied
      if (this.promoCodeForm.get('promo_code')?.value) {
        this.applyPromoCode();
      }

      return;
    }

    this.removePromoCode();
    // Event ticket
    const mainTicketTypeFormGroupArray =
      this.form.controls['ticketTypes'] as FormArray;

    mainTicketTypeFormGroupArray.updateValueAndValidity();

    if (item.value.isSelected) {
      this.addValidatorsToQuantity(item, item.value.ticketType);
    } else {
      item.controls['quantity'].clearValidators();
    }

    item.controls['quantity'].updateValueAndValidity();
    this.checkIfQualityIsValid();
  }

  addValidatorsToQuantity(ticketTypeForm: FormGroup, ticketType: any) {
    let min_allowed = 0;
    let max_allowed = 0;
    let number_on_hand = ticketType.number_on_hand;
    let quantityValidatores = [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)];
    if (ticketType.min_allowed > 0 && ticketType?.number_on_hand >= ticketType.min_allowed) {
      quantityValidatores.push(Validators.min(ticketType.min_allowed));
      min_allowed = ticketType.min_allowed;
    }
    else {
      ticketType.isSoldOut = true;
      ticketType.reason = "Minimum allowed is greater than number on hand";
    }

    if ((!ticketType.max_allowed || ticketType.max_allowed == 0) && ticketType?.number_on_hand > 0) {
      quantityValidatores.push(Validators.max(ticketType.number_on_hand));
      max_allowed = ticketType.number_on_hand;
    }
    else if (ticketType.max_allowed > 0 && ticketType?.number_on_hand > ticketType.max_allowed) {
      quantityValidatores.push(Validators.max(ticketType.max_allowed));
      max_allowed = ticketType.max_allowed;
    }
    else if (ticketType.max_allowed > 0 && ticketType?.number_on_hand <= ticketType.max_allowed) {
      quantityValidatores.push(Validators.max(ticketType.number_on_hand));
      max_allowed = ticketType.number_on_hand;
    }
    ticketTypeForm.controls["quantity"].setValidators(quantityValidatores);
    ticketTypeForm.controls["minAllowed"].setValue(min_allowed);
    ticketTypeForm.controls["max_allowed"].setValue(max_allowed);
    ticketTypeForm.controls["number_on_hand"].setValue(number_on_hand);
    ticketTypeForm.controls["minAllowed"].updateValueAndValidity();
    ticketTypeForm.controls["max_allowed"].updateValueAndValidity();
    ticketTypeForm.controls["number_on_hand"].updateValueAndValidity();

    return {
      quantityValidatores: quantityValidatores,
      minAllowed: min_allowed,
      max_allowed: max_allowed,
      number_on_hand: number_on_hand
    }
  }

  setFormData(ticketTypes: any) {
    if (this.cartTicketTypes?.length > 0) {

      let mainTicketTypeFormGroupArray = <FormArray>this.form.controls['ticketTypes'];

      for (var i = 0; i < this.cartTicketTypes.length; i++) {
        let ticketType = this.cartTicketTypes[i];

        let ticketTypeItems = ticketTypes.filter((x: any) => {
          return x.ticket_type_id == ticketType.ticket_type_id;
        });
        let newFormgroup = new FormGroup({
          event_id: new FormControl(ticketType.event_id),
          ticket_type_id: new FormControl(ticketTypeItems[0].ticket_type_id),
          quantity: new FormControl(ticketType.quantity, [Validators.required, Validators.min(1)]),
          ticketType: new FormControl(ticketTypeItems[0]),
          name: new FormControl(ticketTypeItems[0].name),
          // price: new FormControl(ticketTypeItems[0].has_price_categories ? ticketType.selectedPriceCategory?.price : ticketTypeItems[0].price),
          price: new FormControl(ticketTypeItems[0].price),
          eventDetail: new FormControl(ticketTypeItems[0].eventDetail),
          temp_id: new FormControl(ticketType.temp_id),
          isSelected: new FormControl(true),
          has_price_categories: new FormControl(ticketTypeItems[0].has_price_categories),
          selectedPriceCategory: new FormControl(ticketTypeItems[0].has_price_categories ? ticketType.selectedPriceCategory : null),
          numberOnHandCustomError: new FormControl(""),
          minAllowed: new FormControl(0),
          max_allowed: new FormControl(0),
          number_on_hand: new FormControl(0)


        });
        if (ticketTypeItems[0].has_price_categories && ticketTypeItems[0].price_categories.length > 0) {
          let priceCat = ticketTypeItems[0].price_categories.filter((x: any) => {
            return x.name == ticketType.selectedPriceCategory.name;
          });
          if (priceCat && priceCat.length > 0) {
            newFormgroup.controls["price"].setValue(priceCat[0].price);
          }
        }

        let validatorsData = this.addValidatorsToQuantity(newFormgroup, newFormgroup.value.ticketType);

        mainTicketTypeFormGroupArray.controls.push(newFormgroup);
      }
      this.checkIfQualityIsValid();
      mainTicketTypeFormGroupArray.updateValueAndValidity();
    }
  }
  getTicketTypeControls(): any {
    if (this.form.get('ticketTypes')) {
      let formarray = this.form.get('ticketTypes') as FormArray;
      return formarray;
      //return (this.form.controls["attributes"] as FormArray).controls as FormGroup[];
    }
    return [];
  }

  getSelectedItemsCheckoutCount(): any {
    let count = 0;
    if (this.form.get('ticketTypes')) {

      const control = <FormArray>this.form.controls['ticketTypes'];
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
  private loadSponsorshipEventDetails(): void {
    const sponsorships = Array.isArray(this.cartData?.sponsorshipPackages)
      ? this.cartData.sponsorshipPackages
      : [];

    if (!sponsorships.length || !this.organizationid) {
      return;
    }

    // Reuse the same event/module source used by package purchase. This keeps
    // package-only carts visually identical to ticket carts.
    this.common.getOrganizationModuleList(this.organizationid, 'tickets').subscribe({
      next: (events: any[]) => {
        const eventList = Array.isArray(events) ? events : [];

        sponsorships.forEach((sponsorship: any) => {
          if (sponsorship?.eventDetail?.image_url) {
            return;
          }

          const eventDetail = eventList.find(
            (event: any) => String(event?.event_id) === String(sponsorship?.event_id)
          );

          if (eventDetail) {
            sponsorship.eventDetail = eventDetail;
          }
        });
      },
      error: () => {
        // Keep checkout usable even if the optional event-image lookup fails.
      }
    });
  }

  getSponsorshipPackages(): any[] {
    return Array.isArray(this.cartData?.sponsorshipPackages)
      ? this.cartData.sponsorshipPackages
      : [];
  }

  getSponsorshipPackageCount(): number {
    return this.getSponsorshipPackages().reduce(
      (total: number, item: any) =>
        total +
        (item?.isSelected !== false
          ? Number(item?.quantity || 1)
          : 0),
      0
    );
  }

  getCheckoutItemCount(): number {
    return this.getSelectedItemsCheckoutCount() + this.getSponsorshipPackageCount();
  }

  getSponsorshipPackageTotal(): number {
    return this.getSponsorshipPackages().reduce(
      (total: number, item: any) =>
        total +
        (item?.isSelected !== false
          ? Number(item?.price || 0) * Number(item?.quantity || 1)
          : 0),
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
    this.common.addToCart(this.cartData, this.common.eventCartType);

    if (this.promoCodeForm.get('promo_code')?.value) {
      this.applyPromoCode();
    }
  }

  removeSponsorshipQuantity(packageItem: any): void {
    const currentQuantity = Number(packageItem?.quantity || 1);

    if (currentQuantity <= 1) {
      return;
    }

    packageItem.quantity = currentQuantity - 1;
    this.common.addToCart(this.cartData, this.common.eventCartType);

    if (this.promoCodeForm.get('promo_code')?.value) {
      this.applyPromoCode();
    }
  }

  deleteSponsorshipPackage(packageItem: any): void {
    const packages = this.getSponsorshipPackages();
    const index = packages.findIndex(
      (item: any) => String(item?.temp_id) === String(packageItem?.temp_id)
    );

    if (index > -1) {
      packages.splice(index, 1);
      this.common.addToCart(this.cartData, this.common.eventCartType);
    }

    if (this.getCheckoutItemCount() === 0) {
      this.removePromoCode();
    } else if (this.promoCodeForm.get('promo_code')?.value) {
      this.applyPromoCode();
    }
  }

  getContactForm(): any {
    if (this.form.controls["contactInfo"]) {
      return this.form.controls["contactInfo"] as FormGroup;
    }
    return null;
  }
  cartLoading = false;
  cartLoadFailed = false;

  getTicketTypesFromCart() {
    this.cartLoading = true;
    this.cartLoadFailed = false;
    this.cartTicketTypes = this.cartData.ticketTypes;

    let result = this.cartData.ticketTypes.map((x: any) => x.ticket_type_id);
    let request: any = {
      account_id: this.organizationid,
      ticket_type_ids: result
    }
    this.spinnerService.show();

    this.eventService.getCheckoutEventTicketTypes(this.organizationid, request).pipe(finalize(() => this.cartLoading = false)).subscribe((res: any) => {
      // if(res?.length == 1 && res[0].ticket_type?.price_categories[0]?.price == 0){
      //   this.isTicketFree = true;
      // }
      if (res && res.length > 0) {
        let removeTicketTypeFromCart: any = [];
        let bookableTicketTypes = [];

        // Event cart event_ids from the API response
        this.cartEventIds = res.map((e: any) => e.ticket_event.event_id);

        for (var i = 0; i < this.cartData.ticketTypes.length; i++) {
          let currentCartTicketType = this.cartData.ticketTypes[i];

          let ticketTypeItems = res.filter((x: any) => {
            return x.ticket_type.ticket_type_id == currentCartTicketType.ticket_type_id;
          });
          if (ticketTypeItems && ticketTypeItems.length > 0) {
            let ticketType = ticketTypeItems[0].ticket_type;
            ticketType.eventDetail = ticketTypeItems[0].ticket_event;
            this.eventId = ticketTypeItems[0].ticket_event.event_id;

            //if (ticketType.eventDetail.event_id == ticketType.event_id && ticketType.eventDetail.open && new Date(ticketType.eventDetail.event_datetime).getTime() > new Date().getTime()) {

            //}
            //let selectedEventData = this.eventList.filter((x: any) => {
            //  return x.event_id == ticketType.event_id && x.open && new Date(x.event_datetime).getTime() > new Date().getTime();
            //});

            // Extract key details
            const { event_end_datetime, recurring_settings } = ticketType.eventDetail;
            const recurring_end_date = recurring_settings?.recurring_end_date;

            const noEndDates = event_end_datetime == '0001-01-01T00:00:00Z' && recurring_end_date == null;
            const hasEndTime = new Date(ticketType.eventDetail.event_datetime).getTime() || new Date(ticketType.eventDetail.recurring_settings?.recurring_end_date).getTime()

            // Main condition to allow
            if (ticketType.eventDetail.event_id === ticketType.event_id && ticketType.eventDetail.open && (noEndDates || hasEndTime)) {
              // if (ticketType.eventDetail.event_id == ticketType.event_id && ticketType.eventDetail.open && new Date(ticketType.eventDetail.event_datetime).getTime() > new Date().getTime()) {

              //ticketType.eventDetail = selectedEventData[0];
              if (ticketType.available && ticketType.number_on_hand > 0) {
                if (ticketType.has_price_categories == currentCartTicketType.has_price_categories) {
                  if (ticketType.has_price_categories && currentCartTicketType.selectedPriceCategory) {
                    let isPriceCategoryExist = ticketType.price_categories.filter((x: any) => {
                      return x.name == currentCartTicketType.selectedPriceCategory.name
                    });
                    if (isPriceCategoryExist && isPriceCategoryExist.length > 0) {
                      // add
                      bookableTicketTypes.push(ticketType);
                    }
                    else {
                      // remove
                      this.removeTicketTypeFromCartBeforeCreate(removeTicketTypeFromCart, currentCartTicketType);
                    }
                  }
                  else if (!ticketType.has_price_categories && !currentCartTicketType.selectedPriceCategory) {
                    // add
                    bookableTicketTypes.push(ticketType);
                  }
                  else {
                    this.removeTicketTypeFromCartBeforeCreate(removeTicketTypeFromCart, currentCartTicketType);
                  }

                }
                else {
                  this.removeTicketTypeFromCartBeforeCreate(removeTicketTypeFromCart, currentCartTicketType);
                }
              }
              else {
                this.removeTicketTypeFromCartBeforeCreate(removeTicketTypeFromCart, currentCartTicketType);
              }
            }
            else {
              this.removeTicketTypeFromCartBeforeCreate(removeTicketTypeFromCart, currentCartTicketType);
            }
          }
          else {
            this.removeTicketTypeFromCartBeforeCreate(removeTicketTypeFromCart, currentCartTicketType);
          }
        }

        if (removeTicketTypeFromCart.length > 0) {
          for (var i = 0; i < removeTicketTypeFromCart.length; i++) {
            var removeIndex = this.cartData.ticketTypes.map((item: any) => item.temp_id).indexOf(removeTicketTypeFromCart[i].temp_id);
            this.cartData.ticketTypes.splice(removeIndex, 1);
          }
          this.common.addToCart(this.cartData, this.common.eventCartType);

          if (this.cartData.ticketTypes.length === 0) {
            this.toastMessage.Error("This ticket is no longer available or has been sold out.");
          }
        }
        this.cartTicketTypes = this.cartData.ticketTypes;
        this.setFormData(bookableTicketTypes);
        this.spinnerService.hide();
      }
      else {
        // Remove only event tickets. Sponsorship packages in the same EventCart
        // must remain so the cart can contain both item types.
        this.toastMessage.Error("Sorry, this ticket is no longer available or has been sold out.");
        if (this.cartData?.ticketTypes) {
          this.cartData.ticketTypes = [];
        }
        this.common.addToCart(this.cartData, this.common.eventCartType);
        this.cartTicketTypes = [];
        this.spinnerService.hide();
      }

    },
      () => {
        this.cartLoadFailed = true;
        this.spinnerService.hide();
      }
    );
  }
  removeTicketTypeFromCartBeforeCreate(removeTicketTypeFromCart: any, currentCartTicketType: any) {
    let isAlreadyExist = removeTicketTypeFromCart.some((x: any) => {
      return x.ticket_type_id == currentCartTicketType.ticket_type_id && x.temp_id == currentCartTicketType.temp_id
    });
    if (!isAlreadyExist) {
      removeTicketTypeFromCart.push({
        ticket_type_id: currentCartTicketType.ticket_type_id,
        temp_id: currentCartTicketType.temp_id
      });
    }

  }

  deleteTicketType(ticketType: any, formIndex: number) {
    let mainTicketTypeFormGroupArray = <FormArray>this.form.controls['ticketTypes'];

    mainTicketTypeFormGroupArray.removeAt(formIndex);
    var removeIndex = this.cartData.ticketTypes.map((item: any) => item.temp_id).indexOf(ticketType.temp_id);
    if (removeIndex > -1) {
      this.cartData.ticketTypes.splice(removeIndex, 1);
    }
    this.common.addToCart(this.cartData, this.common.eventCartType);
    this.checkIfQualityIsValid();

    // Reapply the promo code after quantity change
    if (this.cartData.ticketTypes.length === 0) {
      this.removePromoCode();
    } else if (this.promoCodeForm.get('promo_code')?.value) {
      this.applyPromoCode();
    }
  }

  getTotal() {
    const mainTicketTypeFormGroupArray = <FormArray>this.form.controls['ticketTypes'];
    let total = 0.00;

    if (mainTicketTypeFormGroupArray.length > 0) {
      for (let i = 0; i < mainTicketTypeFormGroupArray.length; i++) {
        const formGroup = <FormGroup>mainTicketTypeFormGroupArray.controls[i];
        if (formGroup.valid && formGroup.value.isSelected) {
          total += Number(formGroup.value.price || 0) * Number(formGroup.value.quantity || 0);
        }
      }
    }

    // Sponsorship packages share the EventCart with event tickets and are
    // intentionally included in the same checkout total.
    total += this.getSponsorshipPackageTotal();

    return total;
  }

  removeCheckoutSponsorship(item: any): void {
    this.cartData.sponsorshipPackages = this.getSponsorshipPackages().filter(p => p !== item);
    this.common.addToCart(this.cartData, this.common.eventCartType);
  }

  onCheckout() {
    if (this.submitting || this.paymentOrderId) return;
    if (this.getTicketTypeControls().controls.some(item => item.value.isSelected && (!Number.isSafeInteger(Number(item.value.quantity)) || Number(item.value.quantity) < 1))) { this.toastMessage.Error('Choose positive whole ticket quantities.'); return; }
    const sponsorshipError = sponsorshipCheckoutError(this.getSponsorshipPackages().filter(item => item.isSelected !== false));
    if (sponsorshipError) { this.toastMessage.Error(sponsorshipError); return; }
    if (this.getCheckoutItemCount() > 0 && !this.checkIfChidlFormInvalid()) {
      let request: any = {
        organization_id: this.organizationid
      };

      // Add payer account if logged in
      if (this.authService.isUserLoggedIn()) {
        request.payer_account_id = this.accountInfo.id;
      }

      // Get email from contactInfo group
      let contactInfoFromGroup = this.form.controls['contactInfo'] as FormGroup;
      request.email = contactInfoFromGroup.getRawValue().email;
      // request.notes = contactInfoFromGroup.getRawValue().notes;

      // Collect order items
      let order_items = [];
      const control = <FormArray>this.form.controls['ticketTypes'];

      for (let i = 0; i < control.length; i++) {
        const formGroup = <FormGroup>control.controls[i];
        if (!formGroup.value.isSelected) {
          continue;
        }

        const eventId: any = formGroup.value.event_id;
        const ticketTypeId: any = formGroup.value.ticket_type_id;

        // Fetch additional info safely
        const eventLevelInfo = this.common.getAdditionalInfo(this.organizationid, "event", eventId, null);
        const ticketTypeInfo = this.common.getAdditionalInfo(this.organizationid, "tickettype", eventId, ticketTypeId);

        // TicketType wins
        const finalAdditionalInfo = (ticketTypeInfo && ticketTypeInfo.length > 0) ? ticketTypeInfo : eventLevelInfo || null;

        let order: any = {
          event_id: eventId,
          ticket_type_id: ticketTypeId,
          quantity: parseInt(formGroup.value.quantity),
        };

        // attach final additional info (either tickettype or event)
        if (finalAdditionalInfo) {
          order.additional_info = finalAdditionalInfo;
        }

        if (formGroup.value.has_price_categories && formGroup.value.selectedPriceCategory) {
          order.price_category = formGroup.value.selectedPriceCategory;
        }
        order_items.push(order);
      }

      request.order_items = order_items;

      // Sponsorship checkout
      const sponsorships = sponsorshipCheckoutLines(this.getSponsorshipPackages());
      if (sponsorships.length) request.sponsorship_checkouts = sponsorships;

      // Applied promo codes
      let appliedPromoCodes = [{
        category: "event",
        promo_code: this.promoCodeForm.value.promo_code?.trim() || "",
        promo_code_id: this.promoCodeIdFromRes,
        discount_category_items: this.discountCategoryItems.map(
          (d_items: any) => ({
            category_id: d_items.category_id,
            sub_category_id: d_items.sub_category_id,
            price: d_items.price,
            discount_price: d_items.discount_price,
            quantity: d_items.quantity,
            discount_amount: d_items.discount_amount
          })
        ),
        discount_amount: this.discountAmount || 0,
      }];

      request.applied_promo_codes = appliedPromoCodes;

      this.spinnerService.show();

      this.submitting = true;
      this.eventService.checkout(this.organizationid, request).pipe(finalize(() => this.submitting = false)).subscribe((res: any) => {
        if (res && res?.ticket_order_id) {
          try { sessionStorage.setItem('event-cart-before-payment:' + res.ticket_order_id, JSON.stringify(this.cartData)); } catch {}
          let paymentIntakeURL = environment.paymentIntakeUrl;
          paymentIntakeURL += "event?type=event&orderid=" + res?.ticket_order_id;

          if (this.authService.isUserLoggedIn()) {
            paymentIntakeURL += "&payeraccountid=" + this.accountInfo.id;
          }

          let queryParams = new URLSearchParams(this.fetchedParams).toString();
          paymentIntakeURL += '&' + queryParams;

          try {
            let mainTicketTypeFormGroupArray = <FormArray>this.form.controls['ticketTypes'];
            let removeFormData = [];
            if (mainTicketTypeFormGroupArray.length > 0) {
              for (let i = 0; i < mainTicketTypeFormGroupArray.length; i++) {
                const formGroup = <FormGroup>mainTicketTypeFormGroupArray.controls[i];
                if (formGroup.value.isSelected) {
                  var removeIndex = this.cartData.ticketTypes.map((item: any) => item.temp_id).indexOf(formGroup.value.temp_id);
                  this.cartData.ticketTypes.splice(removeIndex, 1);
                  removeFormData.push(formGroup.value);
                }
              }

              for (var i = 0; i < removeFormData.length; i++) {
                for (var j = 0; j < mainTicketTypeFormGroupArray.length; j++) {
                  const formGroup = <FormGroup>mainTicketTypeFormGroupArray.controls[j];
                  if (formGroup.value.temp_id == removeFormData[i].temp_id) {
                    mainTicketTypeFormGroupArray.removeAt(j);
                    break;
                  }
                }
              }
            }
            // The successful payment includes sponsorship packages as well.
            // Clear them together with the selected ticket items.
            this.cartData.sponsorshipPackages = (this.cartData.sponsorshipPackages || []).filter(item => item.isSelected === false);
            this.common.addToCart(this.cartData, this.common.eventCartType);
          } catch (e) {
            console.error('Error while updating cart data:', e);
          }
          this.spinnerService.hide();

          this.startNativePayment(paymentIntakeURL, res.ticket_order_id);
        } else {
          this.toastMessage.Error("Error Occurred, Please try again");
          this.spinnerService.hide();
        }
      },
        (error: any) => {
          this.handleErrors.HandleError(error);
          this.spinnerService.hide();
          if (error.status == 401) {
            this.onLogout();
          }
        }
      );
    } else {
      this.showErroFormErroMessage();
    }
  }

  checkIfChidlFormInvalid() {
    let isInvalid = false;
    const control = <FormArray>this.form.controls['ticketTypes'];
    const hasSponsorshipPackages = this.getSponsorshipPackageCount() > 0;
    const hasSelectedTickets = this.getSelectedItemsCheckoutCount() > 0;

    // Ticket validation is only required when ticket items are being checked out.
    // A sponsorship-only cart must not fail because the ticket FormArray is empty.
    if (hasSelectedTickets) {
      for (let i = 0; i < control.length; i++) {
        const formGroup = <FormGroup>control.controls[i];
        if (formGroup.value.isSelected && formGroup.invalid) {
          isInvalid = true;
          break;
        }
      }

      if (!isInvalid && this.checkIfQualityIsValid()) {
        isInvalid = true;
      }
    } else if (!hasSponsorshipPackages) {
      isInvalid = true;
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


    const control = <FormArray>this.form.controls['ticketTypes'];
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

  onQuantityChange($event: any, form: FormGroup) {
    timer(200).subscribe(() => {
      this.checkIfQualityIsValid();
    });
  }

  onQuantityInputChange(index: number) {
    this.quantityTouched = true;
    this.checkIfQualityIsValid();

    if (this.promoCodeForm.get('promo_code')?.value) {
      this.applyPromoCode();
    }
  }

  checkIfQualityIsValid() {
    let isInValid = false;
    let forms = [];
    const control = <FormArray>this.form.controls['ticketTypes'];
    for (let i = 0; i < control.length; i++) {
      const formGroup = <FormGroup>control.controls[i];
      formGroup.controls["numberOnHandCustomError"].setValue("");
      formGroup.controls["numberOnHandCustomError"].updateValueAndValidity();
      if (formGroup?.valid && formGroup?.value?.isSelected) {
        forms.push(formGroup);
      }
    }

    if (forms.length > 0) {
      let alreadyProcessed = [];
      for (var i = 0; i < this.cartTicketTypes.length; i++) {
        var current = this.cartTicketTypes[i];
        let isExist = alreadyProcessed.some((x: any) => {
          return x == current.ticket_type_id
        });
        if (isExist) {
          continue;
        }
        alreadyProcessed.push(current.ticket_type_id);
        let data = forms.filter((x: any) => {
          return x.value.ticket_type_id == current.ticket_type_id
        });
        if (data && data.length > 1) {
          let quantity = data.reduce((n, { value }) => n + ((value.quantity && value.quantity > 0) ? parseInt(value.quantity) : 0), 0)
          if (quantity > data[0].value.number_on_hand) {
            isInValid = true;
            for (var j = 0; j < data.length; j++) {
              var currentForm = data[j];
              currentForm.controls["numberOnHandCustomError"].setValue("Total available  " + data[0].value.number_on_hand + ", you have added total of " + quantity);
              currentForm.controls["numberOnHandCustomError"].updateValueAndValidity();
            }
          }
        }
      }
    }
    return isInValid;
  }

  getQualityError(currentForm: FormGroup) {
    let forms = [];
    const control = <FormArray>this.form.controls['ticketTypes'];
    for (let i = 0; i < control.length; i++) {
      const formGroup = <FormGroup>control.controls[i];
      formGroup.controls["numberOnHandCustomError"].setValue("");
      formGroup.controls["numberOnHandCustomError"].updateValueAndValidity();
      if (formGroup?.valid && formGroup?.value?.isSelected && currentForm.value.ticket_type_id == formGroup.value.ticket_type_id) {
        forms.push(formGroup);
      }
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
    
    // Resolve from first selected ticket
    const ticketControls = this.getTicketTypeControls().controls;

    for (const control of ticketControls) {
      if (!control.value?.isSelected) continue;

      const eventId = control.value.event_id;
      const ticketTypeId = control.value.ticket_type_id;

      const resolvedEmail = this.resolveGuestEmailByPriority(
        eventId,
        ticketTypeId
      );

      if (resolvedEmail) {
        this.form.get('contactInfo.email')?.setValue(resolvedEmail);
        this.form.get('contactInfo.email')?.enable(); // guest can edit
        break; // stop after first valid email
      }
    }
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
    if (this.authService.isUserLoggedIn()) {
      this.accountInfo = this.authService.getAccount();
      this.spinnerService.show();
      this.accountService.getUserProfile(this.accountInfo).subscribe((res: any) => {
        this.spinnerService.hide();
        if (res) {
          this.allowedToCheckout = true;
          this.userProfileData = res;
          const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
          contactInfoGroup.reset();
          contactInfoGroup.controls["email"].setValue(this.userProfileData?.email);
          contactInfoGroup.controls["email"].disable();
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

  onLogout() {
    this.authService.onLogout();
    this.countinueAsGuest = false;
    this.allowedToCheckout = false;
    this.userProfileData = null;
  }

  resetContactInfoFormGroup() {
    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    contactInfoGroup.reset();
    contactInfoGroup.controls["email"].enable();
    contactInfoGroup.controls["email"].setValue(this.userProfileData?.email);
  }

  getOrganizationEvents() {
    this.spinnerService.show();
    this.eventService.getOrganizationEvents(this.organizationid).subscribe(res => {
      if (res) {
        this.spinnerService.hide();
        this.eventList = res.filter((x: any) => {
          return x.open && new Date(x.event_datetime).getTime() > new Date().getTime();
        });
        if (this.eventList.length > 0) {
          this.getTicketTypesFromCart();
        }
        else {
          // empty cart
        }
      }
    },
      error => {
        this.spinnerService.hide(this.eventSpinnerName);
      }
    )
  }

  goBack() {
    history.back();
  }

  addOne(index: number) {
    const control = this.getTicketTypeControls().at(index).get('quantity');
    const currentQuantity = control.value || 0;
    control.setValue(currentQuantity + 1);
    control.markAsDirty(); // Mark as dirty when quantity is changed via buttons
    control.updateValueAndValidity();
    this.quantityTouched = true; // Set touched to true when plus button is clicked.

    // Re-check validity across all cart items for quantity limit errors
    this.checkIfQualityIsValid();

    if (this.promoCodeForm.get('promo_code').value) {
      this.removePromoCode();
    }
  }

  // Method to remove one item
  removeOne(index: number) {
    const control = this.getTicketTypeControls().at(index).get('quantity');
    const currentQuantity = control.value || 0;
    if (currentQuantity > 0) {
      control.setValue(currentQuantity - 1);
      control.markAsDirty(); // Mark as dirty when quantity is changed via buttons
      control.updateValueAndValidity();
      this.quantityTouched = true; // Set touched to true when minus button is clicked.

      // Re-check validity across all cart items for quantity limit errors
      this.checkIfQualityIsValid();
    }

    if (this.promoCodeForm.get('promo_code').value) {
      this.removePromoCode();
    }
  }

  getUrlParam(param: string): string | null {
    return this.route.snapshot.queryParamMap.get(param);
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

      const categoryItems = this.getTicketTypeControls().controls.filter(row => row.value.isSelected).map(ticketTypeControl => {
        const item = ticketTypeControl.value;
        const quantity = ticketTypeControl.get('quantity')?.value || 0;

        return {
          category_id: item.event_id,
          sub_category_id: item.ticket_type_id,
          price: item.price,
          quantity: quantity // Use the updated quantity
        };
      });

      let request: any = {
        organization_id: this.organizationid,
        category: "event",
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

  // isDiscountApplicable(categoryId: string): boolean {
  //   return !!this.discountCategoryItems.find(item => item.category_id === categoryId);
  // }

  // getDiscountPrice(categoryId: string): number | null {
  //   const discountItem = this.discountCategoryItems.find(item => item.category_id === categoryId);
  //   return discountItem ? discountItem.discount_price : null;
  // }

  // getDiscountAmount(category_id: string): number | null {
  //   const discountItem = this.discountCategoryItems.find(item => item.category_id === category_id);
  //   return discountItem ? discountItem.discount_amount : null;
  // }

  private _getApplicableDiscountItem(data: any): any | null {
    // Define potential category IDs in order of specificity (Most to Least)
    const categoryIdCandidates = [
      data?.selectedPriceCategory?.id, // 1. Price Category
      data?.ticket_type_id,            // 2. Ticket Type
      data?.event_id                   // 3. Event
    ];

    // Clean up and prioritize the search IDs
    const searchIds = categoryIdCandidates
      .map(id => typeof id === 'string' ? id.trim() : id)
      .filter(id => !!id); // Filter out null/undefined/empty string IDs

    for (const categoryId of searchIds) {
      const discountItem = this.discountCategoryItems.find((item: any) => item.category_id === categoryId);
      if (discountItem) {
        return discountItem; // Return the first match based on priority
      }
    }

    return null;
  }

  isDiscountApplicable(data: any): boolean {
    // Simply checks if a discount item exists
    return !!this._getApplicableDiscountItem(data);
  }

  getDiscountPrice(data: any): number | null {
    // Retrieves the discount_price property
    const discountItem = this._getApplicableDiscountItem(data);
    return discountItem ? discountItem.discount_price : null;
  }

  getDiscountAmount(data: any): number | null {
    // Retrieves the discount_amount property
    const discountItem = this._getApplicableDiscountItem(data);
    return discountItem ? discountItem.discount_amount : null;
  }

  // getDiscountTotal(categoryId: string, quantity: number): number | null {
  //   const discountItem = this.discountCategoryItems.find(item => item.category_id === categoryId);
  //   return discountItem ? discountItem.discount_price * quantity : null;
  // }
  showList: boolean = false;  // Controls the visibility of the ul

  toggleList(visible: boolean): void {
    this.showList = visible;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';

    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = { month: 'long', day: '2-digit', year: 'numeric' };

    return date.toLocaleDateString('en-US', options);
  }

  formatTime(dateString: string): string {
    if (!dateString) return '';

    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit', hour12: true };

    return date.toLocaleTimeString('en-US', options).replace(' ', ''); // Removes extra space in AM/PM
  }

  getTicketTypeDisplay(input: any): string {
    if (!input) {
      return '';
    }

    // If caller passed the full ticket-type control value
    if (typeof input === 'object') {
      const ticket_type = input;

      // If the ticket has a selectedPriceCategory (most specific), show that
      if (ticket_type.selectedPriceCategory && ticket_type.selectedPriceCategory.name) {
        return `${ticket_type.name} (${ticket_type.selectedPriceCategory.name})`;
      }

      // Next prefer the ticket type's own name (e.g. "General Admission")
      if (ticket_type.name) {
        return ticket_type.name;
      }
    }

    // Default fallback
    return '';
  }

  private extractEmailFromAdditionalInfo(additionalInfo: any[]): string | null {
    if (!Array.isArray(additionalInfo)) return null;

      const emailField = additionalInfo.find(
        (f: any) =>
          f.type === 'Email' &&
          typeof f.item_data === 'string' &&
          f.item_data.trim() !== ''
      );

      return emailField ? emailField.item_data.trim() : null;
    }

    private resolveGuestEmailByPriority(
    eventId: string,
    ticketTypeId: string
  ): string | null {

    // 1️Event-level (highest priority)
    const eventAdditionalInfo = this.common.getAdditionalInfo(
      this.organizationid,
      'event',
      eventId,
      null
    );

    const eventEmail = this.extractEmailFromAdditionalInfo(eventAdditionalInfo);
    if (eventEmail) {
      return eventEmail;
    }

    // 2️Ticket-type-level (fallback)
    const ticketTypeAdditionalInfo = this.common.getAdditionalInfo(
      this.organizationid,
      'tickettype',
      eventId,
      ticketTypeId
    );

    const ticketEmail = this.extractEmailFromAdditionalInfo(ticketTypeAdditionalInfo);
    if (ticketEmail) {
      return ticketEmail;
    }

    return null;
  }
}
