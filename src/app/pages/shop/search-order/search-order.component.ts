import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { DomSanitizer, Meta, Title } from '@angular/platform-browser';
import Swal from 'sweetalert2';
import { CommonService } from '../../../services/common.service';
import { StoreService } from '../../../services/store.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ValidatorService } from '../../../_helpers/validator.service';
import { ToastMessage } from '../../../_helpers/commonfunction';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { CampaignService } from '../../../services/campaign.service';

@Component({
  selector: 'app-search-order',
  templateUrl: './search-order.component.html',
  styleUrls: ['./search-order.component.css']
})
export class SearchOrderComponent implements OnInit, OnDestroy {
  fetchedParams: any;
  orderId: any ;
  form: FormGroup;
  orderDetails: any;
  isOrderNotFound = false;
  qrcode_id: any;
  organizationid: any;
  campaignsData: any;
  banner_url: any;
  banner_title: any;
  campaignDataEventSubscription: any;
  emailId: any;
  actionId: any;
  constructor(
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private meta: Meta,
    private title: Title,
    private domSanitizer: DomSanitizer,
    public common: CommonService,
    @Inject(PLATFORM_ID) private _platformId: Object
    , private storeService: StoreService, private spinnerService: NgxSpinnerService
    , private toastMessage: ToastMessage, private campaignService: CampaignService) {

    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      if (params.qrcode_id) {
        this.qrcode_id = params.qrcode_id;
      }
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
      this.emailId = params['emailid'];
      this.actionId = params['actionid'];


    });

    //this.activatedRoute.params.subscribe(
    //  params => {

    //    this.orderId = params['orderid'];
    //   // this.getOrderDeatils(this.orderId);
    //  }
    //);

  }
  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }

  ngOnInit(): void {
    this.form = new FormGroup({
      orderId: new FormControl(this.orderId, [Validators.required, ValidatorService.noWhitespaceValidator])
    });
    // this.getDashboardInfo();
    if (this.emailId && this.actionId) {
      this.common.updateActionTracking(this.organizationid, this.emailId, this.actionId, 'Search-Store-Order').subscribe(res => {

      },
        error => {

        });
    }

  }
  OnSearch() {
    if (this.form.valid) {
      this.getOrderDeatils(this.form.value.orderId.trim());
      //if (this.orderId?.trim() == this.form.value.orderId.trim()) {
      //  this.getOrderDeatils(this.form.value.orderId.trim());
      //}
      //else {
      //  this.router.navigate(["/shop/store/order", this.form.value.orderId.trim()], { queryParams: this.fetchedParams });
      //}
    }
    else {
      this.common.markAsTouchedFormControl(this.form);
    }
  }


  getOrderDeatils(orderId: any) {
    if (orderId && orderId.trim()) {

      orderId = orderId.trim();
      this.spinnerService.show();
      this.storeService.getOrderDetails(orderId).subscribe(res => {
        this.spinnerService.hide();
        if (res) {
          this.isOrderNotFound = false;
        }
        else {
          this.isOrderNotFound = true;
        }
        this.orderDetails = res;
        //this.name = res.owner;
        //this.email = res.order.email;
        //this.phone = res.order.phone;
        let address: any = [];
        let shippingAddress = "";
        if (this.orderDetails?.name_address?.address) {
          if (this.orderDetails?.name_address?.address?.street_1 && this.orderDetails?.name_address?.address?.street_1?.trim()) {
            address.push(this.orderDetails?.name_address?.address?.street_1?.trim());
          }
          if (this.orderDetails?.name_address?.address?.street_2 && this.orderDetails?.name_address?.address?.street_2?.trim()) {
            address.push(this.orderDetails?.name_address?.address?.street_2?.trim());
          }
          if (this.orderDetails?.name_address?.address?.city && this.orderDetails?.name_address?.address?.city?.trim()) {
            address.push(this.orderDetails?.name_address?.address?.city?.trim());
          }
          if (this.orderDetails?.name_address?.address?.state && this.orderDetails?.name_address?.address?.state?.trim()) {
            address.push(this.orderDetails?.name_address?.address?.state?.trim());
          }
          if (this.orderDetails?.name_address?.address?.country_name && this.orderDetails?.name_address?.address?.country_name?.trim()) {
            address.push(this.orderDetails?.name_address?.address?.country_name?.trim());
          }
          if (this.orderDetails?.name_address?.address?.postal_code && this.orderDetails?.name_address?.address?.postal_code?.trim()) {
            address.push(this.orderDetails?.name_address?.address?.postal_code?.trim());
          }
          shippingAddress = address.join(", ")
          this.orderDetails.shippingAddress = shippingAddress;
        }

      },
        (error: any) => {
          this.orderDetails = null
          this.spinnerService.hide();
          this.isOrderNotFound = true;
        }
      )
    }
  }

 

  contactOrganization() {
    let subject = "Contact Information - " + this.orderDetails?.storefront_order_id;
    let description = `Please enter the information you want to update in below format \n \n \n Name : \n Email : ${this.orderDetails?.email} \n Address : \n Phone : `
    description = encodeURIComponent(description)
    let toMail = this.orderDetails?.organization_email;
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
    let description = `Please enter the information you want to update in below format \n \n \n Name : \n Email : \n Address : \n Phone : `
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

  // getDashboardInfo() {
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe((res: any) => {
  //     this.campaignsData = res;
  //     this.banner_url = res.available_service_info[0].banner_icon;
  //     this.banner_title = res.available_service_info[0].banner_title;
  //     if (res) {
        
  //     }
  //   },
  //     (error: any) => {

  //     }
  //   );
  // }
}
