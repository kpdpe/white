import { AuctionService } from '../../../services/auction.service';
import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';
import { CampaignService } from '../../../services/campaign.service';
import { CommonService } from '../../../services/common.service';

@Component({
  selector: 'app-openauction-confirmation',
  templateUrl: './openauction-confirmation.component.html',
  styleUrls: ['./openauction-confirmation.component.css']
})
export class OpenauctionConfirmationComponent {

  fetchedParams: any;
  orderId: any;
  orderDetails: any;
  qrcode_id: any;
  organizationid: any;
  banner_url: any;
  banner_title: any;
  campaignsData: any;
  storeId: any;
  auctionId: any;
  itemId: any;
  itemDetails: any;
  campaignDataEventSubscription: any;
  constructor(
    private activatedRoute: ActivatedRoute,
    public common: CommonService,
    private campaignService: CampaignService,
    private AuctionService : AuctionService,
    private spinnerService: NgxSpinnerService) {

    this.activatedRoute.queryParams.subscribe((params: any) => {
      this.fetchedParams = params;
      this.itemId = params.itemid;
      this.auctionId = params.auctionid;
      if (params.qrcode_id) {
        this.qrcode_id = params.qrcode_id;
      }
      if (params.organizationid) {
        this.organizationid = params.organizationid;
      }
    });

    this.activatedRoute.params.subscribe(
      params => {
        this.orderId = params['orderid'];
      }
    );

  }

  ngOnInit(){
    this.spinnerService.show()
    if (this.fetchedParams.emailid && this.fetchedParams.actionid) {
      this.common.updateActionTracking(this.organizationid, this.fetchedParams.emailid, this.fetchedParams.actionid, 'Auction-Order-Confirmation').subscribe(res => {

      },
        error => {

        });
    }
    // this.getDashboardInfo();
  }

  ngOnDestroy(): void {
    this.spinnerService.hide();
    this.campaignDataEventSubscription?.unsubscribe();
  }

  // getDashboardInfo() {
  //   this.campaignService.getCampaigns(this.organizationid, false).subscribe(res => {
  //     this.campaignsData = res;
  //     this.banner_url = res.available_service_info[3].banner_icon;
  //     this.banner_title = res.available_service_info[3].banner_title;
  //     this.getOrderDeatils();
  //     this.getItemdetails();
  //   });
  // }
  getOrderDeatils() {
    if (this.auctionId && this.auctionId.trim()) {
      
      this.AuctionService.getAuctionItemBids(this.organizationid,this.auctionId, this.itemId).subscribe(res => {
        // this.spinnerService.hide();
        this.orderDetails = res.bids[0];

      },
        (error: any) => {
          this.orderDetails = null
        }
      )
    }
  }

  getItemdetails(){
    if(this.auctionId && this.itemId){
      this.AuctionService.getAuctionBidDetail(this.organizationid,this.auctionId, this.itemId).subscribe(res=>{
        this.itemDetails = res;
      })
    }
  }

}
