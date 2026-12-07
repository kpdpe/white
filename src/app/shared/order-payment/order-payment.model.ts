/** Payment contract ported from Intake development, with channel-specific order loading kept in the caller. */
export interface PaymentOrder {
 id:string; number:string; organizationId:string; amount:number; email:string;
 payerAccountId?:string; transactionType:number; qrCodeType:string;
 emailId?:string; actionId?:string; sponsorUsername?:string;
}
export function cardProcessingFee(config:any, amount:number):number {
 if (!Number.isFinite(amount) || amount <= 0) return 0;
 const positive=(value:any)=>Number.isFinite(Number(value)) ? Math.max(0,Number(value)) : 0;
 const card=config?.charge_card_fee, channel=config?.transaction_type_fee;
 const fee=amount*(positive(card?.per_transaction_percent)+positive(channel?.per_transaction_percent)+positive(channel?.per_transaction_markup_percent))/100
 +positive(card?.per_transaction_amount)+positive(channel?.per_transaction_amount)+positive(channel?.per_transaction_markup_amount);
 return Math.round((fee+Number.EPSILON)*100)/100;
}
export function paymentPayload(order:PaymentOrder, cover:boolean, fee:number):any {
 return {account_id:order.organizationId,transaction_type:order.transactionType,transaction_type_id:order.id,
 amount:order.amount,tip_amount:0,no_share_giving:false,allow_payer_cover_amount:cover && order.amount>0,
 payer_cover_amount:cover && order.amount>0 ? fee : 0,existing_payment_source:false,payment_source_id:'',future_use:false,
 payer_account_id:order.payerAccountId || '',key_values:[],qrcode_type:order.qrCodeType,qrcode_id:order.id,
 sponsor_username:order.sponsorUsername,action_id:order.actionId,email_id:order.emailId,payer_email:order.email,card:null};
}

export function paymentAttemptKey(organizationId:string,orderId:string):string { return 'order-payment:'+encodeURIComponent(organizationId)+':'+encodeURIComponent(orderId); }
