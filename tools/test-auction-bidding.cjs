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


const h=load('src/app/pages/auction/bid-presentation.ts');
assert.equal(h.nextBid({current_price:850,increment_price:25}),875);
assert.equal(h.nextBid({current_price:851,increment_price:25}),875);
assert.equal(h.nextBid({current_price:0,increment_price:25,start_price:500}),25);
assert.equal(h.nextBid({current_price:1,increment_price:0}),1.01);
assert.equal(h.nextBid({}),null);
assert.ok(h.eligibleAmount({current_price:850,increment_price:25},875));
for(const amount of [850,876,-1,NaN,Infinity,'',875.001])assert.ok(!h.eligibleAmount({current_price:850,increment_price:25},amount));
assert.match(h.closingLabel({end_datetime:'2026-07-01T18:00:00'},{geo_info:{time_zone_name:'Pacific Standard Time'}}),/11:00 AM PDT/);
assert.match(h.closingLabel({end_datetime:'2026-01-01T18:00:00Z'},{geo_info:{time_zone_name:'America/Los_Angeles'}}),/10:00 AM PST/);
assert.match(h.closingLabel({end_datetime:'2026-01-01T18:00:00'},{}),/6:00 PM UTC/);
assert.equal(h.closingLabel({end_datetime:'0001-01-01T00:00:00'},{}),'');
assert.equal(h.maskedEmail('person@example.com'),'p***@example.com');
assert.notEqual(h.attemptKey('a','b','c'),h.attemptKey('b','a','c'));
assert.equal(h.rejectedResponse({code:500}),false);
assert.equal(h.rejectedResponse({code:400}),true);
console.log('PASS: backend increment boundaries, no-bid and missing-data cases, precision, DST/legacy UTC, privacy and result classification.');

const receipt={success:true,code:200,status:'success',data:{bid_status:'accepted',bid_id:'bid-1',auction_item_id:'item-1',bid_price:12}};
assert.equal(h.acceptedBidId(receipt,'item-1',12),'bid-1');
for(const response of [{success:true,code:200,status:'success'}, {...receipt,success:false}, {...receipt,code:500}, {...receipt,data:{...receipt.data,bid_id:''}}, {...receipt,data:{...receipt.data,bid_status:'pending'}}, {...receipt,data:{...receipt.data,bid_price:'12'}}])
 assert.equal(h.acceptedBidId(response,'item-1',12),null);
assert.equal(h.acceptedBidId(receipt,'other-item',12),null);
assert.equal(h.acceptedBidId(receipt,'item-1',13),null);
const storage=new Map();global.sessionStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
const accepted={at:Date.now(),amount:12,email:'p***@example.com',state:'accepted',bidId:'bid-1'};
assert.ok(h.saveAttempt('receipt',accepted));assert.deepEqual(h.readAttempt('receipt'),accepted);
h.saveAttempt('receipt',{...accepted,bidId:''});assert.equal(h.readAttempt('receipt'),null);
for(const state of ['pending','unknown']){h.saveAttempt('receipt',{...accepted,state,bidId:undefined});assert.equal(h.readAttempt('receipt').state,state);}
console.log('PASS: accepted receipt matching, legacy/invalid responses and session recovery.');
