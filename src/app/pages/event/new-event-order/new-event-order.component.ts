import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import Swal from 'sweetalert2';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';
import { EventService } from '../../../services/event.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ValidatorService } from '../../../_helpers/validator.service';
import { ToastMessage } from '../../../_helpers/commonfunction';
// import { FacebookService } from '../../../services/facebook.service';
// import { HttpClient } from '@angular/common/http';
// import { isPlatformBrowser } from '@angular/common';
// import { CarouselButtonVisibility } from "@syncfusion/ej2-angular-navigations";
// import { saveAs } from 'file-saver';
// import { from } from 'rxjs';
// import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-new-event-order',
  templateUrl: './new-event-order.component.html',
  styleUrls: ['./new-event-order.component.css']
})
export class NewEventOrderComponent implements OnInit, OnDestroy {
  fetchedParams: any;
  orderId: any;
  form: FormGroup;
  orderDetails: any;
  isOrderNotFound = false;
  qrcode_id: any;
  organizationid: any;
  banner_url: any;
  banner_title: any;
  campaignsData: any;
  storeId: any;
  campaignDataEventSubscription: any;
  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    private domSanitizer: DomSanitizer,
    private common: CommonService,
    private campaignService: CampaignService,
    @Inject(PLATFORM_ID) private _platformId: Object
    , private eventService: EventService, private spinnerService: NgxSpinnerService
    , private toastMessage: ToastMessage) {

    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      if (params.qrcode_id) {
        this.qrcode_id = params.qrcode_id;
      }
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
    });

  }
  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }

  ngOnInit(): void {
    this.form = new FormGroup({
      orderId: new FormControl(this.orderId, [Validators.required, ValidatorService.noWhitespaceValidator])
    });
    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Search-Event-Order').subscribe(res => {

      },
        error => {

        });
    }
    // this.getDashboardInfo();

  }
  OnSearch() {
    if (this.form.valid) {
      this.getOrderDeatils(this.form.value.orderId.trim());

    }
    else {
      this.common.markAsTouchedFormControl(this.form);
    }
  }

  // getDashboardInfo() {
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe(res => {
  //     this.campaignsData = res;
  //     this.banner_url = res.available_service_info[1].banner_icon;
  //     this.banner_title = res.available_service_info[1].banner_title;
  //     this.spinnerService.hide();
  //     if (res) {
  //       if (res?.account_type == "user") {
  //         // go back
  //       }
  //       else if (res?.account_type == "organization") {
  //         if (this.storeId) {
  //           this.common.setUpNavigationMenu(this.campaignsData, this.storeId, this.fetchedParams);
  //         }
  //       }
  //     }
  //     //
  //   });
  // }


  getOrderDeatils(orderId: any) {
    if (orderId && orderId.trim()) {

      orderId = orderId.trim();
      this.spinnerService.show();
      this.eventService.getOrderDetails(orderId).subscribe(res => {
        this.spinnerService.hide();
        if (res) {
          this.isOrderNotFound = false;
        }
        else {
          this.isOrderNotFound = true;
        }
        this.orderDetails = res;



      },
        (error: any) => {
          this.orderDetails = null
          this.spinnerService.hide();
          this.isOrderNotFound = true;
        }
      )
    }
  }

  goBack() {
    history.back();
  }

  contactOrganization() {
    let subject = "Contact Information - " + this.orderDetails?.order?.ticket_order_id;
    let description = `Please enter the information you want to update in below format \n \n Email : ${this.orderDetails?.order?.email} `
    description = encodeURIComponent(description)
    let toMail = this.orderDetails?.owner_email;
    var str = ""
    str = description.replace("\n", "%0A%0A");
    let emailURL = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=${toMail}&su=${subject}&body=${str}&ui=2&tf=1&pli=1&bcc=`
    let outlookURL = `https://outlook.office.com/?path=/mail/action/compose&to=&subject=${subject}&body=${str}`
    Swal.fire({
      title: "Choose the platform!",
      text: "(Note: Before click, please make sure you are logged in into outlook or email)",
      icon: "question",
      buttonsStyling: false,
      confirmButtonText: "<i><img loading='lazy'  src='../../../assets/images/icons8-microsoft-outlook-2019.svg'></i> Outlook",
      showCancelButton: true,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: false,
      // allowOutsideClick:false,
      cancelButtonText: "<i><img loading='lazy'  src='../../../assets/images/icons8-gmail-30.svg'></i> Gmail",
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        confirmButton: "border-dark btn btn-light fw-semibold",
        cancelButton: "border-dark btn btn-light fw-semibold",
      }
    }).then((result) => {
      let dismissValue: any | undefined = result.dismiss
      if (dismissValue == 'cancel') {
        window.open(emailURL, "_blank")
      }
      if (result.isConfirmed) {
        window.open(outlookURL, "_blank")

      }
    })
  }
  contactNoOrderFound() {
    let subject = "Cannot find order - " + this.form.value.orderId;
    let description = `Please enter the information you want to update in below format \n \n\n Email : `
    description = encodeURIComponent(description)
    let toMail = "support@gogiveanywhere.com"
    var str = ""
    str = description.replace("\n", "%0A%0A");
    let emailURL = `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=${toMail}&su=${subject}&body=${str}&ui=2&tf=1&pli=1&bcc=`
    let outlookURL = `https://outlook.office.com/?path=/mail/action/compose&to=&subject=${subject}&body=${str}`
    Swal.fire({
      title: "Choose the platform!",
      text: "(Note: Before click, please make sure you are logged in into outlook or email)",
      icon: "question",
      buttonsStyling: false,
      confirmButtonText: "<i><img loading='lazy'  src='../../../assets/images/icons8-microsoft-outlook-2019.svg'></i> Outlook",
      showCancelButton: true,
      showCloseButton: true,
      returnFocus: false,
      focusConfirm: false,
      // allowOutsideClick:false,
      cancelButtonText: "<i><img loading='lazy'  src='../../../assets/images/icons8-gmail-30.svg'></i> Gmail",
      backdrop: 'swal2-backdrop-hide',
      customClass: {
        confirmButton: "border-dark btn btn-light fw-semibold",
        cancelButton: "border-dark btn btn-light fw-semibold",
      }
    }).then((result) => {
      let dismissValue: any | undefined = result.dismiss
      if (dismissValue == 'cancel') {
        window.open(emailURL, "_blank")
      }
      if (result.isConfirmed) {
        window.open(outlookURL, "_blank")

      }
    })
  }

  getPrice(orderItem: any) {
    return orderItem.price_category ? orderItem.price_category?.price : orderItem?.ticket_type?.price;
  }

  getEventAddress(eventData: any) {
    let address: any = [];
    let locationAddress = "";
    if (eventData?.location) {
      if (eventData?.location?.street_1 && eventData?.location?.street_1?.trim()) {
        address.push(eventData?.location?.street_1?.trim());
      }
      if (eventData?.location?.street_2 && eventData?.location?.street_2?.trim()) {
        address.push(eventData?.location?.street_2?.trim());
      }
      if (eventData?.location?.city && eventData?.location?.city?.trim()) {
        address.push(eventData?.location?.city?.trim());
      }
      if (eventData?.location?.state && eventData?.location?.state?.trim()) {
        address.push(eventData?.location?.state?.trim());
      }
      if (eventData?.location?.country_name && eventData?.location?.country_name?.trim()) {
        address.push(eventData?.location?.country_name?.trim());
      }
      if (eventData?.location?.postal_code && eventData?.location?.postal_code?.trim()) {
        address.push(eventData?.location?.postal_code?.trim());
      }
      locationAddress = address.join(", ")
      locationAddress = locationAddress;
    }
    return locationAddress;

  }
}
