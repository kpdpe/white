import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { CampaignService } from '../../../services/campaign.service';
import { ClassService } from '../../../services/class.service';
import { CommonService } from '../../../services/common.service';

@Component({
  selector: 'app-new-class-order',
  templateUrl: './new-class-order.component.html',
  styleUrls: ['./new-class-order.component.css']
})
export class NewClassOrderComponent {
orderId: any;
  orderDetails: any;
  orderResponse: any;
  loadError = false;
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
    private campaignService: CampaignService,private classService: ClassService,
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
    this.classSignupData();
    if (this.fetchedParams?.emailid && this.fetchedParams?.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Search-Class-Order').subscribe(res => {

      },
        error => {

        });
    }
  }


  classSignupData() {
    this.spinnerService.show();
    this.classService.getSearchSignupOrderDetails(this.organizationid,this.orderId).subscribe(res => {
      this.spinnerService.hide();
      this.orderResponse = res;
      this.orderDetails = res?.order;
    }, () => {
      this.spinnerService.hide();
      this.loadError = true;
    })
  }
}
