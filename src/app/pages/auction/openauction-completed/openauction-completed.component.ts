import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuctionService } from '../../../services/auction.service';
import { CommonService } from '../../../services/common.service';
import { attemptKey, readAttempt, BidAttempt, closingLabel } from '../bid-presentation';
@Component({selector:'app-openauction-completed',templateUrl:'./openauction-completed.component.html',styleUrls:['../openauction/openauction.component.css','./openauction-completed.component.css']})
export class OpenauctionCompletedComponent implements OnInit {
  attempt:BidAttempt|null=null; item:any;auction:any;params:any;auctionId='';itemId='';imageFailed=false;
  constructor(private route:ActivatedRoute,private service:AuctionService,public common:CommonService){}
  ngOnInit(){
    this.auctionId=this.route.snapshot.paramMap.get('auctionid')||'';this.itemId=this.route.snapshot.queryParamMap.get('itemid')||'';
    const org=this.route.snapshot.queryParamMap.get('organizationid')||'';
    this.params={organizationid:org,qrcode_id:this.route.snapshot.queryParamMap.get('qrcode_id')};
    this.attempt=readAttempt(attemptKey(org,this.auctionId,this.itemId));
    if(org&&this.auctionId&&this.itemId){
      this.service.getAuctionBidDetail(org,this.auctionId,this.itemId).subscribe({next:(item:any)=>{if(item?.auction_item_id===this.itemId)this.item=item;},error:()=>{}});
      this.service.getOrganizationAuction(org).subscribe({next:(rows:any)=>{this.auction=Array.isArray(rows)?rows.find((a:any)=>a.event_id===this.auctionId):null;},error:()=>{}});
    }
  }
  get closes(){return closingLabel(this.item,this.common.campaignData);}
  get image(){return this.item?.image_url||this.item?.image_uri;}
}
