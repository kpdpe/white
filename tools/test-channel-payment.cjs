const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('assert/strict');
const out={};const storage=new Map();
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/app/shared/order-payment/channel-payment.component.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,experimentalDecorators:true}}).outputText,{exports:out,require:name=>name==='@angular/core'?{Component:()=>()=>{},ViewChild:()=>()=>{},Inject:()=>()=>{}}:name.endsWith('order-payment.model')?{paymentAttemptKey:(org,id)=>org+id}:{},sessionStorage:{getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)},console});
for(const channel of ['raffle','store','class','auction']){
 const c=Object.create(out.ChannelPaymentComponent.prototype);let destination;
 Object.assign(c,{channel,id:'order',organizationId:'org',config:out.channelPaymentConfig[channel],params:{organizationid:'org'},poll:{unsubscribe(){}},router:{navigate:r=>destination=r}});
 c.accept({owner_id:'org',order:{status_state:'ordered',total_amount:30}});assert.equal(c.order.amount,30);
 c.accept({owner_id:'org',order:{status_state:'ordered',total_amount:31}});assert.equal(c.order,null);assert.match(c.message,/total changed/);
 c.accept({owner_id:'org',order:{status_state:'paid',total_amount:30}});assert.equal(destination[0],c.config.confirm);assert.equal(destination[1],'order');
 c.order=null;c.accept({owner_id:'org',order:{status_state:'ordered',total_amount:-1}});assert.equal(c.order,null);
}
console.log('PASS: verified paid confirmation routes, changed totals and invalid amount protection for four channels.');

const source=fs.readFileSync('src/app/shared/order-payment/channel-payment.component.ts','utf8');assert.ok(source.includes("'/store/order/'+id+'/info'"));assert.ok(source.includes("'/classes/orders/'+id+'/info'"));console.log('PASS: Store and Class use Intake payment-info endpoints.');

const store=Object.create(out.ChannelPaymentComponent.prototype);
Object.assign(store,{channel:'store',id:'internal-uuid',organizationId:'org',config:out.channelPaymentConfig.store,params:{},poll:{unsubscribe(){}}});
store.accept({owner_id:'org',order:{status_state:'ordered',total_amount:60,storefront_order_number:'STORE12345'}});
assert.equal(store.order.number,'STORE12345');
assert.equal(store.order.id,'internal-uuid');
console.log('PASS: store header uses store order number while payment identity retains UUID.');
