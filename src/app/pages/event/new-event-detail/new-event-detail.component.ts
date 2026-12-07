import { AuctionService } from '../../../services/auction.service';
import { map } from 'rxjs/operators';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DropDownListComponent } from '@syncfusion/ej2-angular-dropdowns';
import { NgxSpinnerService } from 'ngx-spinner';
import { EventService } from '../../../services/event.service';
import { ToastMessage } from '../../../_helpers/commonfunction';
import { CommonService } from '../../../services/common.service';
import { AdditionalInfoComponent } from '../../../shared/additional-info/additional-info.component';

@Component({
  selector: 'app-new-event-detail',
  templateUrl: './new-event-detail.component.html',
  styleUrls: ['./new-event-detail.component.css']
})
export class NewEventDetailComponent implements OnInit, OnDestroy {

  loadError = false;
  hasSponsorshipPackages = false;
  eventList: any = [];
  eventDropDownFields: Object = { text: 'name', value: 'event_id' };
  eventTicketTypeDropDownFields: Object = { text: 'name', value: 'ticket_type_id' };
  ticketTypePriceCategoriesDropDownFields: Object = { text: 'name', value: 'price_category_id' };
  defautTicketTypeValue: string;
  defaultPriceCategoryValue: string;
  eventId: any;
  qrcode_id: any;
  organizationid: any;
  ticketTypeList: any = [];
  fetchedParams: any;
  eventData : any;
  form: FormGroup;
  eventSpinnerName = "eventSpinner"
  campaignsData: any;
  isStoreItemLoading = false;
  @ViewChild('ddlSelectTicketType')
  public ddlSelectTicketType: DropDownListComponent;
  @ViewChild('ddlSelectPriceCategory')
  public ddlSelectPriceCategory: DropDownListComponent;
  selectedTicketTypeData: any;
  banner_url: any;
  banner_title: any;
  campaignID: any;
  selectedPrice: any;
  quantityTouched: boolean = false;
  additionalInfoRequired: boolean = false;
  @ViewChild('additionalInfo') additionalInfo!: AdditionalInfoComponent;
  selectedTicketTypeId: any;
  fieldDataAvailable: boolean = false;
  additionalInfoType: any = 'event';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private eventService: EventService,
    private auctionService: AuctionService,
    private spinnerService: NgxSpinnerService,
    public common: CommonService,
    private toastMessage: ToastMessage,
  ) {
    this.route.params.subscribe(
      params => {
        this.eventId = params['eventid'];
        if (this.organizationid) {
          this.getOrganizationEvents();
        }
      }
    );

    this.route.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      if (params.qrcode_id) {
        this.qrcode_id = params.qrcode_id;
      }
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
    });

    if (!this.organizationid) {
      history.back();
    }
  }
  
  getUrlParam(param: string): string | null {
    return this.route.snapshot.queryParamMap.get(param);
  }
  
  selectTicket(ticket: any): void {
    this.form.controls['ticket_type_id'].setValue(ticket.ticket_type_id);
    this.onTicketTypeChange({ value: ticket.ticket_type_id }, false);
  }

  ngOnInit(): void {
    this.form = new FormGroup({
      ticket_type_id: new FormControl(null, [Validators.required]),
      quantity: new FormControl(1, [Validators.required, Validators.min(1)]),
      has_price_categories: new FormControl(false),
      selectedPriceCategory: new FormControl(null),
      priceCategoryData: new FormControl(null),
    });
    // this.getDashboardInfo();
    this.getOrganizationEvents();

    this.form.controls['quantity'].valueChanges.subscribe(() => {
      // Only set quantityTouched to true if the control is not pristine (i.e., user has interacted with it)
      if (this.form.controls['quantity'].dirty) {
        this.quantityTouched = true;
      }
    });
  }

  onEventChange(args: any): void {
    this.ticketTypeList = [];
    this.form.reset();
    this.selectedTicketTypeData = null;
    this.selectedPrice = null
    this.router.navigate(['/event/eventdetail', args.value], { queryParams: this.fetchedParams });
    this.form.controls['quantity'].setValue(1);
  }

  ngOnDestroy(): void {
    this.spinnerService.hide();
  }

  onTicketTypeChange(args :any, isdefault: Boolean) {
    this.form.controls["has_price_categories"].setValue(false);
    this.form.controls["selectedPriceCategory"].setValue(null);
    this.form.controls["selectedPriceCategory"].clearValidators();
    this.form.controls["priceCategoryData"].setValue(null);
    this.form.controls["priceCategoryData"].clearValidators();
    this.form.controls["quantity"].clearValidators();
    this.quantityTouched = false;
    this.form.controls["quantity"].setValue(1);
    this.form.controls['quantity'].markAsPristine();
    this.selectedTicketTypeData = null;
    
    // Handle ticket type data for default or onchange event ticket type
    if (isdefault) {
      let ticketType: any = this.ticketTypeList[0];
      this.selectedTicketTypeData = ticketType;
      this.form.controls["ticket_type_id"].clearValidators();
    } else {
      let ticketType: any = this.ticketTypeList.find((item: any) => item.ticket_type_id === args.value);
      this.selectedTicketTypeData = ticketType;
      this.form.controls["ticket_type_id"].addValidators([Validators.required]);
    }
    this.form.controls["ticket_type_id"].updateValueAndValidity();
    // let ticketType: any = this.ddlSelectTicketType.getDataByValue(args.value);
    if (this.selectedTicketTypeData) {
      if (this.selectedTicketTypeData.has_price_categories && this.selectedTicketTypeData.price_categories && this.selectedTicketTypeData.price_categories.length > 0) {
        // Set the first price category as default and update price
        const defaultCategory = this.selectedTicketTypeData.price_categories[0];
        this.form.controls["has_price_categories"].setValue(true);
        this.form.controls["selectedPriceCategory"].setValue(defaultCategory?.price_category_id);

        // For add to cart flow working setting value in priceCategoryData
        this.form.controls["priceCategoryData"].setValue(defaultCategory);
        this.form.controls["selectedPriceCategory"].addValidators([Validators.required]);

        // Set the price to the first price category's price
        // this.selectedPrice = this.selectedTicketTypeData.price_categories[0].price;
        this.selectedPrice = defaultCategory.price; // Set initial price
      } else {
        // If no price categories, set the price to the base price
        this.selectedPrice = this.selectedTicketTypeData.price;
      }
      /*
      this.selectedTicketTypeData.max_capacity
      this.selectedTicketTypeData.max_allowed
      this.selectedTicketTypeData.min_allowed
      */
      let quantityValidatores = [Validators.required];

      /*if (this.selectedTicketTypeData?.number_on_hand == 0) {
        this.selectedTicketTypeData.isSoldOut = true;
        this.selectedTicketTypeData.reason = "Number on hand sold out";
      }
      if (this.selectedTicketTypeData.min_allowed > 0 && this.selectedTicketTypeData?.number_on_hand >= this.selectedTicketTypeData.min_allowed) {
        quantityValidatores.push(Validators.min(this.selectedTicketTypeData.min_allowed));
      }
      else {
        this.selectedTicketTypeData.isSoldOut = true;
        this.selectedTicketTypeData.reason = "Minimum allowed is greater than number on hand";
      }

      if ((!this.selectedTicketTypeData.max_allowed || this.selectedTicketTypeData.max_allowed == 0) && this.selectedTicketTypeData?.number_on_hand > 0) {
        quantityValidatores.push(Validators.max(this.selectedTicketTypeData.number_on_hand));
      }
      else if (this.selectedTicketTypeData.max_allowed > 0 && this.selectedTicketTypeData?.number_on_hand > this.selectedTicketTypeData.max_allowed) {
        quantityValidatores.push(Validators.max(this.selectedTicketTypeData.max_allowed));
      }
      else if (this.selectedTicketTypeData.max_allowed > 0 && this.selectedTicketTypeData?.number_on_hand < this.selectedTicketTypeData.max_allowed) {
        quantityValidatores.push(Validators.max(this.selectedTicketTypeData.number_on_hand));
      }
      this.form.controls["quantity"].addValidators(quantityValidatores);*/
      let validatatorsData = this.getValidatorsDataForQuantity();
      this.form.controls["quantity"].addValidators(validatatorsData.quantityValidatores);

      this.selectedTicketTypeId = this.selectedTicketTypeData?.ticket_type_id?.trim();

      // Reset before evaluating
      this.additionalInfoRequired = false;
      this.additionalInfoType = 'event';

      // Call fetchFields()
      if (this.selectedTicketTypeId && this.selectedTicketTypeId !== '') {
        if (this.selectedTicketTypeData?.require_additional_info === true) {
          this.additionalInfoType = 'tickettype';
          this.fetchAdditionalInfoSafely(this.additionalInfoType);
        } else if (this.eventData?.require_additional_info === true && this.selectedTicketTypeData?.require_additional_info === false) {
          this.additionalInfoType = 'event';
          this.fetchAdditionalInfoSafely(this.additionalInfoType);
        }
      } else if (this.eventData?.require_additional_info === true && this.selectedTicketTypeData?.require_additional_info === false) {
        this.additionalInfoType = 'event';
        this.fetchAdditionalInfoSafely(this.additionalInfoType);
      }
    }
    this.form.controls["selectedPriceCategory"].updateValueAndValidity();
    this.form.controls["priceCategoryData"].updateValueAndValidity();
    this.form.controls["quantity"].updateValueAndValidity();
  }

  getValidatorsDataForQuantity() {
    let quantityValidatores = [Validators.required];
    // if (this.selectedTicketTypeData?.number_on_hand == 0) {
    //   this.selectedTicketTypeData.isSoldOut = true;
    //   this.selectedTicketTypeData.reason = "Number on hand sold out";
    // }
    if (this.selectedTicketTypeData) {
      this.selectedTicketTypeData.isSoldOut = false;
      this.selectedTicketTypeData.reason = "";
    }
    let min_allowed = 0;
    let max_allowed = 0;
    
    if (this.selectedTicketTypeData?.number_on_hand <= 0) {
      this.selectedTicketTypeData.isSoldOut = true;
      this.selectedTicketTypeData.reason = "Tickets are currently sold out.";
      return { quantityValidatores, minAllowed: 0, max_allowed: 0 };
    }

    if (this.selectedTicketTypeData.min_allowed > 0 && this.selectedTicketTypeData?.number_on_hand >= this.selectedTicketTypeData.min_allowed) {
      quantityValidatores.push(Validators.min(this.selectedTicketTypeData.min_allowed));
      min_allowed = this.selectedTicketTypeData.min_allowed;
    } else {
      this.selectedTicketTypeData.isSoldOut = true;
      this.selectedTicketTypeData.reason = "Minimum allowed is greater than number on hand";
    }

    if ((!this.selectedTicketTypeData.max_allowed || this.selectedTicketTypeData.max_allowed == 0) && this.selectedTicketTypeData?.number_on_hand > 0) {
      quantityValidatores.push(Validators.max(this.selectedTicketTypeData.number_on_hand));
      max_allowed = this.selectedTicketTypeData.number_on_hand;
    } else if (this.selectedTicketTypeData.max_allowed > 0 && this.selectedTicketTypeData?.number_on_hand > this.selectedTicketTypeData.max_allowed) {
      quantityValidatores.push(Validators.max(this.selectedTicketTypeData.max_allowed));
      max_allowed = this.selectedTicketTypeData.max_allowed;
    } else if (this.selectedTicketTypeData.max_allowed > 0 && this.selectedTicketTypeData?.number_on_hand <= this.selectedTicketTypeData.max_allowed) {
      quantityValidatores.push(Validators.max(this.selectedTicketTypeData.number_on_hand));
      max_allowed = this.selectedTicketTypeData.number_on_hand;
    }

    return {
      quantityValidatores: quantityValidatores,
      minAllowed: min_allowed,
      max_allowed: max_allowed
    }
  }

  getOrganizationEvents() {
    this.loadError = false;
    this.spinnerService.show();
    (this.fetchedParams?.admission_channel === 'auction' ? this.auctionService.getOrganizationAuction(this.organizationid) : this.eventService.getOrganizationEvents(this.organizationid)).pipe(map((rows:any[]) => (rows || []).map(item => ({...item,event_end_datetime: String(item.event_end_datetime || '').startsWith('0001-01-01') ? null : item.event_end_datetime})))).subscribe(res => {
      if (res) {
        this.spinnerService.hide();
        this.eventList = res.filter((x: any) => {
          if (x.event_end_datetime || x.recurring_settings?.recurring_end_date) {
            return x.open && new Date((x.event_end_datetime || x.recurring_settings?.recurring_end_date)).getTime() > new Date().getTime(); 
          } else {
            return x.open;
          }
        });
        if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
          this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Event-Detail').subscribe(res => {

          },
            error => {

            });
        }

        let selectedEventData = res.filter((x: any) => {
          return x.event_id == this.eventId
        });
        if (selectedEventData && selectedEventData.length > 0) {
          this.eventData = selectedEventData[0];
          this.hasSponsorshipPackages = false;
          const currentId = this.eventId;
          this.common.getOrganizationSponsorshipPackages(this.organizationid).subscribe({ next: (packages: any[]) => {
            if (this.eventId === currentId) this.hasSponsorshipPackages = (packages || []).some(p => String(p.event_id).toLowerCase() === String(currentId).toLowerCase() && !['raffle', 'auction'].includes(p.event_type));
          }, error: () => {} });

          let address: any = [];
          let locationAddress = "";
          if (this.eventData?.location) {
            if (this.eventData?.location?.street_1 && this.eventData?.location?.street_1?.trim()) {
              address.push(this.eventData?.location?.street_1?.trim());
            }
            if (this.eventData?.location?.street_2 && this.eventData?.location?.street_2?.trim()) {
              address.push(this.eventData?.location?.street_2?.trim());
            }
            if (this.eventData?.location?.city && this.eventData?.location?.city?.trim()) {
              address.push(this.eventData?.location?.city?.trim());
            }
            if (this.eventData?.location?.state && this.eventData?.location?.state?.trim()) {
              address.push(this.eventData?.location?.state?.trim());
            }
            if (this.eventData?.location?.country_name && this.eventData?.location?.country_name?.trim()) {
              address.push(this.eventData?.location?.country_name?.trim());
            }
            if (this.eventData?.location?.postal_code && this.eventData?.location?.postal_code?.trim()) {
              address.push(this.eventData?.location?.postal_code?.trim());
            }
            locationAddress = address.join(", ")
            this.eventData.locationAddress = locationAddress;
          }
          // if (this.eventData.event_datetime) {
          //   let eventDateTime = new Date(this.eventData.event_datetime);
          //   let currentDate = new Date();
          //   if (currentDate.getTime() > eventDateTime.getTime()) {
          //     this.eventData.isExpired = true;
          //   }
          // }
          if (this.eventData.event_end_datetime == null && this.eventData?.recurring_settings?.recurring_end_date) {            
            let eventRecurringEndDate = new Date(this.eventData?.recurring_settings?.recurring_end_date)
            let currentDate = new Date();
            if (currentDate.getTime() > eventRecurringEndDate.getTime()) {
              this.eventData.isExpired = true;
            }
          } else if (this.eventData.event_end_datetime && this.eventData?.recurring_settings?.recurring_end_date == null) {
            let eventEndDateTime = new Date(this.eventData?.event_end_datetime);
            let currentDate = new Date();
            if (currentDate.getTime() > eventEndDateTime.getTime()) {
              this.eventData.isExpired = true;
            }
          } else if(this.eventData.event_end_datetime == null && this.eventData?.recurring_settings?.recurring_end_date == null) {
            this.eventData.isExpired = false;
          }    
          this.getOrganizationEventTicketTypes(selectedEventData[0].event_id);
        }
        else {
          if (this.eventList.length) this.router.navigate(['/event/eventdetail', this.eventList[0].event_id], { queryParams: this.fetchedParams });
          else this.loadError = true;
        }
      }

    },
      error => {
        this.loadError = true;
        this.spinnerService.hide();

      }
    )
  }

  getOrganizationEventTicketTypes(eventId :any) {
    this.isStoreItemLoading = true;
    this.spinnerService.show();
    this.eventService.getOrganizationEventTicketTypes(eventId).subscribe(res => {      
      if (res.length > 0) {
        this.ticketTypeList = res.filter((x: any) => {
          return x.available
        });
  
        if (this.ticketTypeList && this.ticketTypeList.length > 0) {
          // Set the first ticket type as the default
          const defaultTicketType = this.ticketTypeList[0];
          this.defautTicketTypeValue = defaultTicketType.ticket_type_id;
          // Trigger ticket type change logic for the default ticket type
          this.onTicketTypeChange(null, true);
        }
        //this.ticketTypeList = res;
  
        //let tempTicketTypes = []
        //let tempTicketTypeData = localStorage.getItem("tempTicketTypes")
        //if (tempTicketTypeData) {
        //  tempTicketTypes = JSON.parse(tempTicketTypeData);
  
        //}
  
        //for (var i = 0; i < this.ticketTypeList.length; i++) {
        //  tempTicketTypes.push(this.ticketTypeList[i]);
        //}
        //tempTicketTypeData = JSON.stringify(tempTicketTypes);
        //localStorage.setItem("tempTicketTypes", tempTicketTypeData); 
      }
      this.isStoreItemLoading = false;
      this.spinnerService.hide();
    },
      error => {
        this.isStoreItemLoading = false;
        this.ticketTypeList = [];
        this.spinnerService.hide();

      }
    )
  }

  // getDashboardInfo() {
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe(res => {
  //     this.campaignsData = res;
  //     this.banner_url = res.available_service_info[1].banner_icon;
  //     this.banner_title = res.available_service_info[1].banner_title;
  //     if (res) {
  //       if (res?.account_type == "user") {
  //         // go back
  //       }
  //       else if (res?.account_type == "organization") {
  //       }
  //     }
  //   });
  // }

  addToCart() {
    if (!this.selectedTicketTypeData || !this.eventData?.open || this.eventData?.isExpired) { this.toastMessage.Error('Tickets are not available for this event.'); return; }
    // Check if item is sold out / out of stock first
    if (this.selectedTicketTypeData?.isSoldOut) {
      this.toastMessage.Error(this.selectedTicketTypeData?.reason || "Tickets are currently sold out.", 3000);
      return;
    }

    if (!Number.isSafeInteger(Number(this.form.value.quantity)) || Number(this.form.value.quantity) < 1) { this.toastMessage.Error('Choose a positive whole ticket quantity.'); return; }
    // Check if form (quantity) is invalid
    if (this.checkIfFormInvalid()) {
      this.common.markAsTouchedFormControl(this.form);
      this.toastMessage.Error("Please enter a valid quantity.", 3000);
      return;
    }

    if (this.additionalInfoRequired && this.fieldDataAvailable) {
      this.additionalInfo.openAdditionalInfoModal();
      return;
    } else {
      if (!this.checkIfFormInvalid()) {
        let data: any = {};
        data.name = this.eventData.name;
        data.event_id = this.eventData.event_id;
        data.ticket_type_id = this.selectedTicketTypeData.ticket_type_id;
        data.has_price_categories = this.form.value.has_price_categories;
        if (data.has_price_categories) {
          data.selectedPriceCategory = this.form.value.priceCategoryData;
        }
        else {
          data.price = this.selectedTicketTypeData.price
        }
        data.quantity = this.form.value.quantity;
        data.temp_id = Math.floor(Math.random() * Date.now());
        let cartData: any = this.common.getCart(this.organizationid, this.common.eventCartType);
        // if (cartData) {
        //   if (cartData?.organization_id == this.common.campaignData.organization_id) {
        //     if (!cartData.ticketTypes) {
        //       cartData.ticketTypes = [];
        //     }
        //   }
        //   else {
        //     this.common.emptyCart(this.common.eventCartType);
        //     cartData = {
        //       organization_id: this.common?.campaignData?.organization_id,
        //       ticketTypes: []
        //     }
        //   }

        // }
        // else {
        //   this.common.emptyCart(this.common.eventCartType);
        //   cartData = {
        //     organization_id: this.common?.campaignData?.organization_id,
        //     ticketTypes: []
        //   }
        // }

        if (cartData) {
          if (cartData?.organization_id != this.common.campaignData.organization_id) {
            this.common.emptyCart(this.common.eventCartType);
            cartData = {
              organization_id: this.common?.campaignData?.organization_id,
              ticketTypes: []
            };
          }
        } else {
          this.common.emptyCart(this.common.eventCartType);
          cartData = {
            organization_id: this.common?.campaignData?.organization_id,
            ticketTypes: []
          };
        }

        let ticketTypes = cartData.ticketTypes.filter((x: any) => {
          return x.ticket_type_id == data.ticket_type_id;
        });

        if (ticketTypes && ticketTypes.length > 0) {

          let existingTicketTypes = ticketTypes.filter((x: any) => {
            return (x.has_price_categories && data.has_price_categories && x.selectedPriceCategory?.name == data.selectedPriceCategory?.name)
              || (!x.has_price_categories && !data.has_price_categories)

          })
          if (existingTicketTypes && existingTicketTypes.length > 0) {
            let ticketType = existingTicketTypes[0];
            let validatatorsData = this.getValidatorsDataForQuantity();
            if ((ticketType.quantity + data.quantity) <= validatatorsData.max_allowed) {
              ticketType.quantity = ticketType.quantity + data.quantity;
            }
            else {
              this.toastMessage.Error(`Event is already added to cart with ${ticketType.quantity} quantity, you cannot add more than ${validatatorsData.max_allowed}`, 6000);
              return;
            }

          }
          else {
            cartData.ticketTypes.push(data);
          }

        }
        else {
          cartData.ticketTypes.push(data);
        }
        this.common.addToCart(cartData, this.common.eventCartType);

        this.toastMessage.Success("Item added to cart", 2000);

        // Handle additional info before adding to cart
        if (this.selectedTicketTypeData?.require_additional_info === true && this.selectedTicketTypeId) {
          this.additionalInfoRequired = true;
        } else if (this.eventData?.require_additional_info === true && this.selectedTicketTypeData?.require_additional_info === false) {
          this.additionalInfoRequired = true;
        } else {
          this.additionalInfoRequired = false;
        }
      }
      else {
        this.common.markAsTouchedFormControl(this.form);
      }
    }
  }

  handleAdditionalInfoSubmit(data: any) {
    if (data) {
      this.additionalInfoRequired = false;
      this.addToCart();
    }
  }

  handleFieldDataAvailibility(isAvailable: boolean) {
    this.fieldDataAvailable = isAvailable;
    if (isAvailable) {
      this.additionalInfoRequired = true;
    } else {
      this.additionalInfoRequired = false;
    }
  }

  // Safe helper for fetching additional info fields
  private fetchAdditionalInfoSafely(module: string): void {
    // For ticket type level
    if (module === 'tickettype') {
      if (!this.selectedTicketTypeData?.ticket_type_id) {
        console.warn('Skipping fetchFields — missing ticket_type_id.');
        return;
      }

      // Wait for input binding to update before fetching
      setTimeout(() => {
        this.additionalInfo.fetchFields(module);
      }, 0);
    }

    // For event level
    else if (module === 'event') {
      setTimeout(() => {
        this.additionalInfo.fetchFields(module);
      }, 0);
    }
  }

  checkIfFormInvalid() {
    let isInvalid = false;

    this.common.markAsTouchedFormControl(this.form);
    return this.form.invalid;

  }

  
  inputnumber = 1;
  
  plus() {
    this.inputnumber = Number(this.form.controls['quantity'].value || 0) + 1;
    this.form.controls['quantity'].setValue(this.inputnumber); // Update form control
    this.form.controls['quantity'].markAsDirty(); // Mark as dirty when quantity is changed via buttons
    this.form.controls['quantity'].updateValueAndValidity();
    this.quantityTouched = true; // Set touched to true when plus button is clicked.
  }
  
  minus() {
    this.inputnumber = Number(this.form.controls['quantity'].value || 1);
    if(this.inputnumber > 1){
      this.inputnumber = this.inputnumber - 1;
      this.form.controls['quantity'].setValue(this.inputnumber); // Update form control
      this.form.controls['quantity'].markAsDirty(); // Mark as dirty when quantity is changed via buttons
      this.form.controls['quantity'].updateValueAndValidity();
      this.quantityTouched = true; // Set touched to true when minus button is clicked.
    }
  }

  // Add another method to handle the price change if user selects a different price category
  onPriceCategoryChange(priceCategoryId: any): void {
    // this.selectedPrice = priceCat.price; // Update the price based on the selected price category
    if (this.selectedTicketTypeData && this.selectedTicketTypeData.price_categories) {
      let selectedCategory = this.selectedTicketTypeData.price_categories.find(cat => cat.price_category_id === priceCategoryId);
      if (selectedCategory) {
        this.selectedPrice = selectedCategory.price; // Update the displayed price
        this.form.controls["priceCategoryData"].setValue(selectedCategory);
      }
    }
  }

  goBack() {
    history.back();
  }
}

