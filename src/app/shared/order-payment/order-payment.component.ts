import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Subject, timer } from 'rxjs';
import { takeUntil, timeout } from 'rxjs/operators';
import { loadStripe, Stripe, StripeCardNumberElement, StripeCardExpiryElement, StripeCardCvcElement, StripePaymentRequestButtonElement, PaymentRequest } from '@stripe/stripe-js';
import { environment } from '../../../environments/environment';
import { PaymentOrder, cardProcessingFee, paymentPayload, paymentAttemptKey } from './order-payment.model';
import { OrderPaymentService } from './order-payment.service';

/** Native checkout shell; card data stays inside Stripe Elements. API contracts originate in Intake. */
@Component({selector:'app-order-payment', standalone:true, imports:[CommonModule,FormsModule],
 templateUrl:'./order-payment.component.html',styleUrls:['./order-payment.component.css']})
export class OrderPaymentComponent implements AfterViewInit, OnDestroy {
 @Input() order:PaymentOrder;
 @Output() paymentSubmitted=new EventEmitter<void>();
 @Output() confirmationPending=new EventEmitter<void>();
 confirmationDelayed=false;
 private confirmationStarted=false;
 @ViewChild('numberHost') numberHost:ElementRef<HTMLElement>;
 @ViewChild('expiryHost') expiryHost:ElementRef<HTMLElement>;
 @ViewChild('cvcHost') cvcHost:ElementRef<HTMLElement>;
 @ViewChild('walletHost') walletHost:ElementRef<HTMLElement>;
 name=''; zip=''; coverFees=true; futureUse=false; selectedCard=''; savedCards:any[]=[];
 loading=true; ready=false; busy=false; awaitingConfirmation=false; error=''; notice=''; walletAvailable=false;
 fees:any; private stripe:Stripe; private cardNumber:StripeCardNumberElement;
 private cardExpiry:StripeCardExpiryElement; private cardCvc:StripeCardCvcElement;
 private walletButton:StripePaymentRequestButtonElement; private walletRequest:PaymentRequest;
 private destroyed=false; private destroy$=new Subject<void>();
 private complete={number:false,expiry:false,cvc:false};
 private numberError=''; private expiryError=''; private cvcError='';
 get isFree(){return this.order?.amount===0;}
 get fee(){return cardProcessingFee(this.fees,this.order?.amount);}
 get total(){return Math.round((this.order.amount+(this.coverFees?this.fee:0))*100)/100;}
 get cardError(){return this.numberError || this.expiryError || this.cvcError;}
 constructor(private api:OrderPaymentService){}
 async ngAfterViewInit(){await this.initialize();}
 private async initialize(){
  this.loading=true;this.error='';
  try {
   if(!this.order?.id || !this.order.organizationId || !Number.isFinite(this.order.amount) || this.order.amount<0) throw new Error('This order could not be loaded. Please return to your order and try again.');
   try { if(sessionStorage.getItem(paymentAttemptKey(this.order.organizationId,this.order.id))){this.waitForConfirmation();this.error='A payment was already submitted for this order. We are checking its status before allowing another payment.';return;} } catch {}
   if(this.isFree){this.coverFees=false;this.ready=true;return;}
   // Fees are required before exposing a payable total. Never substitute guessed fees on an API error.
   const [fees,stripe]=await Promise.all([
    firstValueFrom(this.api.fees(this.order.organizationId,this.order.transactionType).pipe(timeout(20000),takeUntil(this.destroy$))),
    loadStripe(environment.stripePublishableKey)
   ]);
   if(this.destroyed)return;
   if(!fees || Array.isArray(fees)) throw new Error('Processing fees could not be loaded. Please reload this page.');
   if(!stripe)throw new Error('Secure card entry could not load. Please reload this page.');
   this.fees=fees;this.stripe=stripe;
   const elements=stripe.elements();
   const style={base:{fontSize:'16px',color:'#101348',fontFamily:'Arial, sans-serif','::placeholder':{color:'#758099'}},invalid:{color:'#b42318'}};
   this.cardNumber=elements.create('cardNumber',{showIcon:true,style});
   this.cardExpiry=elements.create('cardExpiry',{style});this.cardCvc=elements.create('cardCvc',{style});
   this.cardNumber.mount(this.numberHost.nativeElement);this.cardExpiry.mount(this.expiryHost.nativeElement);this.cardCvc.mount(this.cvcHost.nativeElement);
   this.cardNumber.on('change',e=>{this.complete.number=e.complete;this.numberError=e.error?.message || '';});
   this.cardExpiry.on('change',e=>{this.complete.expiry=e.complete;this.expiryError=e.error?.message || '';});
   this.cardCvc.on('change',e=>{this.complete.cvc=e.complete;this.cvcError=e.error?.message || '';});
   if(this.order.payerAccountId){
    try {
     const wallet=await firstValueFrom(this.api.wallet(this.order.payerAccountId).pipe(timeout(15000),takeUntil(this.destroy$)));
     if(this.destroyed)return;
     this.savedCards=(wallet?.charge_cards || []).filter((card:any)=>String(card.status_state).toLowerCase()==='ready' && card.card_id);
    } catch {if(this.destroyed)return;this.notice='Saved cards are unavailable. You can still pay with a new card.';}
   }
   this.ready=true;
   await this.initializeWallet();
  } catch(e:any){if(!this.destroyed)this.error=e instanceof Error && !('status' in e) ? e.message : 'Secure payment could not load. Please reload this page or use the payment recovery link.';}
  finally {if(!this.destroyed)this.loading=false;}
 }
 private async initializeWallet(){
  try {
   this.walletRequest=this.stripe.paymentRequest({country:'US',currency:'usd',total:{label:'Order total',amount:Math.round(this.total*100)},requestPayerName:true,requestPayerEmail:false});
   const available=await this.walletRequest.canMakePayment();if(this.destroyed)return;
   if(!available || !(available.applePay || available.googlePay))return;
   this.walletButton=this.stripe.elements().create('paymentRequestButton',{paymentRequest:this.walletRequest,style:{paymentRequestButton:{type:'default',theme:'dark',height:'44px'}}});
   this.walletButton.mount(this.walletHost.nativeElement);this.walletAvailable=true;
   this.walletRequest.on('paymentmethod',async event=>{
    if(this.busy || this.awaitingConfirmation || this.destroyed){event.complete('fail');return;}
    this.busy=true;this.error='';
    const payload=this.payload();payload.payment_source_id=event.paymentMethod.id;payload.payment_source_type='charge_card';payload.payer_name=event.payerName;
    payload.future_use=false;
    let completed=false;
    const finish=(result:'success'|'fail')=>{if(!completed){event.complete(result);completed=true;}};
    try{await this.send(payload,finish);finish('success');}catch(e){finish('fail');this.handleFailure(e);}finally{if(!this.destroyed)this.busy=false;}
   });
  } catch {this.walletAvailable=false;/* Card payment remains available when this browser/domain cannot use wallets. */}
 }
 updateFees(){
  if(this.busy || this.awaitingConfirmation)return;
  if(this.walletRequest)this.walletRequest.update({total:{label:'Order total',amount:Math.round(this.total*100)}});
 }
 private payload(){return paymentPayload(this.order,this.coverFees,this.fee);}
 async submit(){
  if(!this.ready || this.loading || this.busy || this.awaitingConfirmation || this.destroyed)return;
  this.error='';
  if(!this.isFree && !this.selectedCard){
   if(!this.name.trim()){this.error='Enter the name on your card.';return;}
   if(this.zip && !/^\d{5}(-\d{4})?$/.test(this.zip.trim())){this.error='Enter a valid ZIP code.';return;}
   if(!this.complete.number || !this.complete.expiry || !this.complete.cvc){this.error=this.cardError || 'Complete your card number, expiration date, and security code.';return;}
  }
  if(this.selectedCard && !this.savedCards.some(card=>card.card_id===this.selectedCard)){this.error='Select an available saved card.';return;}
  this.busy=true;
  try {
   const payload=this.payload();
   if(this.isFree){payload.payment_source_type='no_payment';}
   else if(this.selectedCard){payload.existing_payment_source=true;payload.payment_source_id=this.selectedCard;payload.payment_source_type='charge_card';}
   else {
    const result=await this.stripe.createPaymentMethod({type:'card',card:this.cardNumber,billing_details:{name:this.name.trim(),...(this.order.email?{email:this.order.email}:{}),...(this.zip.trim()?{address:{postal_code:this.zip.trim()}}:{})}});
    if(this.destroyed)return;
    if(result.error)throw new Error(result.error.message || 'Check your card details and try again.');
    payload.payment_source_id=result.paymentMethod.id;payload.payment_source_type='charge_card';payload.payer_name=this.name.trim();payload.payer_zip=this.zip.trim();payload.future_use=!!this.order.payerAccountId && this.futureUse;
   }
   await this.send(payload);
  } catch(e){this.handleFailure(e);}finally{if(!this.destroyed)this.busy=false;}
 }
 private async send(payload:any,finishWallet?:(result:'success'|'fail')=>void){
  // Continue the same payment intent after authentication; never recursively create new payments.
  for(let attempt=0;attempt<3;attempt++){
   if(this.destroyed)return;
   let response:any;
   try { sessionStorage.setItem(paymentAttemptKey(this.order.organizationId,this.order.id),'submitted'); } catch {}
   try{response=await firstValueFrom(this.api.pay(payload).pipe(timeout(45000),takeUntil(this.destroy$)));}
   catch {if(this.destroyed)return;this.waitForConfirmation();throw new Error('We could not confirm the payment result. Please wait while we check your order status. Do not submit another payment.');}
   if(this.destroyed)return;
   if(response?.status==='succeeded'){
    finishWallet?.('success');this.waitForConfirmation();this.paymentSubmitted.emit();return;
   }
   if(response?.status==='requires_action' && response.details?.payment_intent_client_secret && response.details?.payment_intent_id){
    finishWallet?.('success');
    const result=await this.stripe.handleCardAction(response.details.payment_intent_client_secret);
    if(this.destroyed)return;
    if(result.error){this.clearAttempt();throw new Error(result.error.message || 'Card authentication was not completed. Please try again.');}
    payload={...payload,payment_intent_id:response.details.payment_intent_id};continue;
   }
   if(['failed','declined','requires_payment_method','canceled'].includes(response?.status)){this.clearAttempt();throw new Error('Your payment was not completed. Check your payment method and try again.');}
   this.waitForConfirmation();throw new Error('Your payment is awaiting confirmation. We are checking your order status.');
  }
  this.waitForConfirmation();throw new Error('Authentication is awaiting confirmation. Please check your order status before trying another payment.');
 }
 private waitForConfirmation(){
  this.awaitingConfirmation=true;
  if(this.confirmationStarted)return;
  this.confirmationStarted=true;
  Promise.resolve().then(()=>{if(!this.destroyed)this.confirmationPending.emit();});
  timer(120000).pipe(takeUntil(this.destroy$)).subscribe(()=>{
   this.confirmationDelayed=true;
   this.error='Your order has not yet been confirmed. Do not submit another payment. Check your order status or contact support with order '+(this.order.number || this.order.id)+'. We will continue checking while this page is open.';
  });
 }
 private clearAttempt(){try{sessionStorage.removeItem(paymentAttemptKey(this.order.organizationId,this.order.id));}catch{}}
 private handleFailure(e:any){if(!this.destroyed)this.error=e instanceof Error ? e.message : 'Payment could not be completed. Please check your order status.';}
 ngOnDestroy(){this.destroyed=true;this.destroy$.next();this.destroy$.complete();this.cardNumber?.destroy();this.cardExpiry?.destroy();this.cardCvc?.destroy();this.walletButton?.destroy();}
}
