const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), ts=require('typescript');
const rx=require('rxjs');
const root=path.resolve(__dirname,'..');
const cache=new Map();
function load(file){
 if(cache.has(file))return cache.get(file);
 const exports={};cache.set(file,exports);
 const code=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true}}).outputText;
 new Function('exports','require',code)(exports,name=>{
  if(name==='@angular/core')return {Component:()=>x=>x,Input:()=>()=>{}};
  if(name.startsWith('@angular/'))return {};
  if(name==='rxjs'||name==='rxjs/operators')return require(name);
  if(name==='./channel-share.component')return {ChannelShareComponent:class{}};
  if(name.startsWith('.'))return load(path.posix.join(path.posix.dirname(file),name+'.ts'));
  throw Error(name);
 });return exports;
}

const out=load('src/app/shared/order-payment/order-summary.component.ts');
const map=out.summaryItems;
let items=map({signup_items:[{class:{name:'Yoga'},active_class_date:'2026-11-10T18:30:00Z',quantity:2,price:4}]},'class');assert.equal(items[0].name,'Yoga');assert.equal(items[0].total,8);assert.ok(items[0].date);
items=map({purchased_items:[],order:{order_items:[{name:'Tote',quantity:2,price:25,amount:45,attribute_fields:[{key:'Color',value:'Blue'}]}]}},'store');assert.equal(items[0].total,45);assert.equal(items[0].attributes[0].value,'Blue');
items=map({purchased_items:[{ticket_event:{name:'Gala'},ticket_type:{name:'Adult',price:10},quantity:2}],order:{sponsorship_purchase:{package_name:'Gold',quantity:1,unit_price:100,base_amount:100}}},'event');assert.equal(items.length,2);assert.equal(items[0].total,20);
items=map({order:{event_tickets:[{bundle_id:'b1',bundle_name:'Ten tickets',bundle_price:20,bundle_quantity:1,quantity:10,price:20,line_total:20}]}},'raffle');assert.equal(items[0].quantity,1);assert.equal(items[0].total,20);
assert.equal(map({order:{sponsorship_purchase:{package_name:'Auction sponsor',quantity:1,unit_price:50,base_amount:50}}},'auction')[0].total,50);
assert.equal(map({},'class').length,0);assert.equal(map({order:{order_items:[{name:'Unknown'}]}},'store')[0].total,null);
console.log('PASS: five channel mappings, class dates, store attributes/authoritative total, mixed sponsorships, raffle bundles, missing data.');

items=map({order:{event_tickets:[{event_id:'r',prize_id:'p',event:{name:'Raffle',drawing_datetime:'2026-11-12T18:00:00Z'},bundle_id:'b',bundle_name:'Five',bundle_quantity:2,bundle_price:20,entries_per_bundle:5,quantity:10,price:4,line_total:40}]}},'raffle',{'r:p':{name:'Prize'}},{});
assert.equal(items[0].name,'Prize');assert.equal(items[0].price,20);assert.equal(items[0].quantity,2);assert.equal(items[0].entries,10);assert.equal(items[0].total,40);assert.match(items[0].drawing,/UTC/);
console.log('PASS raffle prize identity, bundle unit price vs per-entry price, entry counts and UTC drawing dates.');
assert.equal(map({order:{order_items:[{name:'Saved raffle item',quantity:2,price:5}]}},'raffle')[0].name,'Saved raffle item');
