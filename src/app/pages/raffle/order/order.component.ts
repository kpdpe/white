import { validEventDate, formatEventDate } from '../../newui-components/new-ui-events/event-presentation';
import { listingTimeZone } from '../../newui-components/new-ui-events/event-listing-presentation';
import { Component, Inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, Meta, Title } from '@angular/platform-browser';
import Swal from 'sweetalert2';
// import { saveAs } from 'file-saver';
// import { from } from 'rxjs';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ValidatorService } from '../../../_helpers/validator.service';
import { ToastMessage } from '../../../_helpers/commonfunction';
import { RaffleService } from '../../../services/raffle.service';

@Component({
  selector: 'app-order',
  templateUrl: './order.component.html',
  styleUrls: ['../raffle-purchase.css', './order.component.css']
})
export class OrderComponent implements OnInit, OnDestroy {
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
  queryOrderId: any;
  camapaignInfoSpinnerName = "camapaignInfoSpinner";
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
    , private raffleService: RaffleService, private spinnerService: NgxSpinnerService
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
    this.activatedRoute.params.subscribe(
      params => {
        this.queryOrderId = params['orderid'];
        this.queryOrderId = this.queryOrderId?.trim();
      }
    );

  }


  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }

  ngOnInit(): void {
    this.form = new FormGroup({
      orderId: new FormControl(this.orderId, [Validators.required, ValidatorService.noWhitespaceValidator])
    });
    if (!this.organizationid) {
      return;
    }
    if (this.queryOrderId && this.queryOrderId.trim()) {
      this.form.controls["orderId"].setValue(this.queryOrderId);
      this.OnSearch();
    }
    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Search-Raffle-Order').subscribe(res => {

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


  getOrderDeatils(orderId: any) {
    if (orderId && orderId.trim()) {

      orderId = orderId.trim();
      this.spinnerService.show();
      this.raffleService.getOrderDetails(this.organizationid,orderId).subscribe(res => {
        this.spinnerService.hide();
        if (res) {
          this.isOrderNotFound = false;
        }
        else {
          this.isOrderNotFound = true;
        }
        this.orderDetails = res?.order && (!res.owner_id || res.owner_id===this.organizationid) ? res : null;
        this.isOrderNotFound=!this.orderDetails;
        this.prizes={};
        for(const id of new Set<string>(this.lines.filter(line=>line.prize_id).map(line=>line.event_id))) {
          this.raffleService.getOrganizationRafflePrizes(this.organizationid,id).subscribe({next:(rows:any)=>{
            if(this.orderDetails!==res)return;
            for(const prize of Array.isArray(rows)?rows:[])this.prizes[id+':'+prize.raffle_prize_id]=prize;
          },error:()=>{}});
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

  goBack() {
    this.router.navigate(['/raffle'], { queryParams: this.fetchedParams });
  }

  contactOrganization() {
    let subject = "Contact Information - " + this.orderDetails?.order?.ticket_order_id;
    let description = `Please enter the information you want to update in below format \n \n Email : ${this.orderDetails?.order?.contact_info?.email}\n First Name : ${this.orderDetails?.order?.contact_info?.first_name}\n Last Name : ${this.orderDetails?.order?.contact_info?.last_name}\n Phone : ${this.orderDetails?.order?.contact_info?.phone}\n  `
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

  prizes:Record<string,any>={};
  get lines():any[]{return this.orderDetails?.order?.event_tickets || [];}
  get paid():boolean{return this.orderDetails?.order?.status_state?.toLowerCase()==='paid';}
  get status():string{return this.orderDetails?.order?.status_state||'unknown';}
  get heading():string{return this.paid ? (this.lines.length ? (this.entriesIssued ? 'Raffle Tickets Purchased!' : 'Payment received — preparing entries') : 'Your order is complete') : ['failed','canceled','cancelled'].includes(this.status.toLowerCase()) ? 'Payment not completed' : 'Payment confirmation pending';}
  get entriesIssued():boolean{return this.lines.length>0&&this.lines.every(line=>Number(line.quantity)>0&&Array.isArray(line.tickets)&&line.tickets.length>=Number(line.quantity));}
  get maskedEmail():string{const email=this.orderDetails?.order?.contact_info?.email;return typeof email==='string'&&email.includes('@')?email.slice(0,1)+'***@'+email.split('@')[1]:'';}
  get prizeSpecific():boolean{return this.lines.some(line=>!!line.prize_id);}
  get entries():number{return this.lines.reduce((sum,line)=>sum+(Number.isSafeInteger(Number(line.quantity))?Number(line.quantity):0),0);}
  prize(line:any):any{return line.prize_id ? this.prizes[line.event_id+':'+line.prize_id] : null;}
  date(value:any):string{if(!validEventDate(value))return '';const zone=listingTimeZone(this.common.campaignData);return formatEventDate(value,zone,'date')+' · '+formatEventDate(value,zone,'time');}
  get safeParams():any{return {organizationid:this.organizationid,qrcode_id:this.qrcode_id};}
  getPrice(orderItem: any) {
    return orderItem.price ? orderItem.price : 0;
  }

  getEventAddress(eventData: any) {
    let address: any = [];
    let locationAddress = "";
    if (eventData?.requires_location && eventData?.location) {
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
    }

    return locationAddress;

  }
}

