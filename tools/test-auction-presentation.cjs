const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), ts=require('typescript');
const rx=require('rxjs');
const root=path.resolve(__dirname,'..');
const cache=new Map();
const auctionTicks=new rx.Subject();let intervalSubscriptions=0;
function load(file){
 if(cache.has(file))return cache.get(file);
 const exports={};cache.set(file,exports);
 const code=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true}}).outputText;
 new Function('exports','require',code)(exports,name=>{
  if(name==='@angular/core')return {Component:()=>x=>x,Input:()=>()=>{},ViewChild:()=>()=>{},Inject:()=>()=>{},PLATFORM_ID:'platformId'};
  if(name==='@angular/common')return {isPlatformBrowser:id=>id==='browser'};
  if(name.startsWith('@angular/'))return {};
  if(name==='rxjs')return {...rx,interval:()=>{intervalSubscriptions++;return auctionTicks;}};
  if(name==='rxjs/operators')return require(name);
  if(name==='./channel-share.component')return {ChannelShareComponent:class{}};
  if(name.startsWith('.'))return load(path.posix.join(path.posix.dirname(file),name+'.ts'));
  throw Error(name);
 });return exports;
}

const h=load('src/app/shared/channel-showcase/auction-presentation.ts');
const zone=load('src/app/pages/newui-components/new-ui-events/event-listing-presentation.ts');
const date=load('src/app/pages/newui-components/new-ui-events/event-presentation.ts');
const channel=load('src/app/shared/channel-showcase/channel-showcase.helpers.ts');
const now=Date.parse('2026-10-17T12:00:00Z');
const auction={event_id:'a1',name:'Auction',open:true,status_state:'Open',event_datetime:'2026-01-01T00:00:00Z',drawing_datetime:'2099-01-01T00:00:00Z'};
const item={auction_item_id:'i1',name:'Trip',start_price:100,status_state:'Open'};
let checks=0;function check(name,fn){fn();checks++;console.log('PASS '+name);}
check('live status derives from existing open state',()=>assert.equal(h.auctionStatus(auction,now),'Live Auction'));
check('future start is upcoming',()=>assert.equal(h.auctionStatus({...auction,event_datetime:'2098-01-01T00:00:00Z'},now),'Upcoming'));
check('ended and canceled cannot advertise bidding',()=>{for(const status_state of ['Closed','Completed','Canceled','Cancelled'])assert.notEqual(h.auctionStatus({...auction,status_state},now),'Live Auction');assert.equal(h.auctionStatus({...auction,drawing_datetime:'2020-01-01T00:00:00Z'},now),'Ended');});
check('unknown states fail closed',()=>assert.equal(h.auctionStatus({...auction,status_state:'Draft'},now),'Unavailable'));
check('closing soon has no invented threshold',()=>assert.equal(h.auctionStatus({...auction,drawing_datetime:'2026-10-17T12:01:00Z'},now),'Live Auction'));
check('public item filtering excludes drafts/private/canceled/closed and malformed records',()=>assert.deepEqual(h.publicAuctionItems([item,...['Draft','Hidden','Canceled','Closed'].map(status_state=>({...item,status_state})),{},null]),[item]));
check('zero one and many items are preserved without samples',()=>{assert.equal(h.publicAuctionItems(null).length,0);assert.equal(h.publicAuctionItems([item]).length,1);assert.equal(h.publicAuctionItems([item,{...item,auction_item_id:'i2'}]).length,2);});
check('item ordering is deterministic and immutable',()=>{const rows=[{...item,auction_item_id:'i10'},{...item,auction_item_id:'i2'}];assert.equal(h.publicAuctionItems(rows)[0].auction_item_id,'i2');assert.equal(rows[0].auction_item_id,'i10');});
check('item-specific start and end are respected',()=>{assert.equal(h.auctionItemStatus({...item,start_datetime:'2099-01-01T00:00:00Z'},auction,now),'Upcoming');assert.equal(h.auctionItemStatus({...item,end_datetime:'2020-01-01T00:00:00Z'},auction,now),'Ended');assert.equal(h.auctionItemStatus(item,auction,now),'Bidding open');});
check('parent closure overrides open item',()=>assert.equal(h.auctionItemStatus(item,{...auction,open:false},now),'Unavailable'));
check('current bid uses actual nonzero bid count and public summary',()=>{assert.equal(h.publicCurrentBid(item,{total_bids:2,highest_bid_amount:125}),125);assert.equal(h.publicCurrentBid(item,{total_bids:0,highest_bid_amount:100}),null);assert.equal(h.publicCurrentBid(item,null),null);});
check('silent bids stay private even if summary supplied',()=>assert.equal(h.publicCurrentBid({...item,silent:true},{total_bids:2,highest_bid_amount:125}),null));
check('reserve and buy-now values are never promoted to bids',()=>assert.equal(h.publicCurrentBid({...item,reserve_price:500,buy_now_price:1000,current_price:100},{}),null));
check('missing invalid negative prices omitted; actual zero retained',()=>{for(const value of [null,undefined,'',-1,'bad'])assert.equal(h.auctionMoney(value),null);assert.equal(h.auctionMoney(0),0);});
check('organization and Windows timezones plus legacy invalid fallback',()=>{assert.equal(zone.listingTimeZone({geo_info:{time_zone_name:'Pacific Standard Time'}}),'America/Los_Angeles');for(const value of [null,'','  ','Invalid/Zone'])assert.equal(zone.listingTimeZone({geo_info:{time_zone_name:value}}),'UTC');});
check('DST preserves UTC instants',()=>{assert.match(date.formatEventDate('2027-03-14T09:59:00Z','America/Los_Angeles','time'),/1:59 AM PST/);assert.match(date.formatEventDate('2027-03-14T10:00:00Z','America/Los_Angeles','time'),/3:00 AM PDT/);});
check('sort compares instants with missing values last',()=>assert.deepEqual(h.sortAuctions([{...auction,event_id:'late',drawing_datetime:'2099-03-01T00:00:00Z'},{...auction,event_id:'early',drawing_datetime:'2099-02-01T00:00:00Z'}]).map(x=>x.event_id),['early','late']));
check('closed records stay outside existing public discovery scope',()=>assert.equal(channel.channelRecords([{...auction,open:false},{...auction,drawing_datetime:'2020-01-01T00:00:00Z'}],now).length,0));
const {ChannelShowcaseComponent}=load('src/app/shared/channel-showcase/channel-showcase.component.ts');
check('server render does not start a recurring auction timer',()=>{
 const c=new ChannelShowcaseComponent({}, {queryParams:rx.of({}),params:rx.of({})}, {}, {}, {}, {}, {}, {}, {}, {}, 'server');
 c.channel='auction';const before=intervalSubscriptions;c.ngOnInit();
 assert.equal(intervalSubscriptions,before);assert.equal(c.loading,false);c.ngOnDestroy();
});
check('browser auction clock refreshes and stops on component destruction',()=>{
 const c=new ChannelShowcaseComponent({}, {queryParams:rx.of({}),params:rx.of({})}, {}, {}, {}, {}, {}, {}, {}, {}, 'browser');
 c.channel='auction';const before=intervalSubscriptions;c.ngOnInit();assert.equal(intervalSubscriptions,before+1);
 c.auctionNow=0;auctionTicks.next();assert.ok(c.auctionNow>0);
 c.ngOnDestroy();c.auctionNow=0;auctionTicks.next();assert.equal(c.auctionNow,0);
});
check('raffle does not start an auction clock',()=>{
 const c=new ChannelShowcaseComponent({}, {queryParams:rx.of({}),params:rx.of({})}, {}, {}, {}, {}, {}, {}, {}, {}, 'browser');
 const before=intervalSubscriptions;c.ngOnInit();assert.equal(intervalSubscriptions,before);c.ngOnDestroy();
});
check('visible items cached, only three open bid summaries, no raffle requests',()=>{
 const requests=[],bids=[];const service={getAuctionDetail:(org,id)=>{requests.push(id);return rx.of([1,2,3,4].map(i=>({...item,auction_item_id:'i'+i})));},getAuctionItemBids:(org,id,item)=>{bids.push(item);return rx.of({total_bids:0});}};
 const c=new ChannelShowcaseComponent({}, {}, {}, {getOrganizationRafflePrizes:()=>{throw Error('raffle called');}}, service,{campaignData:{}},{},{},{},{});c.channel='auction';c.organization='org';c.records=Array.from({length:10},(_,i)=>({...auction,event_id:'a'+i}));c.selected=c.records[0];c.loadPrizePreviews();assert.equal(requests.length,7);assert.equal(bids.length,3);c.loadPrizePreviews();assert.equal(requests.length,7);c.changePage(2);assert.equal(requests.length,10);c.search='nothing';c.filterChanged();assert.equal(c.results.length,0);assert.equal(c.resultStart,0);c.reset();assert.equal(c.results.length,9);assert.match(c.auctionItemRoute({...item,silent:true})[0],/silentauction/);c.ngOnDestroy();
});
console.log(checks+' auction checks passed.');
