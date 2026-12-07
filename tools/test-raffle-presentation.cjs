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
  if(name==='@angular/core')return {Component:()=>x=>x,Input:()=>()=>{},ViewChild:()=>()=>{},Inject:()=>()=>{},PLATFORM_ID:'browser'};
  if(name.startsWith('@angular/'))return {};
  if(name==='rxjs'||name==='rxjs/operators')return require(name);
  if(name==='./channel-share.component')return {ChannelShareComponent:class{}};
  if(name.startsWith('.'))return load(path.posix.join(path.posix.dirname(file),name+'.ts'));
  throw Error(name);
 });return exports;
}
const folder='src/app/shared/channel-showcase/';
const h=load(folder+'raffle-presentation.ts');
const dates=load('src/app/pages/newui-components/new-ui-events/event-presentation.ts');
const zone=load('src/app/pages/newui-components/new-ui-events/event-listing-presentation.ts');
let checks=0;function check(name,fn){fn();checks++;console.log('PASS '+name);}
const bundle={bundle_id:'b1',name:'One entry',entries_per_bundle:1,price:10,available:true};
const raffle={event_id:'r1',open:true,event_datetime:'2099-05-01T18:00:00Z',drawing_datetime:'2099-06-01T18:00:00Z',price:25,raffle_bundles:[bundle]};
check('one and multiple eligible bundles use actual lowest package price',()=>{
 assert.equal(h.raffleStartingPrice(raffle),10);
 assert.equal(h.raffleStartingPrice({...raffle,raffle_bundles:[bundle,{...bundle,bundle_id:'b2',price:5}]}),5);
});
check('invalid and unavailable bundles leave individual tickets available',()=>{
 for(const bad of [{available:false},{price:null},{price:-1},{price:0},{price:1.001},{entries_per_bundle:0},{bundle_id:''},{name:''}]){
  const row={...raffle,raffle_bundles:[{...bundle,...bad}]};
  assert.deepEqual(h.eligibleRaffleBundles(row),[]);
  assert.equal(h.raffleStartingPrice(row),25);
  assert.equal(h.rafflePurchaseAvailable(row),true);
  assert.equal(h.raffleStartingPrice({...row,price:0}),null);
  assert.equal(h.rafflePurchaseAvailable({...row,price:0}),false);
 }
});
check('individual tickets and discounted bundles coexist',()=>{
 const row={...raffle,price:5,raffle_bundles:[{...bundle,name:'Ten tickets',entries_per_bundle:10,price:40}]};
 assert.equal(h.raffleStartingPrice(row),5);
 assert.equal(h.eligibleRaffleBundles(row)[0].price,40);
 assert.equal(h.raffleStartingPrice({...row,price:0}),40);
});
check('legacy single-entry raffles retain price without inventing unknown amounts',()=>{
 assert.equal(h.raffleStartingPrice({...raffle,raffle_bundles:[]}),25);
 for(const price of [null,undefined,'',-1])assert.equal(h.raffleStartingPrice({...raffle,raffle_bundles:[],price}),null);
});
check('closed, expired drawing and ended sales eligibility remain blocked',()=>{
 for(const override of [{open:false},{drawing_datetime:'2020-01-01T00:00:00Z'},{event_end_datetime:'2020-01-01T00:00:00Z'},{drawing_datetime:'invalid'}])assert.equal(h.rafflePurchaseAvailable({...raffle,...override}),false);
 assert.equal(h.rafflePurchaseAvailable({...raffle,event_end_datetime:'0001-01-01T00:00:00Z'}),true);
});
check('future drawing alone does not authorize purchase',()=>assert.equal(h.rafflePurchaseAvailable({...raffle,open:false}),false));
check('drawing dates sort chronologically with missing dates last',()=>{
 const rows=[{event_id:'2',drawing_datetime:'2099-06-01T19:00:00Z'},{event_id:'3'},{event_id:'1',drawing_datetime:'2099-06-01T18:00:00Z'}];
 assert.deepEqual(h.sortRaffles(rows).map(x=>x.event_id),['1','2','3']);assert.equal(rows[0].event_id,'2');
});
check('one, multiple and no public prizes are represented without fabrication',()=>{
 assert.equal(h.publicRafflePrizes([{name:'Trip'}]).length,1);assert.equal(h.publicRafflePrizes([{name:'Trip'},{name:'Bicycle'}]).length,2);
 for(const rows of [null,[],[{name:'  '}]])assert.equal(h.publicRafflePrizes(rows).length,0);
});
check('sponsorship requires eligible inventory and an existing package identity',()=>{
 const pkg={sponsorship_package_id:'s',available:true,quantity_available:2,quantity_remaining:1};assert.equal(h.eligibleRaffleSponsors([pkg]).length,1);
 for(const bad of [{available:false},{quantity_remaining:0},{quantity_remaining:3},{sponsorship_package_id:''}])assert.equal(h.eligibleRaffleSponsors([{...pkg,...bad}]).length,0);
});
check('organization timezone, Windows mapping and explicit UTC legacy fallback',()=>{
 assert.equal(zone.listingTimeZone({geo_info:{time_zone_name:'Pacific Standard Time'}}),'America/Los_Angeles');
 for(const z of [null,'','invalid'])assert.match(dates.formatEventDate('2027-06-26T18:30:00Z',zone.listingTimeZone({geo_info:{time_zone_name:z}}),'time'),/6:30 PM UTC/);
 assert.match(dates.formatEventDate('2027-06-26T18:30:00Z','America/Los_Angeles','time'),/11:30 AM PDT/);
});
check('DST transition and midnight conversion preserve instants',()=>{
 assert.match(dates.formatEventDate('2027-03-14T09:59:00Z','America/Los_Angeles','time'),/1:59 AM PST/);
 assert.match(dates.formatEventDate('2027-03-14T10:00:00Z','America/Los_Angeles','time'),/3:00 AM PDT/);
 assert.equal(dates.formatEventDate('2027-06-26T01:00:00Z','America/Los_Angeles','day'),'25');
});
const {ChannelShowcaseComponent}=load(folder+'channel-showcase.component.ts');
function component(){const calls=[];const service={getOrganizationRafflePrizes:(org,id)=>{calls.push([org,id]);return rx.of([{name:'Prize '+id}]);}};
 const c=new ChannelShowcaseComponent({}, {}, {}, service, {getAuctionDetail:()=>rx.of([])}, {campaignData:{}}, {}, {}, {}, {});c.organization='org';c.records=Array.from({length:10},(_,i)=>({...raffle,event_id:String(i),name:'Raffle '+i,location:{city:i%2?'Irvine':'Tustin'}}));c.selected=c.records[0];return {c,calls};}
check('prize previews load only visible records and are cached across filters',()=>{const {c,calls}=component();c.loadPrizePreviews();assert.equal(calls.length,7);c.loadPrizePreviews();assert.equal(calls.length,7);c.changePage(2);assert.equal(calls.length,10);c.ngOnDestroy();});
check('filtered pagination excludes featured and resets correctly',()=>{const {c}=component();assert.equal(c.results.length,9);c.changePage(2);assert.equal(c.resultStart,7);assert.equal(c.resultEnd,9);c.search='RAFFLE 9';c.filterChanged();assert.equal(c.resultStart,1);assert.equal(c.results.length,1);c.location='Tustin';c.filterChanged();assert.equal(c.results.length,0);c.reset();assert.equal(c.results.length,9);c.ngOnDestroy();});
check('Auction mode never requests raffle prizes',()=>{const {c,calls}=component();c.channel='auction';c.loadPrizePreviews();assert.equal(calls.length,0);assert.equal(c.results[0].event_id,'1');c.ngOnDestroy();});
check('raffle highlights use real data and omit missing values',()=>{
 const {c}=component();c.prizePreviews[c.selected.event_id]=[{name:'One'},{name:'Two'}];c.selected.campaign_name='Community care';
 assert.equal(c.highlights.length,4);assert.equal(c.highlights[0].label,'2 Prizes to Win');assert.match(c.highlights[2].label,/10.00/);
 c.prizePreviews={};c.selected={event_id:'empty',open:true};assert.equal(c.highlights.length,0);
 c.selected.campaign_name='Community care';assert.deepEqual(c.highlights,[{label:'Supporting Community care',icon:'bi-heart'}]);
 c.ngOnDestroy();
});
console.log(checks+' raffle presentation checks passed.');
