import { saveChannelCart } from '../../../shared/order-payment/channel-cart';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { environment } from '../../../../environments/environment';
import { AccountService } from '../../../services/account.service';
import { AuthenticationService } from '../../../services/authentication.service';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';
import { StoreService } from '../../../services/store.service';
import { HandleErrors, ToastMessage } from '../../../_helpers/commonfunction';
import { ValidatorService } from '../../../_helpers/validator.service';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { forkJoin, Subscription, timer } from 'rxjs';
import { switchMap, timeout } from 'rxjs/operators';
import { isPodProduct, normalizePodCountry } from '../../../services/print-on-demand';

// Phone is optional at checkout (GIVE-3099): blank (including an untouched
// mask) passes; a value that is entered must carry 10 to 15 digits.
export function optionalCheckoutPhone(control: AbstractControl): ValidationErrors | null {
  const digits = String(control.value ?? '').replace(/\D/g, '');
  if (!digits) return null;
  return digits.length >= 10 && digits.length <= 15 ? null : { minlength: true };
}

// Phone is optional at checkout (GIVE-3099): blank (including an untouched
// mask) passes; a value that is entered must carry 10 to 15 digits.
export function optionalCheckoutPhone(control: AbstractControl): ValidationErrors | null {
  const digits = String(control.value ?? '').replace(/\D/g, '');
  if (!digits) return null;
  return digits.length >= 10 && digits.length <= 15 ? null : { minlength: true };
}

@Component({
  selector: 'app-new-checkout',
  templateUrl: './new-checkout.component.html',
  styleUrls: ['./new-checkout.component.css']
})
export class NewCheckoutComponent implements OnInit, OnDestroy {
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
  campaignsData: any;
  isStoreItemLoading = false;
  isStoreLoading = false;

  selectedAttributes: any;
  form: FormGroup;
  cartData: any;
  cartProducts: any = [];

  countinueAsGuest = false;
  readonly countries = (() => {
    const names = new (Intl as any).DisplayNames(['en'], { type: 'region' });
    return 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
      .map(code => ({ code, label: names.of(code) }))
      .sort((a,b) => a.label.localeCompare(b.label));
  })();

  readonly regions = {
    US: 'AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming|AS American Samoa|GU Guam|MP Northern Mariana Islands|PR Puerto Rico|VI US Virgin Islands|AA Armed Forces Americas|AE Armed Forces Europe|AP Armed Forces Pacific'.split('|'),
    CA: 'AB Alberta|BC British Columbia|MB Manitoba|NB New Brunswick|NL Newfoundland and Labrador|NS Nova Scotia|NT Northwest Territories|NU Nunavut|ON Ontario|PE Prince Edward Island|QC Quebec|SK Saskatchewan|YT Yukon'.split('|')
  };

  get destination(): string {
    return this.getContactForm().get('countryCode').value;
  }

  cartLoadFailed = false;
  allowedToCheckout = false;
  isLoginClicked = false;
  isForgetPassword = false;
  isResetPassword = false;
  isIndividualSignUp = false;
  isVerification = false;
  accountInfo: any;
  userShippingAddress: any = [];
  userProfileData: any;
  selectShippingAddress: any;
  banner_url: any;
  banner_title: any;
  emailId: any;
  actionId: any;
  campaignDataEventSubscription: any;
  promoCodeForm: FormGroup;
  discountAmount: number;
  promoCodeType: any;
  price_amount: number;
  private modalRef: NgbModalRef;
  discountCategoryItems: any[] = [];
  logoutEventSubscription: any;
  signInResultEventSubscription: any;
  promoCodeIdFromRes: any;
  isShippingRequired: boolean = false;

  podAvailability: 'idle' | 'checking' | 'available' | 'unavailable' | 'error' = 'idle';
  podMessage = '';
  podAvailableItems: string[] = [];
  checkoutSubmitting = false;
  private podKey = '';
  private podRequest?: Subscription;
  private checkoutFormChanges?: Subscription;

  hasPodItems(): boolean {
    return this.selectedPodItems().length > 0;
  }

  private selectedPodItems(): any[] {
    return (this.form?.get('products') as FormArray)?.controls
      .filter(control => control.value.isSelected && control.value.isPrintOnDemand)
      .map(control => control.value) ?? [];
  }

  private podContextKey(): string {
    return JSON.stringify([this.organizationid, normalizePodCountry(this.form?.get('contactInfo.countryCode')?.value),
      this.selectedPodItems().map(item => [item.storefront_item_id, item.quantity])]);
  }

  podCheckoutBlocked(): boolean {
    return this.hasPodItems() && (this.podAvailability !== 'available' || this.podKey !== this.podContextKey());
  }

  refreshPodAvailability(force = false): void {
    const key = this.podContextKey();
    if (!force && key === this.podKey) return;
    this.podRequest?.unsubscribe();
    this.podKey = key;
    this.podAvailableItems = [];
    this.podMessage = '';
    this.podAvailability = 'idle';
    const products = this.selectedPodItems();
    if (!products.length) return;
    const country = normalizePodCountry(this.form.get('contactInfo.countryCode')?.value);
    if (!/^[A-Z]{2}$/.test(country)) {
      this.podMessage = 'Select a country or region to check delivery availability.';
      return;
    }
    this.podAvailability = 'checking';
    this.podMessage = 'Checking delivery availability…';
    const items = products.filter((item, index) => products.findIndex(other => other.storefront_item_id === item.storefront_item_id) === index);
    this.podRequest = timer(250).pipe(switchMap(() => forkJoin(items.map(item =>
      this.storeService.getPrintOnDemandOptions(this.organizationid, item.storefront_item_id, country).pipe(timeout(15000))))))
      .subscribe({
        next: results => {
          if (key !== this.podContextKey()) return;
          const unavailable = items.filter((_, index) => !results[index].selected_provider);
          if (unavailable.length) {
            this.podAvailability = 'unavailable';
            this.podMessage = 'Delivery is unavailable for ' + unavailable.map(item => item.name).join(', ') +
              ' in ' + country + '. Choose another destination or deselect these items.';
            return;
          }
          this.podAvailableItems = items.map(item => item.name);
          this.podAvailability = 'available';
          this.podMessage = 'Delivery services are available for your selected made-to-order items.';
        },
        error: () => {
          if (key !== this.podContextKey()) return;
          this.podAvailability = 'error';
          this.podMessage = 'We could not check delivery availability. Please retry before checking out.';
        }
      });
  }

  constructor(private router: Router, private route: ActivatedRoute
    , private storeService: StoreService, private spinnerService: NgxSpinnerService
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

    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Store-Checkout').subscribe(res => {

      },
        error => {

        });
    }
    this.cartData = this.common.getCart(this.organizationid, this.common.storeCartType);
    if (this.cartData && this.cartData.products?.length > 0) {
      this.getStoreItemFromCart();
      //this.cartProducts = this.cartData.products;
    }

    // this.getDashboardInfo();
    this.logoutEventSubscription = this.authService.getLogoutEventTrigger().subscribe((data: any) => {
      this.onLogout();
    });

    this.signInResultEventSubscription = this.authService.getSignInResultEventTrigger().subscribe((data: any) => {
      if (data?.isLoggedIn) {
        this.countinueAsGuest = false;
        this.getUserProfile();
      }
    });


  }

  ngOnDestroy(): void {
    this.podRequest?.unsubscribe();
    this.checkoutFormChanges?.unsubscribe();
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
    this.signInResultEventSubscription?.unsubscribe();
    this.logoutEventSubscription?.unsubscribe();
  }

  ngOnInit(): void {
    this.form = new FormGroup({
      products: this._fb.array([], {
        validators: ValidatorService.atLeastOneCheckboxCheckedValidator(1, 'isSelected')
      }),
      total: new FormControl(null),
      contactInfo: new FormGroup({
        firstName: new FormControl('', [Validators.required, ValidatorService.noWhitespaceValidator]),
        lastName: new FormControl('', [Validators.required, ValidatorService.noWhitespaceValidator]),
        name: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
        email: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator, ValidatorService.emailValidator]),
        // shippingAddress: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
        // state: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
        // city: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
        // zipCode: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator, Validators.pattern(/(^\d{5}$)|(^\d{5}-\d{4}$)/)]),
        shippingAddress: new FormControl(null),
        shippingAddress2: new FormControl(''),
        countryCode: new FormControl('US'),
        state: new FormControl(null),
        city: new FormControl(null),
        zipCode: new FormControl(null),
        phoneNumber: new FormControl(null, [optionalCheckoutPhone]),
        notes: new FormControl('')
      })
    });

    const contact = this.getContactForm();
    this.checkoutFormChanges = this.form.valueChanges.subscribe(() => {
      // Keep the existing single recipient name in the order contract.
      if (contact.controls.name.enabled) {
        const { firstName, lastName } = contact.getRawValue();
        contact.controls.name.setValue([firstName?.trim(), lastName?.trim()].filter(Boolean).join(' '), { emitEvent: false });
      }
      this.validationOnShippingRequirements();
      this.refreshPodAvailability();
    });

    this.promoCodeForm = new FormGroup({
      promo_code: new FormControl(null, [Validators.required, ValidatorService.noWhitespaceValidator]),
    })

    this.getUserProfile();
  }

  onSelectedChange(product: FormGroup) {
    this.removePromoCode();
    let mainProductFormGroupArray = <FormArray>this.form.controls['products'];
    mainProductFormGroupArray.updateValueAndValidity();

    if (product.value.isSelected) {
      let quantityValidators = product.value.quantityValidators;
      if (quantityValidators?.length > 0) {
        product.controls["quantity"].setValidators(quantityValidators);
      }
    }
    else {
      product.controls["quantity"].clearValidators();
    }
    product.controls["quantity"].updateValueAndValidity();

    this.validationOnShippingRequirements();
  }

  getInventoryData(inventoryData: any, selectedAttributesData: any) {
    const arraysEqual = (inventory: any[], selected: any[]): boolean => {
      if (inventory.length !== selected.length) return false;

      return inventory.every(item1 =>
        selected.some(item2 => item1.key === item2.name && item1.value === item2.selectedData.label)
      );
    };

    const matchingRecord = inventoryData.find(item =>
      arraysEqual(item.key_values, selectedAttributesData)
    );
    return matchingRecord
  }

  setFormData(storeItems: any) {
    if (this.cartProducts?.length > 0) {

      let mainProductFormGroupArray = <FormArray>this.form.controls['products'];

      for (var i = 0; i < this.cartProducts.length; i++) {
        let product = this.cartProducts[i];

        let productItems = storeItems.filter((x: any) => {
          return x.storefront_item_id == product.storefront_item_id;
        });
        let newFormgroup = new FormGroup({
          storefront_id: new FormControl(product.storefront_id),
          storefront_item_id: new FormControl(productItems[0].storefront_item_id),
          //quantity: new FormControl(product.quantity, [Validators.required, Validators.min(1)]),
          quantity: new FormControl(product.quantity, [Validators.required, Validators.min(1)]),
          notes: new FormControl(null),
          name: new FormControl(productItems[0].name),
          price: new FormControl(productItems[0].price),
          image_url: new FormControl(productItems[0].image_url),
          storefront_item_attribute_fields: new FormControl(product?.attributes ? product.attributes : []),
          temp_id: new FormControl(product.temp_id),
          isSelected: new FormControl(true),
          require_shipping_address: new FormControl(productItems[0]?.require_shipping_address || productItems[0]?.required_shipping_address || isPodProduct(productItems[0])),
          isPrintOnDemand: new FormControl(isPodProduct(productItems[0])),
          stockLimit: new FormControl(null),
          quantityValidators: new FormControl([])
        });
        let quantityValidators = [Validators.required, Validators.min(1), Validators.pattern(/^[1-9]\d*$/)]
        if (productItems[0]?.manage_inventory && !isPodProduct(productItems[0])) {
          if (productItems[0]?.inventory_field_items?.length > 0) {
            let inventoryatrributesData = this.getInventoryData(productItems[0]?.inventory_field_items, product?.attributes);
            if (inventoryatrributesData) {

              newFormgroup.controls.stockLimit.setValue(inventoryatrributesData.number_on_hand);
              quantityValidators.push(Validators.max(inventoryatrributesData.number_on_hand));
              //newFormgroup.controls['quantity'].addValidators()
              //newFormgroup.controls['quantity'].updateValueAndValidity();
            }
          }
        }
        newFormgroup.controls['quantityValidators'].setValue(quantityValidators);
        newFormgroup.controls['quantityValidators'].updateValueAndValidity();
        newFormgroup.controls['quantity'].addValidators(quantityValidators)
        newFormgroup.controls['quantity'].updateValueAndValidity();

        mainProductFormGroupArray.push(newFormgroup);
      }

      mainProductFormGroupArray.updateValueAndValidity();


    }
  }
  getProductControls(): any {
    if (this.form.get('products')) {
      let formarray = this.form.get('products') as FormArray;
      return formarray;
      //return (this.form.controls["attributes"] as FormArray).controls as FormGroup[];
    }
    return [];
  }

  getSelectedItemsCheckoutCount(): any {
    let count = 0;
    if (this.form.get('products')) {

      const control = <FormArray>this.form.controls['products'];
      for (let i = 0; i < control.length; i++) {
        const formGroup = <FormGroup>control.controls[i];
        if (formGroup.value.isSelected && formGroup.valid) {
          count += Number(formGroup.value.quantity);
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
  getStoreItemFromCart() {
    this.cartLoadFailed = false;
    this.cartProducts = this.cartData.products;
    let result = this.cartData.products.map((x: any) => x.storefront_item_id);
    let request: any = {
      account_id: this.organizationid,
      store_item_ids: result
    }

    this.spinnerService.show();
    this.storeService.getCheckoutStoresItems(this.organizationid, request).subscribe((res: any) => {

      if (res && res.length) {
        let removeProductFromCart: any = [];

        for (var i = 0; i < this.cartData.products.length; i++) {
          let currentCartProduct = this.cartData.products[i];
          let productItems = res.filter((x: any) => {
            return x.storefront_item_id == currentCartProduct.storefront_item_id;
          });
          if (productItems && productItems.length > 0) {
            let product = productItems[0];
            if ((product.has_attributes && currentCartProduct.attributes?.length > 0) ||
              (product.storefront_item_attributes.length == currentCartProduct.attributes?.length)) {
              for (var j = 0; j < currentCartProduct.attributes.length; j++) {
                let currentAttribute = currentCartProduct.attributes[j];
                let productAttributes = product.storefront_item_attributes.filter((x: any) => {
                  return x.storefront_item_attribute_id == currentAttribute.storefront_item_attribute_id;
                });

                if (productAttributes && productAttributes.length > 0) {
                  let productAttribute = productAttributes[0];

                  let fieldExist = productAttribute.fields.some((x: any) => {
                    return x.label == currentAttribute.selectedData.label && x.available;
                  });
                  if (fieldExist) {

                  }
                  else {
                    this.removeProductFromCartBeforeCreate(removeProductFromCart, currentCartProduct);
                    //removeProductFromCart.push({
                    //  storefront_item_id: currentCartProduct.storefront_item_id,
                    //  temp_id: currentCartProduct.temp_id
                    //});
                    break;
                  }

                }
                else {
                  this.removeProductFromCartBeforeCreate(removeProductFromCart, currentCartProduct);
                  //removeProductFromCart.push({
                  //  storefront_item_id: currentCartProduct.storefront_item_id,
                  //  temp_id: currentCartProduct.temp_id
                  //});
                  break;
                }
              }
            }
            else if ((product.storefront_item_attributes.length != currentCartProduct.attributes?.length)
              || (product.has_attributes && currentCartProduct.attributes?.length == 0)
              || (!product.has_attributes && currentCartProduct.attributes?.length > 0)) {
              this.removeProductFromCartBeforeCreate(removeProductFromCart, currentCartProduct);
              //removeProductFromCart.push({
              //  storefront_item_id: currentCartProduct.storefront_item_id,
              //  temp_id: currentCartProduct.temp_id
              //});
            }
            this.storeItemId = product.storefront_item_id;
          }
          else {
            this.removeProductFromCartBeforeCreate(removeProductFromCart, currentCartProduct);
            //removeProductFromCart.push({
            //  storefront_item_id: currentCartProduct.storefront_item_id,
            //  temp_id: currentCartProduct.temp_id
            //});
          }
        }

        if (removeProductFromCart.length > 0) {
          for (var i = 0; i < removeProductFromCart.length; i++) {
            var removeIndex = this.cartData.products.map((item: any) => item.temp_id).indexOf(removeProductFromCart[i].temp_id);
            this.cartData.products.splice(removeIndex, 1);
          }
          this.common.addToCart(this.cartData, this.common.storeCartType);
        }
        this.setFormData(res);
        this.validationOnShippingRequirements();
        this.spinnerService.hide();
      }
      else {
        this.cartLoadFailed = true;
        this.spinnerService.hide();
      }
    },
      () => {
        this.cartLoadFailed = true;
        this.spinnerService.hide();
      }
    );
  }
  removeProductFromCartBeforeCreate(removeProductFromCart: any, currentCartProduct: any) {
    let isAlreadyExist = removeProductFromCart.some((x: any) => {
      return x.storefront_item_id == currentCartProduct.storefront_item_id && x.temp_id == currentCartProduct.temp_id
    });
    if (!isAlreadyExist) {
      removeProductFromCart.push({
        storefront_item_id: currentCartProduct.storefront_item_id,
        temp_id: currentCartProduct.temp_id
      });
    }

  }


  // getDashboardInfo() {
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe((res: any) => {
  //     this.campaignsData = res;
  //     this.banner_url = res.available_service_info[0].banner_icon;
  //     this.banner_title = res.available_service_info[0].banner_title;
  //     if (res) {
  //       if (res?.account_type == "user") {

  //         // go back
  //       }
  //       else if (res?.account_type == "organization") {


  //       }
  //     }
  //   },
  //     (error: any) => {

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

  deleteProduct(product: any, formIndex: number) {
    let mainProductFormGroupArray = <FormArray>this.form.controls['products'];

    mainProductFormGroupArray.removeAt(formIndex);
    var removeIndex = this.cartData.products.map((item: any) => item.temp_id).indexOf(product.temp_id);
    this.cartData.products.splice(removeIndex, 1);
    this.common.addToCart(this.cartData, this.common.storeCartType);

    this.removePromoCode();
    this.validationOnShippingRequirements();
  }

  getTotal() {
    let mainProductFormGroupArray = <FormArray>this.form.controls['products'];
    let total = 0.00;
    if (mainProductFormGroupArray.length > 0) {
      for (let i = 0; i < mainProductFormGroupArray.length; i++) {
        const formGroup = <FormGroup>mainProductFormGroupArray.controls[i];
        if (formGroup.valid && formGroup.value.isSelected) {
          total += formGroup.value.price * parseInt(formGroup.value.quantity);
        }
      }
    }

    return total;
  }

  onCheckout() {
    if (this.checkoutSubmitting) return;
    this.validationOnShippingRequirements();
    if (this.podCheckoutBlocked()) {
      this.form.markAllAsTouched();
      this.refreshPodAvailability();
      return;
    }
    if (this.form.valid && !this.checkIfChidlFormInvalid()) {

      let request: any = {
        //account_id: this.organizationid,
        // shopper_account_id: this.authService.isUserLoggedIn() ? this.accountInfo.id : null
        organization_id: this.organizationid
      };
      request.save_address = false;
      if (this.authService.isUserLoggedIn()) {
        request.payer_account_id = this.accountInfo.id;
        request.save_address = this.requiresShipping() && this.selectShippingAddress === "Create Shipping Profile";
        if (this.selectShippingAddress == "Create Shipping Profile") {

          //request.use_saved_address = false;
        }

      }
      else {
        // request.use_saved_address = false;

      }


      let contactInfoFromGroup = this.form.controls['contactInfo'] as FormGroup;
      const contact = contactInfoFromGroup.getRawValue();
      const profile = this.optionalContact ? this.userProfileData : null;
      const enteredName = [contact.firstName, contact.lastName].map(part => part?.trim()).filter(Boolean).join(' ');
      const accountName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim();
      let shipping_address: any = {
        name: enteredName || contact.name || accountName || profile?.user_name || '',
        phone: contactInfoFromGroup.value.phoneNumber
      }
      let address: any = {
        street_1: contactInfoFromGroup.value.shippingAddress,
        postal_code: contactInfoFromGroup.value.zipCode,
        state: contactInfoFromGroup.value.state,
        city: contactInfoFromGroup.value.city
      };
      const countryCode = normalizePodCountry(contactInfoFromGroup.getRawValue().countryCode);
      if (this.requiresShipping() && countryCode) address.country_code = countryCode;
      if (this.requiresShipping()) address.street_2 = contactInfoFromGroup.getRawValue().shippingAddress2?.trim() || '';
      request.email = contact.email?.trim() || profile?.email;
      request.notes = contactInfoFromGroup.getRawValue().notes;
      shipping_address.address = this.requiresShipping() ? address : {};
      if (!this.requiresShipping()) shipping_address.phone = null;

      //address.city


      let order_items = [];
      const control = <FormArray>this.form.controls['products'];
      for (let i = 0; i < control.length; i++) {
        const formGroup = <FormGroup>control.controls[i];
        if (!formGroup.value.isSelected) {
          continue;
        }
        let order: any = {
          storefront_id: formGroup.value.storefront_id,
          storefront_item_id: formGroup.value.storefront_item_id,
          quantity: parseInt(formGroup.value.quantity)

        }

        let storefront_item_attribute_fields = [];
        if (formGroup.value.storefront_item_attribute_fields && formGroup.value.storefront_item_attribute_fields.length > 0) {
          for (var j = 0; j < formGroup.value.storefront_item_attribute_fields.length; j++) {
            let currentAttribute = formGroup.value.storefront_item_attribute_fields[j];
            let attribute: any = {};
            attribute.Key = currentAttribute.name;
            attribute.Value = currentAttribute.selectedData.label;
            /*attribute[currentAttribute.name] = currentAttribute.selectedData.label;*/
            storefront_item_attribute_fields.push(attribute);
          }
        }
        order.storefront_item_attribute_fields = storefront_item_attribute_fields;
        order_items.push(order);
      }

      request.order_items = order_items;
      request.shipping_address = shipping_address;

      // Applied promo codes setup
      let appliedPromoCodes = [{
        category: "store",
        promo_code: this.promoCodeForm.value.promo_code?.trim(),
        promo_code_id: this.promoCodeIdFromRes,
        discount_category_items: this.discountCategoryItems.map(
          (d_items: any) => ({
            category_id: d_items.category_id,
            sub_category_id: d_items.sub_category_id,
            price: d_items.price,
            discount_price: d_items.discount_price,
            quantity: d_items.quantity,
            discount_amount: d_items.discount_amount
          }
        )),
        discount_amount: this.discountAmount || 0
      }];

      request.applied_promo_codes = appliedPromoCodes;

      this.spinnerService.show();
      this.checkoutSubmitting = true;
      this.storeService.checkout(this.organizationid, request).subscribe((res: any) => {

        if (res && res?.order?.storefront_order_id) {
          saveChannelCart('store', res.order.storefront_order_id, this.cartData);
          // redirect to payment intake page
          // clear cart data
          let paymentIntakeURL = environment.paymentIntakeUrl;
          paymentIntakeURL += "store?type=store&orderid=" + res?.order?.storefront_order_id;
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
            let mainProductFormGroupArray = <FormArray>this.form.controls['products'];
            let removeFormData = [];
            if (mainProductFormGroupArray.length > 0) {
              for (let i = 0; i < mainProductFormGroupArray.length; i++) {
                const formGroup = <FormGroup>mainProductFormGroupArray.controls[i];
                if (formGroup.value.isSelected) {
                  var removeIndex = this.cartData.products.map((item: any) => item.temp_id).indexOf(formGroup.value.temp_id);
                  this.cartData.products.splice(removeIndex, 1);
                  removeFormData.push(formGroup.value);
                }

              }

              for (var i = 0; i < removeFormData.length; i++) {
                //let removeIndex = mainProductFormGroupArray.controls.map((item: any) => { item.value.temp_id }).indexOf(removeFormData[i].temp_id);
                //mainProductFormGroupArray.removeAt(removeIndex);

                for (var j = 0; j < mainProductFormGroupArray.length; j++) {
                  const formGroup = <FormGroup>mainProductFormGroupArray.controls[j];
                  if (formGroup.value.temp_id == removeFormData[i].temp_id) {
                    mainProductFormGroupArray.removeAt(j);
                    break;
                  }
                }
              }
            }
            this.common.addToCart(this.cartData, this.common.storeCartType);
          }
          catch (e) {

          }
          this.router.navigate(['/checkout/payment/store', res.order.storefront_order_id], {queryParams: this.fetchedParams});
          this.spinnerService.hide();



        }
        else {
          this.checkoutSubmitting = false;
          this.toastMessage.Error("Error occured, Please try again");
          this.spinnerService.hide();
        }

      },
        (error: any) => {
          this.checkoutSubmitting = false;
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
      setTimeout(() => document.querySelector<HTMLElement>('.store-checkout input.ng-invalid, .store-checkout select.ng-invalid')?.focus());

    }
  }
  checkIfChidlFormInvalid() {
    let isInvalid = false;
    const control = <FormArray>this.form.controls['products'];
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
    this.common.markAsTouchedFormControl(this.form);

    const control = <FormArray>this.form.controls['products'];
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

      this.spinnerService.show();
      this.accountService.getUserProfile(this.accountInfo).subscribe((res: any) => {
        this.spinnerService.hide();
        if (res) {
          this.userShippingAddress = [];
          this.allowedToCheckout = true;
          this.userProfileData = res;
          if (res.shipping_addresses && res.shipping_addresses.length > 0) {
            this.userShippingAddress = [...res.shipping_addresses];
          }
          this.addDefaultShippingProfile();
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
    this.resetContactInfoFormGroup();
    let defaultData = {
      name: "Create Shipping Profile",

    };
    this.selectShippingAddress = defaultData.name;
    this.userShippingAddress.push(defaultData);
    if (this.userProfileData?.shipping_addresses?.length > 0) {

      let address = this.userProfileData?.shipping_addresses[0];
      this.selectShippingAddress = address.name;
      this.onShippingProfileChange({ value: this.selectShippingAddress });
    }
    else {
      this.setDefaultShippingAddressData();
    }
  }

  setDefaultShippingAddressData() {
    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    let address = this.userProfileData?.address;

    if (address) {
      contactInfoGroup.controls["email"].setValue(this.userProfileData?.email?.trim());
      contactInfoGroup.controls["shippingAddress"].setValue(address?.street_1?.trim());
      contactInfoGroup.controls["zipCode"].setValue(address?.postal_code?.trim());
      contactInfoGroup.controls["state"].setValue((address?.state || address?.province)?.trim());
      contactInfoGroup.controls["countryCode"].setValue(normalizePodCountry(address?.country_code) || 'US');
      contactInfoGroup.controls["shippingAddress2"].setValue(address?.street_2 || "");
      contactInfoGroup.controls["city"].setValue(address?.city?.trim());
      contactInfoGroup.controls["phoneNumber"].setValue(this.userProfileData?.phone_number?.trim());


    }


  }

  onShippingProfileChange(data: any) {
    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    const notes = contactInfoGroup.get('notes').value;
    this.resetContactInfoFormGroup();
    contactInfoGroup.get('notes').setValue(notes);

    if (data.value) {
      this.selectShippingAddress = data.value;
      const address = this.userShippingAddress.find(item => item.name === data.value);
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
        contactInfoGroup.controls["state"].setValue(address.address.state || address.address.province);
        contactInfoGroup.controls["countryCode"].setValue(normalizePodCountry(address.address.country_code) || 'US');
        contactInfoGroup.controls["shippingAddress2"].setValue(address.address.street_2 || "");
        contactInfoGroup.controls["city"].setValue(address.address?.city?.trim());
        contactInfoGroup.controls["phoneNumber"].setValue(address.phone);

        contactInfoGroup.controls["name"].setValue(address.name, { emitEvent: false });
        contactInfoGroup.controls["name"].disable();
        const [first, ...rest] = address.name.trim().split(/\s+/);
        contactInfoGroup.patchValue({ firstName: first, lastName: rest.join(' ') });
      }
      else {
        contactInfoGroup.controls["email"].setValue(this.userProfileData?.email);
        if (!this.userProfileData?.shipping_addresses?.length) {

          this.setDefaultShippingAddressData();

        }

        contactInfoGroup.controls["name"].enable();
        //contactInfoGroup.controls["email"].disable();

        contactInfoGroup.controls["email"].enable();
        contactInfoGroup.controls["email"].updateValueAndValidity();
        contactInfoGroup.controls["name"].clearValidators();
        contactInfoGroup.controls["name"].addValidators([ValidatorService.shippingProfileNameValidator(this.userProfileData?.shipping_addresses || [])]);
        contactInfoGroup.controls["name"].updateValueAndValidity();

      }


    }

  }

  onLogout() {
    this.userProfileData = null;
    this.userShippingAddress = [];
    this.selectShippingAddress = null;
    this.resetContactInfoFormGroup();
    this.authService.onLogout();
    this.countinueAsGuest = false;
    this.allowedToCheckout = false;
    //if (this.promoCodeForm.get('promo_code').value) {
    //  this.removePromoCode();
    //}
  }

  get optionalContact(): boolean {
    return !!this.userProfileData && !this.countinueAsGuest;
  }

  resetContactInfoFormGroup() {
    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    const profile = this.optionalContact ? this.userProfileData : null;
    const validators = profile ? [] : [Validators.required, ValidatorService.noWhitespaceValidator];
    for (const field of ['firstName', 'lastName', 'name']) {
      contactInfoGroup.controls[field].setValidators(validators);
    }
    contactInfoGroup.controls.email.setValidators([...validators, ValidatorService.emailValidator]);
    contactInfoGroup.reset({
      email: profile?.email || '',
      countryCode: 'US',
      firstName: profile?.first_name || '',
      lastName: profile?.last_name || ''
    });
    contactInfoGroup.get('firstName')?.enable();
    contactInfoGroup.get('lastName')?.enable();
    contactInfoGroup.controls["name"].enable();
    contactInfoGroup.controls["email"].enable();
    contactInfoGroup.controls["name"].markAsUntouched();
    contactInfoGroup.controls["name"].updateValueAndValidity();

  }
  goBack() {
    history.back();
  }
  onSearchClick() {
    // this.router.navigate(['/searchorder']);
    if (this.emailId && this.actionId) {
      this.router.navigate(['shop/store/searchorder', '?emailid=', this.emailId, '&actionid=', this.actionId, '&qrcode_id=', this.qrcode_id]);
    } else {
      this.router.navigate(['shop/store/searchorder']);
    }
  }

  addOne(index: number) {
    const control = this.getProductControls().at(index).get('quantity');
    const currentQuantity = control.value || 0;
    const limit = this.getProductControls().at(index).value.stockLimit;
    if (limit != null && currentQuantity >= limit) return;
    control.setValue(Number(currentQuantity) + 1);
    control.markAsTouched();
    //control.updateValueAndValidity();


    if (this.promoCodeForm.get('promo_code').value) {
      this.removePromoCode();
    }
  }

  // Method to remove one item
  removeOne(index: number) {
    const control = this.getProductControls().at(index).get('quantity');
    const currentQuantity = control.value || 0;
    if (currentQuantity > 1) {
      control.setValue(currentQuantity - 1);
    }
    control.markAsTouched();
    //control.updateValueAndValidity();
    if (this.promoCodeForm.get('promo_code').value) {
      this.removePromoCode();
    }
  }

  openPromoCodeModal(content: any) {
    this.modalRef = this.modalService.open(content, { centered: true });
    this.promoCodeForm.controls["promo_code"].setValue(null);
    this.discountAmount = 0;
    this.promoCodeIdFromRes = null;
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
    this.promoCodeIdFromRes = null;
    this.promoCodeForm.controls["promo_code"].setValue(null);
    this.discountAmount = 0;
    this.discountCategoryItems = [];
  }

  applyPromoCode() {
    if (this.promoCodeForm.valid) {
      this.promoCodeForm.controls["promo_code"].setValue(this.promoCodeForm.value.promo_code?.trim());

      let categoryItems: any = this.getProductControls().controls
        .filter(product => product.value.isSelected).map(productControl => {
        const item = productControl.value;
        const quantity = productControl.get('quantity')?.value || 0;

        return {
          category_id: item.storefront_id,
          price: item.price,
          quantity: quantity, // Use the updated quantity
          sub_category_id: item.storefront_item_id
        };
      });

      let request: any = {
        organization_id: this.organizationid,
        category: "store",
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

  // checks if a discount item exists
  isDiscountApplicable(data: any): boolean {
    return !!this._getApplicableStoreDiscountItem(data);
  }

  // retrieves discount price
  getDiscountPrice(data: any): number | null {
    const discountItem = this._getApplicableStoreDiscountItem(data);
    return discountItem ? discountItem.discount_price : null;
  }

  // retrieves discount amount
  getDiscountAmount(data: any): number | null {
    const discountItem = this._getApplicableStoreDiscountItem(data);
    return discountItem ? discountItem.discount_amount : null;
  }

  private _getApplicableStoreDiscountItem(data: any): any | null {
    const storefrontId: any = data?.storefront_id?.trim();
    const storeItemId: any = data?.storefront_item_id?.trim();

    // Check for ATTRIBUTE ID match (Most specific)
    if (data?.storefront_item_attribute_fields?.length > 0) {
      for (const attribute of data.storefront_item_attribute_fields) {
        const attributeId = attribute.storefront_item_attribute_id?.trim();
        if (attributeId) {
          const discountItem = this.discountCategoryItems.find((item: any) => item.category_id === attributeId);
          if (discountItem) {
            return discountItem; // Return immediately on most specific match
          }
        }
      }
    }

    // Check for Store Item ID match
    if (storeItemId) {
      const discountItem = this.discountCategoryItems.find((item: any) => item.category_id === storeItemId);
      if (discountItem) {
        return discountItem;
      }
    }

    // Check for Store ID match (Least specific)
    if (storefrontId) {
      const discountItem = this.discountCategoryItems.find((item: any) => item.category_id === storefrontId);
      if (discountItem) {
        return discountItem;
      }
    }

    return null;
  }

  // getDiscountTotal(categoryId: string, quantity: number): number | null {
  //   const discountItem = this.discountCategoryItems.find(item => item.category_id === categoryId);
  //   return discountItem ? discountItem.discount_price * quantity : null;
  // }
  showList: boolean = false;  // Controls the visibility of the ul

  toggleList(visible: boolean): void {
    this.showList = visible;
  }

  requiresShipping(): boolean {
    const products = this.form.get('products') as FormArray;

    return products.controls.some((control: any) =>
      control.value.isSelected &&
      (control.value.require_shipping_address === true || control.value.isPrintOnDemand)
    );
  }

  validationOnShippingRequirements() {
    const contactForm = this.form.get('contactInfo') as FormGroup;
    const pod = this.hasPodItems();
    const country = normalizePodCountry(contactForm.get('countryCode')?.value);
    const regions = this.regions?.[country];
    const state = contactForm.get('state');
    if (regions && state.value) {
      const input = state.value.trim().toUpperCase();
      const match = regions.find(region => region.slice(0,2) === input || region.slice(3).toUpperCase() === input);
      if (match && match.slice(0,2) !== state.value) state.setValue(match.slice(0,2), {emitEvent:false});
    }
    const required = [Validators.required, ValidatorService.noWhitespaceValidator];
    this.isShippingRequired = this.requiresShipping();
    // Saved names identify delivery recipients. Pickup uses the account contact.
    if (this.userProfileData && this.selectShippingAddress && this.selectShippingAddress !== 'Create Shipping Profile'
        && contactForm.get('firstName')?.pristine && contactForm.get('lastName')?.pristine && contactForm.get('name').disabled) {
      const [first, ...rest] = this.selectShippingAddress.trim().split(/\s+/);
      const firstName = this.isShippingRequired ? first : this.userProfileData.first_name || first;
      const lastName = this.isShippingRequired ? rest.join(' ') : this.userProfileData.last_name || '';
      const name = this.isShippingRequired ? this.selectShippingAddress : [firstName, lastName].join(' ').trim();
      if (contactForm.get('name').value !== name) contactForm.patchValue({firstName,lastName,name}, {emitEvent:false});
    }
    contactForm.controls['countryCode'].setValidators(this.isShippingRequired ? [Validators.required, Validators.pattern(/^\s*[a-zA-Z]{2}\s*$/)] : []);
    contactForm.controls['phoneNumber'].setValidators([optionalCheckoutPhone]);
    contactForm.controls['shippingAddress'].setValidators(this.isShippingRequired ? required : []);
    contactForm.controls['city'].setValidators(this.isShippingRequired ? required : []);
    contactForm.controls['state'].setValidators(this.isShippingRequired && (country === 'US' || country === 'CA')
      ? [...required, control => regions && !regions.some(region => region.slice(0,2) === control.value) ? { region: true } : null] : []);
    contactForm.controls['zipCode'].setValidators(this.isShippingRequired ? [
      ...required, ...(country === 'US' ? [Validators.pattern(/(^\d{5}$)|(^\d{5}-\d{4}$)/)] :
        country === 'CA' ? [Validators.pattern(/^[a-z]\d[a-z] ?\d[a-z]\d$/i)] : [])
    ] : []);
    Object.values(contactForm.controls).forEach(ctrl => ctrl.updateValueAndValidity({ emitEvent: false }));
    contactForm.updateValueAndValidity({ emitEvent: false });
  }
}
