import { isPlatformBrowser } from '@angular/common';
import { PurchaseProgressComponent } from './purchase-progress.component';
import { ChannelBannerIdentityComponent } from '../../components/channel-banner-identity/channel-banner-identity.component';
import { OrderSummaryComponent } from './order-summary.component';
import { Component, OnInit, OnDestroy, ViewChild, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { timer, of, Subscription } from 'rxjs';
import { exhaustMap, catchError, timeout } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { CommonService } from '../../services/common.service';
import { OrderPaymentComponent } from './order-payment.component';
import { PaymentOrder, paymentAttemptKey } from './order-payment.model';

export const channelPaymentConfig:any = {
 raffle:{title:'Raffle',type:5002,qr:'raffle',cart:'/raffle/order/checkout',confirm:'/raffle/confirm/order'},
 store:{title:'Store',type:3001,qr:'store',cart:'/shop/store/checkout',confirm:'/shop/store-order'},
 class:{title:'Class',type:11000,qr:'class',cart:'/class/classticket/checkout',confirm:'/class/classsignup'},
 auction:{title:'Auction sponsorship',type:5001,qr:'ticket',cart:'/auction/auctioncheckout',confirm:'/auction/sponsorship-order'}
};
@Component({selector:'app-channel-payment',standalone:true,imports:[PurchaseProgressComponent,ChannelBannerIdentityComponent,CommonModule,RouterModule,OrderPaymentComponent,OrderSummaryComponent],templateUrl:'./channel-payment.component.html',styleUrls:['../../pages/newui-components/new-ui-raffle/raffle-main.component.css','./channel-payment.component.css','./secure-checkout.css']})
export class ChannelPaymentComponent implements OnInit,OnDestroy {
 @ViewChild(OrderPaymentComponent) nativePayment?:OrderPaymentComponent;
 channel=''; id=''; organizationId=''; config:any; params:any; order:PaymentOrder|null=null; details:any; message='Loading your order…'; recoveryUrl=''; pending=false; status=''; private poll?:Subscription;
 constructor(@Inject(PLATFORM_ID) private platformId: object, private route:ActivatedRoute,private router:Router,private http:HttpClient,public common:CommonService){}
 ngOnInit(){
  this.channel=this.route.snapshot.paramMap.get('channel') || '';this.id=this.route.snapshot.paramMap.get('orderid') || '';this.params={...this.route.snapshot.queryParams};this.organizationId=this.params.organizationid;this.config=channelPaymentConfig[this.channel];
  if(!this.config || !this.organizationId || !this.id){this.message='This payment link is incomplete.';return;}
  const org=encodeURIComponent(this.organizationId),id=encodeURIComponent(this.id);
  const endpoint=this.channel==='store'?'/store/order/'+id+'/info':this.channel==='auction'?'/ticket/event/order/'+id:this.channel==='class'?'/organization/'+org+'/classes/orders/'+id+'/info':'/organization/'+org+'/raffles/orders/'+id;
  const url=new URL(this.channel==='auction'?'event':this.channel,environment.paymentIntakeUrl);
  url.search=new URLSearchParams({...this.params,type:this.channel==='auction'?'event':this.channel,[this.channel==='class'?'signuporderid':'orderid']:this.id}).toString();this.recoveryUrl=url.href;
  if (isPlatformBrowser(this.platformId)) this.poll=timer(0,5000).pipe(exhaustMap(()=>this.http.get<any>(environment.baseUrl.replace(/\/$/,'')+endpoint).pipe(timeout(15000),catchError(()=>of(null))))).subscribe(response=>this.accept(response));
 }
 private accept(response:any){
  if(!response){this.order=null;this.message='Unable to verify your order. We will keep checking before allowing payment.';return;}
  const raw=response.order;
  if(!raw){this.order=null;this.message='Order details are unavailable. Please contact support.';return;}
  const owner=response.owner_id || raw.organization_id || raw.account_id;
  if((owner && owner!==this.organizationId) || (['store','auction'].includes(this.channel) && !owner)){this.order=null;this.message='The order does not match this organization.';return;}
  const orderId=raw.storefront_order_id || raw.signup_order_id || raw.ticket_order_id || raw.order_id;
  if(orderId && orderId!==this.id){this.order=null;this.message='The order could not be verified.';return;}
  this.details=response;this.loadRafflePrizes();this.status=String(raw.status_state || '').trim().toLowerCase();
  if(this.status==='paid'){
   this.poll?.unsubscribe();try{sessionStorage.removeItem(paymentAttemptKey(this.organizationId,this.id));sessionStorage.removeItem('channel-cart:'+this.channel+':'+this.id);}catch{}
   this.router.navigate([this.config.confirm,this.id],{queryParams:this.params});return;
  }
  this.message='Payment status: '+(this.status || 'unknown');
  const amount=Number(raw.total_amount);
  if(!['ordered','failed'].includes(this.status) || raw.total_amount==null || !Number.isFinite(amount) || amount<0){this.order=null;this.message+=' — payment is unavailable until the order is verified.';return;}
  if(this.order && this.order.amount!==amount){this.order=null;this.poll?.unsubscribe();this.message='The order total changed. Reload to review the updated amount.';return;}
  if(!this.order)this.order={id:this.id,number:(this.channel === 'store' ? raw.storefront_order_number : raw.order_number) || raw.order_number || this.id,organizationId:this.organizationId,amount,email:raw.email || raw.contact_info?.email || '',payerAccountId:raw.payer_account_id,transactionType:this.config.type,qrCodeType:this.config.qr,emailId:this.params.emailid,actionId:this.params.actionid,sponsorUsername:this.params.sponsor};
 }
 rafflePrizes:Record<string,any>={}; private prizeRequests=new Set<string>(); private prizeSubscriptions=new Subscription();
 get prizeSpecific():boolean{return this.channel==='raffle'&&this.items.some(item=>!!item.prize_id);}
 private loadRafflePrizes():void {
  if(this.channel!=='raffle')return;
  for(const item of this.details?.order?.event_tickets||[]){
   if(!item.prize_id||!item.event_id||this.prizeRequests.has(item.event_id))continue;
   this.prizeRequests.add(item.event_id);
   this.prizeSubscriptions.add(this.http.get<any>(environment.baseUrl.replace(/\/$/,'')+'/organization/'+encodeURIComponent(this.organizationId)+'/raffles/'+encodeURIComponent(item.event_id)+'/prizes').subscribe({next:rows=>{
    for(const prize of Array.isArray(rows)?rows:[])this.rafflePrizes[item.event_id+':'+prize.raffle_prize_id]=prize;
   },error:()=>{}}));
  }
 }
 get canEdit(){try{return !!this.order && !!this.nativePayment?.ready && !this.nativePayment.busy && !this.nativePayment.awaitingConfirmation && !this.pending && !sessionStorage.getItem(paymentAttemptKey(this.organizationId,this.id)) && !!sessionStorage.getItem('channel-cart:'+this.channel+':'+this.id);}catch{return false;}}
 editCart(){if(!this.canEdit)return;try{const cart=JSON.parse(sessionStorage.getItem('channel-cart:'+this.channel+':'+this.id));if(cart?.organization_id!==this.organizationId)return;this.common.addToCart(cart,this.channel);this.router.navigate([this.config.cart],{queryParams:this.params});}catch{this.message='Your cart could not be restored. Please contact support.';}}
 get items():any[]{const d=this.details,o=d?.order;return o?.event_tickets || d?.purchased_items || o?.order_items || d?.order_items || [];}
 itemName(item:any){return item.name || item.storefront_item?.name || item.ticket_type?.name || item.event?.name || item.class?.name || 'Order item';}
 get sponsor(){return this.details?.order?.sponsorship_purchase;}
 ngOnDestroy(){this.poll?.unsubscribe();this.prizeSubscriptions.unsubscribe();}
}
