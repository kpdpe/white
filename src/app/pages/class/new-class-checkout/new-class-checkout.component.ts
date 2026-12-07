import { firstValueFrom, timeout, finalize } from 'rxjs';
import { classNeedsRegistrationInfo, classFieldsReady, classAnswersComplete } from '../../../shared/additional-info/class-registration';
import { saveChannelCart } from '../../../shared/order-payment/channel-cart';
import { Component, OnDestroy, OnInit } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { NgxSpinnerService } from 'ngx-spinner';
import { HandleErrors, ToastMessage } from '../../../_helpers/commonfunction';
import { ValidatorService } from '../../../_helpers/validator.service';
import { AccountService } from '../../../services/account.service';
import { AuthenticationService } from '../../../services/authentication.service';
import { CampaignService } from '../../../services/campaign.service';
import { ClassService } from '../../../services/class.service';
import { CommonService } from '../../../services/common.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-new-class-checkout',
  templateUrl: './new-class-checkout.component.html',
  styleUrls: ['../../../shared/order-payment/channel-cart.css', './new-class-checkout.component.css'],
})
export class NewClassCheckoutComponent implements OnInit, OnDestroy {
  fetchedParams: any;
  qrcode_id: any;
  organizationid: any;
  emailId: any;
  actionId: any;
  cartData: any;
  cartClassTypes: any = [];
  logoutEventSubscription: any;
  signInResultEventSubscription: any;
  campaignDataEventSubscription: any;
  countinueAsGuest = false;
  promoCodeForm: FormGroup;
  form: FormGroup;
  quantityTouched: boolean = false;
  allowedToCheckout = false;
  isLoginClicked = false;
  isForgetPassword = false;
  isResetPassword = false;
  isIndividualSignUp = false;
  isVerification = false;
  accountInfo: any;
  userProfileData: any;
  discountAmount: number;
  discountCategoryItems: any[] = [];
  private modalRef: NgbModalRef;
  promoCodeType: any;
  price_amount: number;
  cartItems: any[] = [];
  currentQuantity: number;
  cartItemsList: any[] = [];
  isPromoCodeFromAdditionalInfo: boolean = false;
  isPromocodeModalOpened: boolean = false;
  isSelectedValue: boolean;
  promoCodeIdFromRes: any;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private spinnerService: NgxSpinnerService,
    private campaignService: CampaignService,
    private _fb: FormBuilder,
    private modalService: NgbModal,
    public common: CommonService,
    public authService: AuthenticationService,
    private accountService: AccountService,
    private classService: ClassService,
    private handleErrors: HandleErrors,
    private toastMessage: ToastMessage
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
    });

    if (!this.organizationid) {
      history.back();
    }

    this.cartData = this.common.getCart(
      this.organizationid,
      this.common.classCartType
    );

    this.logoutEventSubscription = this.authService
      .getLogoutEventTrigger()
      .subscribe((data: any) => {
        this.onLogout();
      });

    this.signInResultEventSubscription = this.authService
      .getSignInResultEventTrigger()
      .subscribe((data: any) => {
        if (data?.isLoggedIn) {
          this.countinueAsGuest = false;
          this.getUserProfile();
        }
      });
  }

  ngOnInit(): void {
    this.form = new FormGroup({
      classTypes: this._fb.array([], {
        validators: ValidatorService.atLeastOneCheckboxCheckedValidator(1, 'isSelected')
      }),
      total: new FormControl(null),
      contactInfo: new FormGroup({
        email: new FormControl(null, [
          Validators.required,
          ValidatorService.noWhitespaceValidator,
          ValidatorService.emailValidator,
        ]),
        // notes: new FormControl(null),
      }),
    });

    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common
        .updateActionTracking(
          this.organizationid,
          this.fetchedParams.emailid,
          this.fetchedParams.actionid,
          'Event-Checkout'
        )
        .subscribe(
          (res) => { },
          (error) => { }
        );
    }

    if (this.cartData && this.cartData.classTypes?.length > 0) {
      if (this.cartData?.classTypes) {
        this.cartItems = this.cartData.classTypes;
      }
      this.getClassTypesFromCart();
    }

    this.getUserProfile();
    this.authService.getLogoutEventTrigger().subscribe((data: any) => {
      // this.onLogout();
    });

    this.promoCodeForm = new FormGroup({
      promo_code: new FormControl(null, [
        Validators.required,
        ValidatorService.noWhitespaceValidator,
      ]),
    });

    if (this.allowedToCheckout || this.authService.isUserLoggedIn()) {
      this.applyPromoCodeFromAdditionalInfo();
    }
  }

  ngOnDestroy(): void {
    this.checkoutDestroyed = true;
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
    this.signInResultEventSubscription?.unsubscribe();
    this.logoutEventSubscription?.unsubscribe();
  }

  getClassTypeControls(): any {
    if (this.form.get('classTypes')) {
      let formarray = this.form.get('classTypes') as FormArray;
      return formarray;
    }
    return [];
  }

  getClassTypesFromCart() {
    this.cartClassTypes = this.cartData.classTypes;

    for (let j = 0; j < this.cartClassTypes.length; j++) {
      for (let i = 0; i < this.cartClassTypes[j].selectedDates.length; i++) {
        let obj = {
          class_id: this.cartClassTypes[j].class_id, // ✅ ADDED
          class_date: this.cartClassTypes[j].selectedDates[i],
          quantity: 1,
          image_url: this.cartClassTypes[j].image_url,
          location: this.cartClassTypes[j].location,
          instructor: this.cartClassTypes[j].instructor,
          location_name: this.cartClassTypes[j].location_name,
          name: this.cartClassTypes[j].name,
          price: this.cartClassTypes[j].price,
          max_capacity: this.cartClassTypes[j].max_capacity, // ✅ ADDED
          isSelected: true,
          start_time_only: new Date(this.cartClassTypes[j].class_start_time).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
          }),
        };
        this.cartItemsList.push(obj);
      }
    }
    this.setFormData(this.cartClassTypes);
  }

  goBack() {
    history.back();
  }

  onLogin() {
    this.isLoginClicked = true;
    this.authService.emitSignInAndSignUpEventTrigger({ isLoginClicked: true });
    this.applyPromoCodeFromAdditionalInfo();
  }

  isExpiredSession(item: any): boolean {
    const value = String(item?.class_date || '');
    // Session dates are calendar dates: avoid shifting midnight UTC into yesterday.
    let match: string[] | null = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match) {
      const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(value);
      if (us) match = [us[0], us[3], us[1], us[2]];
    }
    if (!match) return true;
    const year = Number(match[1]), month = Number(match[2])-1, day = Number(match[3]);
    const date = new Date(year, month, day), now = new Date();
    return date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day ||
      date.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  }
  get hasExpiredSessions(): boolean {
    return this.cartItemsList.some(item => item.isSelected !== false && this.isExpiredSession(item));
  }

  onGuestCheckout() {
    if (this.hasExpiredSessions) return;
    this.countinueAsGuest = true;
    this.allowedToCheckout = true;
    this.resetContactInfoFormGroup();
    this.applyPromoCodeFromAdditionalInfo();
    this.prefillGuestEmailFromAdditionalInfoOnInit();
  }

  resetContactInfoFormGroup() {
    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    contactInfoGroup.reset();
    contactInfoGroup.controls['email'].enable();
    contactInfoGroup.controls['email'].setValue(this.userProfileData?.email);
  }

  getUserProfile() {
    if (this.authService.isUserLoggedIn()) {
      this.accountInfo = this.authService.getAccount();
      this.spinnerService.show();
      this.accountService.getUserProfile(this.accountInfo).subscribe(
        (res: any) => {
          this.spinnerService.hide();
          if (res) {
            this.allowedToCheckout = true;
            this.userProfileData = res;
            const contactInfoGroup = this.form.controls[
              'contactInfo'
            ] as FormGroup;
            contactInfoGroup.reset();
            contactInfoGroup.controls['email'].setValue(
              this.userProfileData?.email
            );
            contactInfoGroup.controls['email'].disable();
          }
        },
        (error) => {
          this.handleErrors.HandleError(error);
          this.spinnerService.hide();
          if (error.status == 401) {
            this.onLogout();
          }
        }
      );
    }
  }

  onLogout() {
    this.authService.onLogout();
    this.countinueAsGuest = false;
    this.allowedToCheckout = false;
    this.userProfileData = null;
  }

  onCreateAccount() {
    this.isIndividualSignUp = true;
    this.authService.emitSignInAndSignUpEventTrigger({
      isIndividualSignUpClicked: true,
    });
  }

  showList: boolean = false;

  toggleList(visible: boolean): void {
    this.showList = visible;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';

    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = {
      month: 'long',
      day: '2-digit',
      year: 'numeric',
    };

    return date.toLocaleDateString('en-US', options);
  }

  formatTime(dateString: string): string {
    if (!dateString) return '';

    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    };

    return date.toLocaleTimeString('en-US', options).replace(' ', '');
  }

  getContactForm(): any {
    if (this.form.controls['contactInfo']) {
      return this.form.controls['contactInfo'] as FormGroup;
    }
    return null;
  }

  onGuestCheckoutCancel() {
    this.countinueAsGuest = false;
    this.allowedToCheckout = false;
  }

  removePromoCode() {
    this.promoCodeForm.controls['promo_code'].setValue(null);
    this.discountAmount = 0;
    this.discountCategoryItems = [];
  }

  getTotalWithPromocodes() {
    let total = this.getTotal();
    let amountAfterPromocode = total - this.discountAmount;
    return amountAfterPromocode > 0 ? amountAfterPromocode : 0;
  }

  deleteClassType(formIndex: number) {
    const deletedItem = this.cartItemsList[formIndex];

    // Remove from cartItemsList
    this.cartItemsList.splice(formIndex, 1);

    // Find and update the corresponding cartData entry
    const classTypeIndex = this.cartData.classTypes.findIndex(
      (ct: any) => ct.class_id === deletedItem.class_id
    );

    if (classTypeIndex !== -1) {
      const dateIndex = this.cartData.classTypes[classTypeIndex].selectedDates.indexOf(
        deletedItem.class_date
      );

      if (dateIndex !== -1) {
        this.cartData.classTypes[classTypeIndex].selectedDates.splice(dateIndex, 1);
      }

      // If no more dates for this class, remove the class entirely
      if (this.cartData.classTypes[classTypeIndex].selectedDates.length === 0) {
        this.cartData.classTypes.splice(classTypeIndex, 1);
        this.cartClassTypes = this.cartData.classTypes;
      }
    }

    this.common.addToCart(this.cartData, this.common.classCartType);

    if (this.promoCodeForm.controls['promo_code'].value) {
      this.applyPromoCode();
    }
  }

  getTotal() {
    let total = 0.0;
    let isFreeCheckout = true;

    if (this.cartItemsList && this.cartItemsList.length > 0) {
      for (let i = 0; i < this.cartItemsList.length; i++) {
        if (this.cartItemsList[i].isSelected) {
          if (this.cartItemsList[i].price > 0) {
            isFreeCheckout = false;
          }
          total += this.cartItemsList[i].price * this.cartItemsList[i].quantity;
        }
      }
    }

    return isFreeCheckout ? 0 : total;
  }

  openPromoCodeModal(content: any) {
    this.modalRef = this.modalService.open(content, { centered: true });
    this.promoCodeForm.controls['promo_code'].setValue(null);
    this.discountAmount = 0;
    this.discountCategoryItems = [];
    this.isPromocodeModalOpened = true;
  }

  setFormData(classTypes: any) {
    if (this.cartClassTypes?.length > 0) {
      let mainClassTypeFormGroupArray = <FormArray>(
        this.form.controls['classTypes']
      );

      for (var i = 0; i < this.cartClassTypes.length; i++) {
        let classType = this.cartClassTypes[i];

        let classTypeItems = classTypes.filter((x: any) => {
          return x.class_id == classType.class_id;
        });
        let newFormgroup = new FormGroup({
          class_id: new FormControl(classType.class_id),
          name: new FormControl(classType.name),
          image_url: new FormControl(classType.image_url),
          location_name: new FormControl(classType.location_name),
          location: new FormControl(classType.location),
          schedule: new FormControl(classType.schedule),
          start_date_only: new FormControl(classType.start_date_only),
          start_time_only: new FormControl(classType.start_time_only),
          end_date_only: new FormControl(classType.end_date_only),
          end_time_only: new FormControl(classType.end_time_only),
          price: new FormControl(classType.price),
          isSelected: new FormControl(true),
          max_capacity: new FormControl(classType.max_capacity),
          instructor: new FormControl(classType.instructor),
          quantity: new FormControl(1, [
            Validators.required,
            Validators.min(1),
            Validators.max(classType.max_capacity || 1),
          ]),
        });

        mainClassTypeFormGroupArray.controls.push(newFormgroup);
      }
      mainClassTypeFormGroupArray.updateValueAndValidity();
    }
  }

  checkingRegistration = false;
  private checkoutDestroyed = false;

  async onCheckout() {
    if (this.checkingRegistration) return;
    if (this.hasExpiredSessions) { this.toastMessage.Error('Remove past sessions and choose a new date before checking out.', 5000); return; }
    if (!this.form.valid || this.checkIfChidlFormInvalid()) { this.showErroFormErroMessage(); return; }
    this.checkingRegistration = true;
    const organizationId = this.organizationid;
    try {
      const classIds = [...new Set<string>(this.cartItemsList.filter(item => item.isSelected).map(item => item.class_id))];
      if (!classIds.length) { this.checkingRegistration = false; return; }
      for (const classId of classIds) {
        // Read current requirements: a restored cart may predate a transportation change.
        const classInfo = await firstValueFrom(this.classService.getOrganizationClass(organizationId, classId).pipe(timeout(15000)));
        if (!classInfo || classInfo.class_id !== classId) throw new Error('Class requirements could not be verified.');
        if (!classNeedsRegistrationInfo(classInfo)) continue;
        const fields = await firstValueFrom(this.classService.classFields(organizationId, classId).pipe(timeout(15000)));
        if (!classFieldsReady(classInfo, fields)) throw new Error('Required registration questions are unavailable.');
        const answers = this.common.getAdditionalInfo(organizationId, 'class', classId, null);
        if (!classAnswersComplete(classInfo, fields, answers)) {
          this.checkingRegistration = false;
          this.toastMessage.Error('Please complete the required registration and transportation information before payment.', 5000);
          this.router.navigate(['/class/classdetail', classId], { queryParams: this.fetchedParams });
          return;
        }
      }
      if (this.checkoutDestroyed || organizationId !== this.organizationid) {
        this.checkingRegistration = false;
        return;
      }
      this.submitCheckout();
    } catch {
      this.checkingRegistration = false;
      this.toastMessage.Error('Unable to verify required registration questions. Please retry or contact the organizer.', 5000);
    }
  }

  private submitCheckout() {
    if (this.hasExpiredSessions) { this.checkingRegistration = false; this.toastMessage.Error('Remove past sessions and choose a new date before checking out.', 5000); return; }
    if (this.form.valid && !this.checkIfChidlFormInvalid()) {
      let request: any = {
        account_id: this.organizationid,
      };

      if (this.authService.isUserLoggedIn()) {
        request.payer_account_id = this.accountInfo.id;
      }

      const contactInfoFormGroup = this.form.get('contactInfo') as FormGroup;
      request.email = contactInfoFormGroup?.getRawValue()?.email || '';
      // request.notes = contactInfoFormGroup?.getRawValue()?.notes || '';

      let signup_items: any[] = [];

      // Loop through cartItemsList
      for (let i = 0; i < this.cartItemsList.length; i++) {
        const cartItem = this.cartItemsList[i];

        if (!cartItem.isSelected) continue;

        const classId = cartItem.class_id;
        const quantity = Number(cartItem.quantity) || 1;
        const classDate = cartItem.class_date;

        const originalClassType = this.cartClassTypes.find(
          (x: any) => x.class_id === classId
        );

        const schedule = originalClassType?.schedule;
        const additionalInfo = this.common.getAdditionalInfo(
          this.organizationid,
          'class',
          classId,
          null
        );

        // const cleanAdditionalInfoPayload: any = additionalInfo.map(
        //   (info: any) => ({
        //     label: info.label,
        //     type: info.type,
        //     required: info.required,
        //     item_data: info.item_data
        //   })
        // );

        signup_items.push({
          class_date: classDate,
          quantity: quantity,
          account_id: this.organizationid,
          class_id: classId,
          recurring: schedule?.frequency !== 'onetime',
          repeat_count: schedule?.count || 0,
          // notes: request.notes || '',
          additional_info: additionalInfo,
        });
      }

      request.signup_items = signup_items;

      let appliedPromoCodes = [
        {
          category: 'class',
          promo_code: this.promoCodeForm.value.promo_code?.trim(),
          promo_code_id: this.promoCodeIdFromRes,
          discount_category_items: this.discountCategoryItems.map(
            (d: any) => ({
              category_id: d.category_id,
              price: d.price,
              discount_price: d.discount_price,
              quantity: d.quantity || 1,
              discount_amount: d.discount_amount,
            }
          )),
          discount_amount: this.discountAmount,
        },
      ];
      request.applied_promo_codes = appliedPromoCodes;

      let total = this.promoCodeForm.value.promo_code?.trim()
        ? this.getTotalWithPromocodes()
        : this.getTotal();

      this.spinnerService.show();

      this.classService.checkout(this.organizationid, request).pipe(finalize(() => { this.checkingRegistration = false; })).subscribe(
        (res: any) => {
          if (res && res?.signup_order_id) {
          saveChannelCart('class', res.signup_order_id, this.cartData);
            let paymentIntakeURL = environment.paymentIntakeUrl;
            paymentIntakeURL += 'class?type=class&signuporderid=' + res?.signup_order_id;

            if (this.authService.isUserLoggedIn()) {
              paymentIntakeURL += '&payeraccountid=' + this.accountInfo.id;
            }

            let queryParams = new URLSearchParams(this.fetchedParams).toString();
            paymentIntakeURL += '&' + queryParams;

            try {
              for (let i = this.cartItemsList.length - 1; i >= 0; i--) {
                if (this.cartItemsList[i].isSelected) {
                  this.cartItemsList.splice(i, 1);
                }
              }

              if (this.cartItemsList.length === 0) {
                this.cartData.classTypes = [];
              } else {
                const groupedByClass = this.cartItemsList.reduce((acc: any, item: any) => {
                  if (!acc[item.class_id]) {
                    acc[item.class_id] = {
                      ...this.cartClassTypes.find((ct: any) => ct.class_id === item.class_id),
                      selectedDates: []
                    };
                  }
                  acc[item.class_id].selectedDates.push(item.class_date);
                  return acc;
                }, {});

                this.cartData.classTypes = Object.values(groupedByClass);
              }

              this.common.addToCart(this.cartData, this.common.classCartType);
            } catch (e) {
              console.error('Cart cleanup failed:', e);
            }

            this.spinnerService.hide();
            this.common.clearAllAdditionalInfo();

            this.router.navigate(['/checkout/payment/class', res.signup_order_id], {queryParams: this.fetchedParams});
          } else {
            this.toastMessage.Error('Error Occurred, Please try again');
            this.spinnerService.hide();
          }
        },
        (error: any) => {
          this.handleErrors.HandleError(error);
          this.spinnerService.hide();
          if (error.status == 401) this.onLogout();
        }
      );
    } else {
      this.checkingRegistration = false;
      this.showErroFormErroMessage();
    }
  }

  private prefillGuestEmailFromAdditionalInfoOnInit(): void {
    // Logged-in users should NOT use this
    if (this.authService.isUserLoggedIn()) return;

    const allAdditionalInfo =
      this.common.getAllAdditionalInfo(this.organizationid);

    if (!allAdditionalInfo) return;

    const classAdditionalInfo =
      allAdditionalInfo[this.common.classAdditionalInfoKey];

    if (!classAdditionalInfo) return;

    // Loop class IDs
    for (const classId of Object.keys(classAdditionalInfo)) {
      const fields = classAdditionalInfo[classId];

      if (!Array.isArray(fields)) continue;

      const emailField = fields.find(
        (f: any) =>
          f.type === 'Email' &&
          f.item_data &&
          f.item_data.trim() !== ''
      );

      if (emailField) {
        this.form
          .get('contactInfo.email')
          ?.setValue(emailField.item_data);

        // Guest can edit email
        this.form.get('contactInfo.email')?.enable();
        return; // only first valid email
      }
    }
  }

  private combineDateTime(date: Date, time: string): string {
    const d = new Date(date);
    const [hours, minutes] = time.split(':').map((t) => parseInt(t, 10));
    d.setHours(hours, minutes, 0, 0);
    return d.toISOString();
  }

  checkIfChidlFormInvalid() {
    let isInvalid = false;
    const control = <FormArray>this.form.controls['classTypes'];
    for (let i = 0; i < control.length; i++) {
      const formGroup = <FormGroup>control.controls[i];

      if (formGroup.invalid || this.isSelectedValue == false) {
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
    const firstElementWithError = document.querySelector('.numberonhanderror');
    if (firstElementWithError) {
      this.common.scrollTo(firstElementWithError);
    }

    const contactInfoGroup = this.form.controls['contactInfo'] as FormGroup;
    if (contactInfoGroup?.invalid) {
      this.common.markAsTouchedFormControl(contactInfoGroup);
    }
  }

  closePromoCodeModal(): void {
    if (this.modalRef) {
      this.modalRef.close();
    }
    this.promoCodeForm.controls['promo_code'].setValue(null);
    this.isPromocodeModalOpened = false;
  }

  // applyPromoCode() {
  //   if (this.promoCodeForm.valid) {
  //     this.promoCodeForm.controls['promo_code'].setValue(
  //       this.promoCodeForm.value.promo_code?.trim()
  //     );

  //     let categoryItems: any = [];

  //     for (let i = 0; i < this.cartItemsList.length; i++) {
  //       const item = this.cartItemsList[i];
  //       if (item.isSelected) {
  //         const quantity = parseInt(item.quantity) || 1;
  //         categoryItems.push({
  //           category_id: item.class_id,
  //           price: item.price,
  //           quantity: quantity,
  //         });
  //       }
  //     }

  //     let request: any = {
  //       organization_id: this.organizationid,
  //       category: 'class',
  //       category_items: categoryItems,
  //       promo_code: this.promoCodeForm.value.promo_code?.trim(),
  //       price_amount: this.getTotal(),
  //     };

  //     if (this.isPromocodeModalOpened) {
  //       this.spinnerService.show();
  //       this.isPromocodeModalOpened = false;
  //     }
  //     this.common.applyPromoCodes(this.organizationid, request).subscribe(
  //       (res: any) => {
  //         if (res) {
  //           if (this.modalRef) {
  //             this.modalRef.close();
  //           }

  //           const totalPriceAmount = res.discount_category_items.reduce(
  //             (total: number, item: any) => {
  //               return total + item.price * (item.quantity || 1);
  //             },
  //             0
  //           );

  //           this.discountCategoryItems = res.discount_category_items;
  //           this.price_amount = totalPriceAmount;
  //           this.discountAmount = res.discount_amount;
  //           this.promoCodeType = res.promo_code_type;
  //           this.promoCodeIdFromRes = res.promo_code_id;
  //         }
  //         this.spinnerService.hide();
  //       },
  //       (error: any) => {
  //         this.spinnerService.hide();
  //         if (error.status === 400 || this.isPromoCodeFromAdditionalInfo) {
  //           const invalidPromoCode = this.promoCodeForm.value.promo_code?.trim();
  //           this.promoCodeForm.controls['promo_code'].setErrors({
  //             invalidPromoCode: `Invalid Promo Code: ${invalidPromoCode}`,
  //           });
  //         }
  //       }
  //     );
  //   } else {
  //     this.common.markAsTouchedFormControl(this.promoCodeForm);
  //   }
  // }

  applyPromoCode() {
    if (this.promoCodeForm.valid) {
      this.promoCodeForm.controls['promo_code'].setValue(
        this.promoCodeForm.value.promo_code?.trim()
      );

      let categoryItems: any = [];
      for (let i = 0; i < this.cartItemsList.length; i++) {
        const item = this.cartItemsList[i];
        if (item.isSelected) {
          const quantity = parseInt(item.quantity) || 1;
          categoryItems.push({
            category_id: item.class_id,
            price: item.price,
            quantity: quantity,
          });
        }
      }

      let request: any = {
        organization_id: this.organizationid,
        category: 'class',
        category_items: categoryItems,
        promo_code: this.promoCodeForm.value.promo_code?.trim(),
        price_amount: this.getTotal(),
      };

      if (this.isPromocodeModalOpened) {
        this.spinnerService.show();
        this.isPromocodeModalOpened = false;
      }

      this.common.applyPromoCodes(this.organizationid, request).subscribe((res: any) => {
          if (res?.errorMessage) {
            let errorMessage = 'Invalid Promo Code';
            try {
              const parsedError = JSON.parse(res.errorMessage);
              if (parsedError?.Message) {
                errorMessage = parsedError.Message;
              }
            } catch (e) {
              console.log('Error parsing promo error');
            }
            this.promoCodeForm.controls['promo_code'].setErrors({
              invalidPromoCode: errorMessage,
            });
            this.promoCodeForm.controls['promo_code'].markAsTouched();
            this.discountAmount = 0;
            this.discountCategoryItems = [];
            this.toastMessage.Error(errorMessage);
            this.spinnerService.hide();
            return;
          }
          if (res) {
            if (this.modalRef) {
              this.modalRef.close();
            }
            const totalPriceAmount = res.discount_category_items.reduce(
              (total: number, item: any) => {
                return total + item.price * (item.quantity || 1);
              },
              0
            );
            this.discountCategoryItems = res.discount_category_items;
            this.price_amount = totalPriceAmount;
            this.discountAmount = res.discount_amount;
            this.promoCodeType = res.promo_code_type;
            this.promoCodeIdFromRes = res.promo_code_id;
          }
          this.spinnerService.hide();
        },
        (error: any) => {
          this.spinnerService.hide();
          if (error.status === 400 || this.isPromoCodeFromAdditionalInfo) {
            let errorMessage = 'Invalid Promo Code';
            if (error?.error?.errorMessage) {
              try {
                const parsedError = JSON.parse(error.error.errorMessage);
                if (parsedError?.Message) {
                  errorMessage = parsedError.Message;
                }
              } catch (e) {
                console.log('Error parsing promo error');
              }
            }
            this.promoCodeForm.controls['promo_code'].setErrors({
              invalidPromoCode: errorMessage,
            });
            this.promoCodeForm.controls['promo_code'].markAsTouched();
            this.toastMessage.Error(errorMessage);
          }
        }
      );
    } else {
      this.common.markAsTouchedFormControl(this.promoCodeForm);
    }
  }

  isDiscountApplicable(categoryId: string): boolean {
    return !!this.discountCategoryItems.find(
      (item) => item.category_id === categoryId
    );
  }

  getDiscountAmount(category_id: string): number | null {
    const discountItem = this.discountCategoryItems.find(
      (item) => item.category_id === category_id
    );
    return discountItem ? discountItem.discount_amount : null;
  }

  getPercentage() {
    const discount_percentage = (this.discountAmount / this.price_amount) * 100;
    return Math.round(discount_percentage);
  }

  addOne(index: number) {
    const item = this.cartItemsList[index];

    if (item.max_capacity && item.quantity >= item.max_capacity) {
      return;
    }

    this.cartItemsList[index].quantity++;
    this.cartItemsList[index].isSelected = true;

    if (this.promoCodeForm.get('promo_code')?.value) {
      this.applyPromoCode();
    }
  }

  removeOne(index: number) {
    const item = this.cartItemsList[index];

    if (item.quantity <= 0) {
      return;
    }

    this.cartItemsList[index].quantity--;
    this.cartItemsList[index].isSelected = this.cartItemsList[index].quantity > 0;

    if (this.promoCodeForm.get('promo_code')?.value) {
      this.applyPromoCode();
    }
  }

  updateCartQuantity(index: number, newQuantity: number) {
    if (
      this.cartData &&
      this.cartData.classTypes &&
      this.cartData.classTypes[index]
    ) {
      this.cartData.classTypes[index].quantity = newQuantity;
      this.common.addToCart(this.cartData, this.common.classCartType);
    }
  }

  onQuantityChange(index: number, event: any) {
    const newQuantity = parseInt(event.target.value) || 0;
    const item = this.cartItemsList[index];
    const maxCapacity = item.max_capacity || 999;

    if (newQuantity >= 0 && newQuantity <= maxCapacity) {
      this.cartItemsList[index].quantity = newQuantity;
      this.cartItemsList[index].isSelected = newQuantity > 0;

      if (this.promoCodeForm.get('promo_code')?.value) {
        this.applyPromoCode();
      }
    } else if (newQuantity > maxCapacity) {
      this.cartItemsList[index].quantity = maxCapacity;
      event.target.value = maxCapacity;
    }
  }

  onSelectedChange(classTypeForm: FormGroup, event: any) {
    let mainClassTypeFormGroupArray = <FormArray>(
      this.form.controls['classTypes']
    );
    mainClassTypeFormGroupArray.updateValueAndValidity();

    if (classTypeForm.value.isSelected) {
      this.addValidatorsToQuantity(classTypeForm, classTypeForm.value);
    } else {
      classTypeForm.controls['quantity'].clearValidators();
    }
    classTypeForm.controls['quantity'].updateValueAndValidity();

    this.isSelectedValue = event.target.checked;
  }

  addValidatorsToQuantity(classTypeForm: FormGroup, classType: any) {
    let quantityValidators = [Validators.required, Validators.min(1)];

    if (classType.max_capacity && classType.max_capacity > 0) {
      quantityValidators.push(Validators.max(classType.max_capacity));
    }

    classTypeForm.controls['quantity'].setValidators(quantityValidators);
    classTypeForm.controls['quantity'].updateValueAndValidity();
  }

  private mergeCartItems(cartClassTypes: any[]): any[] {
    const merged: { [id: string]: any } = {};

    cartClassTypes.forEach((item) => {
      if (!merged[item.class_id]) {
        merged[item.class_id] = { ...item, quantity: 1 };
      } else {
        merged[item.class_id].quantity += 1;
      }
    });

    return Object.values(merged);
  }

  applyPromoCodeFromAdditionalInfo() {
    const additionalInfo = this.common.getAllAdditionalInfo(this.organizationid);
    const classAdditionalInfoData = additionalInfo[this.common.classAdditionalInfoKey];
    const promoCodeControl = this.promoCodeForm.get('promo_code');

    for (const item of this.cartItems) {
      const classId = item.class_id;
      const fieldsForClass: any[] = classAdditionalInfoData[classId];

      if (fieldsForClass && fieldsForClass.length > 0) {
        // Search the fields for a item_data_exttype of 'promocode'
        const promoField = fieldsForClass.find(
          (f: any) => f.item_data_exttype === 'promocode' && f.item_data_ext && f.item_data_ext.trim() !== ''
        );

        if (promoField) {
          this.isPromoCodeFromAdditionalInfo = true;
          const promocode = promoField.item_data_ext;
          // Apply the promocode to the form
          promoCodeControl.setValue(promocode);
          this.applyPromoCode();

          // console.log(`Successfully applied auto-promocode: ${promocode} from class ID: ${classId}`);

          // Stop here. Only apply the first promocode found,
          // as typically only one is allowed on a single form.
          return;
        }
        this.isPromoCodeFromAdditionalInfo = false;
      }
    }
  }
}

