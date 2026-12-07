import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { firstValueFrom, forkJoin, Subscription, timeout } from 'rxjs';
import { AuctionService } from '../../../services/auction.service';
import { CommonService } from '../../../services/common.service';
import { AuthenticationService } from '../../../services/authentication.service';
import { AccountService } from '../../../services/account.service';
import { nextBid, eligibleAmount, bidAvailability, closingLabel, attemptKey, readAttempt, saveAttempt, maskedEmail, rejectedResponse, acceptedBidId } from '../bid-presentation';
@Component({selector:'app-openauction',templateUrl:'./openauction.component.html',styleUrls:['./openauction.component.css']})
export class OpenauctionComponent implements OnInit, OnDestroy {
  item:any; auction:any; bidForm:FormGroup; loading=true; submitting=false; locked=false; message=''; failed=false; imageFailed=false;
  organizationid=''; auctionId=''; itemId=''; params:any={}; key=''; private subscriptions=new Subscription(); private timer:any;
  status='Bidding unavailable';
  constructor(@Inject(PLATFORM_ID) private platformId: object, private route:ActivatedRoute,private router:Router,private service:AuctionService,public common:CommonService,
    fb:FormBuilder,private auth:AuthenticationService,private account:AccountService) {
    this.bidForm=fb.group({email:['',[Validators.required,Validators.email]], first_name:[''],last_name:[''],
      phone:['',control => !control.value || (/^\+?[\d\s().-]+$/.test(control.value) && String(control.value).replace(/\D/g,'').length>=7 && String(control.value).replace(/\D/g,'').length<=15) ? null : {phone:true}],bid_price:['',Validators.required]});
  }
  ngOnInit():void {
    this.subscriptions.add(this.route.paramMap.subscribe(()=>this.loadContext()));
    if(this.auth.isUserLoggedIn()) this.subscriptions.add(this.account.getUserProfile(this.auth.getAccount()).subscribe({next:(p:any)=>{
      for(const [field,value] of Object.entries({email:p?.email,first_name:p?.first_name,last_name:p?.last_name,phone:p?.phone_number}))
        if(!this.bidForm.get(field)?.dirty && typeof value==='string')this.bidForm.get(field)?.setValue(value.trim());
    },error:()=>{}}));
    if (isPlatformBrowser(this.platformId)) this.timer=setInterval(()=>{this.status=bidAvailability(this.item,this.auction);},1000);
  }
  private loadContext():void {
    this.params={organizationid:this.route.snapshot.queryParamMap.get('organizationid'),qrcode_id:this.route.snapshot.queryParamMap.get('qrcode_id')};
    this.organizationid=this.params.organizationid||'';this.auctionId=this.route.snapshot.paramMap.get('auctionid')||'';
    this.itemId=this.route.snapshot.paramMap.get('itemid')||this.route.snapshot.queryParamMap.get('itemid')||'';
    this.key=attemptKey(this.organizationid,this.auctionId,this.itemId);const previous=readAttempt(this.key);this.locked=!!previous && previous.state!=='accepted';
    if(this.locked)this.message='A previous bid request needs verification. Please check with the organizer before placing another bid.';
    void this.refresh();
  }
  async refresh():Promise<boolean> {
    this.loading=true;this.failed=false;
    try {
      if(!this.organizationid||!this.auctionId||!this.itemId)throw new Error('context');
      const [item,rows]:any=await firstValueFrom(forkJoin([
        this.service.getAuctionBidDetail(this.organizationid,this.auctionId,this.itemId),this.service.getOrganizationAuction(this.organizationid)
      ]).pipe(timeout(15000)));
      if(!item?.auction_item_id || item.auction_item_id!==this.itemId)throw new Error('item');
      this.item=item;this.auction=Array.isArray(rows)?rows.find((a:any)=>a.event_id===this.auctionId):null;
      this.status=bidAvailability(item,this.auction);return true;
    }catch {this.failed=true;this.status='Bidding unavailable';return false;}
    finally {this.loading=false;}
  }
  get minimum(){return nextBid(this.item);}
  get closes(){return closingLabel(this.item,this.common.campaignData);}
  get image(){return this.item?.image_url||this.item?.image_uri;}
  get invalidAmount(){return !eligibleAmount(this.item,this.bidForm.value.bid_price);}
  get open(){return this.status==='Bidding open'&&!this.failed;}
  error(field:string){const c=this.bidForm.get(field);return c?.touched&&c.invalid;}
  async submit():Promise<void> {
    if(this.submitting||this.locked||this.loading)return;
    this.bidForm.markAllAsTouched();if(this.bidForm.invalid||this.invalidAmount)return;
    this.submitting=true;this.message='';
    const amount=Number(this.bidForm.value.bid_price);
    if(!await this.refresh()||!this.open||!eligibleAmount(this.item,amount)){
      this.message='Bidding information changed or could not be verified. Review the current minimum and availability before trying again.';this.submitting=false;return;
    }
    const contact={...this.bidForm.value};delete contact.bid_price;
    for(const key of Object.keys(contact))contact[key]=String(contact[key]||'').trim();
    const attempt={at:Date.now(),amount,email:maskedEmail(contact.email),state:'pending' as const};
    if(!saveAttempt(this.key,attempt)){this.message='Your browser cannot preserve this bid attempt. Enable session storage before bidding.';this.submitting=false;return;}
    this.locked=true;
    try {
      const response:any=await firstValueFrom(this.service.postAuctionItem(this.organizationid,this.auctionId,this.itemId,{contact_info:contact,bid_price:amount}).pipe(timeout(30000)));
      if(rejectedResponse(response)){this.reject();return;}
      const bidId=acceptedBidId(response,this.itemId,amount);
      const acknowledged=response?.success===true && Number(response?.code)===200 && String(response?.status).toLowerCase()==='success';
      saveAttempt(this.key,{...attempt,state:bidId?'accepted':acknowledged?'pending':'unknown',...(bidId?{bidId}:{})});
      this.locked=!bidId;
      await this.router.navigate(['/auction/success',this.auctionId],{queryParams:{...this.params,itemid:this.itemId}});
    }catch(error:any){
      if(rejectedResponse({code:error?.status})){this.reject();return;}
      saveAttempt(this.key,{...attempt,state:'unknown'});
      this.message='We could not confirm the result. Do not submit another bid. Contact the organizer to verify this attempt.';
    }finally {this.submitting=false;}
  }
  private reject(){try{sessionStorage.removeItem(this.key);}catch{}this.locked=false;this.message='The bid was not accepted. Review the amount and auction availability, then try again.';void this.refresh();}
  ngOnDestroy(){this.subscriptions.unsubscribe();clearInterval(this.timer);}
}
