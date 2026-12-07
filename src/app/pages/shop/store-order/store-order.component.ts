import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';
import { StoreService } from '../../../services/store.service';

@Component({
  selector: 'app-store-order',
  templateUrl: './store-order.component.html',
  styleUrls: ['./store-order.component.css']
})
export class StoreOrderComponent {
  orderId: any;
  orderDetails: any;
  organizationid: any;
  qrcode_id: any;
  fetchedParams: any;
  campaignsData: any;
  banner_title: any;
  banner_url: any;
  campaignDataEventSubscription: any;

  constructor(private activatedRoute: ActivatedRoute, 
    private router: Router,
    private spinnerService: NgxSpinnerService,
    private campaignService: CampaignService,
    private storeService: StoreService,
    public common: CommonService){
    this.activatedRoute.queryParams.subscribe((params: any) => {
      if (JSON.stringify(params) !== "{}") {
        this.organizationid = params.organizationid
        this.qrcode_id = params.qrcode_id;
        this.fetchedParams = params;
      }
    });

    this.activatedRoute.params.subscribe(
      params => {
        this.orderId = params['orderid'];
      }
    );
  }

  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }
    
  ngOnInit(){
    // this.getDashboardInfo();
    this.storeData();
    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Search-Store-Order').subscribe(res => {

      },
        error => {

        });
    }
  }
  // getDashboardInfo() {
  //   this.spinnerService.show();
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe(res => {
  //     this.campaignsData = res;
  //     this.banner_url = res.available_service_info[0].banner_icon;
  //     this.banner_title = res.available_service_info[0].banner_title;
  //     this.spinnerService.hide();
  //   });
  // }

  storeData() {
    this.spinnerService.show();
    this.storeService.getOrderDetails(this.orderId).subscribe(res => {
      this.spinnerService.hide();
      this.orderDetails = res;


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
    })
  }

}
