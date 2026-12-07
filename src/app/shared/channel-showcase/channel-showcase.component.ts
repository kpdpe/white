import { BalancedDescriptionComponent } from '../channel-detail/balanced-description.component';
import { descriptionPreview } from '../channel-detail/description-preview';
import { ChannelDetailLayoutComponent } from '../channel-detail/channel-detail-layout.component';
import { ChannelActionPanelComponent } from '../channel-detail/channel-action-panel.component';
import { ChannelHighlightsComponent } from '../channel-detail/channel-highlights.component';
import { auctionClosing, auctionStatus, publicAuctionItems, auctionItemStatus, auctionMoney, publicCurrentBid, sortAuctions } from './auction-presentation';
import { listingTimeZone, listingTicketAvailable } from '../../pages/newui-components/new-ui-events/event-listing-presentation';
import { raffleStartingPrice, rafflePurchaseAvailable, raffleTicketStatus, sortRaffles, eligibleRaffleSponsors, publicRafflePrizes } from './raffle-presentation';
import { EventService } from '../../services/event.service';
import { Component, Inject, Input, OnInit, OnDestroy, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl, Title, Meta } from '@angular/platform-browser';
import { Subject, combineLatest, of, interval } from 'rxjs';
import { catchError, switchMap, takeUntil, timeout } from 'rxjs/operators';
import { RaffleService } from '../../services/raffle.service';
import { AuctionService } from '../../services/auction.service';
import { CommonService } from '../../services/common.service';
import { SqlService } from '../../services/sql.service';
import { ChannelShareComponent } from './channel-share.component';
import { eventText, eventLocation, formatEventDate, validEventDate } from '../../pages/newui-components/new-ui-events/event-presentation';
import { channelRecords, matchingPackages, packagesSoldOut, channelEnded, filteredChannelRecords } from './channel-showcase.helpers';
@Component({selector:'app-channel-showcase',standalone:true,imports:[BalancedDescriptionComponent,ChannelDetailLayoutComponent,ChannelActionPanelComponent,ChannelHighlightsComponent,CommonModule,FormsModule,RouterModule,ChannelShareComponent],templateUrl:'./channel-showcase.component.html',styleUrls: ['./public-tile-header.css', './channel-showcase.component.css', '../public-featured/public-featured.css', '../channel-detail/channel-detail-layout.css', './showcase-detail-alignment.css']})
export class ChannelShowcaseComponent implements OnInit,OnDestroy {
 @Input() channel:'raffle'|'auction'='raffle';
 admissionAvailable=false;
 auctionItems:Record<string,any[]>={}; auctionItemStates:Record<string,string>={}; auctionBids:Record<string,any>={}; auctionFilter='';
 auctionNow=Date.now();
 readonly auctionStatus=(record:any)=>auctionStatus(record,this.auctionNow);readonly auctionClosing=auctionClosing;readonly itemStatus=(item:any,record:any)=>auctionItemStatus(item,record,this.auctionNow);readonly money=auctionMoney;readonly currentBid=publicCurrentBid;
 get featuredItems(){return (this.auctionItems[this.selected?.event_id]||[]).filter(item=>!['Ended','Canceled','Unavailable'].includes(this.itemStatus(item,this.selected))).slice(0,3);}
 auctionItemRoute(item:any){return ['/auction/'+(item.silent===true?'silentauction':'itembidnow')+'/auction',this.selected.event_id];}
 auctionItemQuery(item:any){return {...this.query,itemid:item.auction_item_id};}
 auctionCanBrowse(record:any){return ['Live Auction','Upcoming'].includes(this.auctionStatus(record));}
 auctionAction(record:any){return this.auctionStatus(record)==='Live Auction' && (this.auctionItems[record.event_id]||[]).some(item=>this.itemStatus(item,record)==='Bidding open')?'Browse & Bid':'Browse Items';}

 records:any[]=[];selected:any;packages:any[]=[];query:any={};organization='';loading=false;error='';search='';location='';page=1;expanded=false;details=false;embedded=false;video:SafeResourceUrl|null=null;
 winners:any[]=[];purchases:any[]=[];detailsLoading=false;detailsError='';
 private destroyed=new Subject<void>();private selectionChanged=new Subject<void>();private revision=0;
 prizePreviews:Record<string,any[]>={}; prizeStates:Record<string,string>={}; imageFailures=new Set<string>();
 readonly startingPrice=raffleStartingPrice;readonly canBuy=rafflePurchaseAvailable;readonly ticketStatus=raffleTicketStatus;
 readonly previewDescription=descriptionPreview;
 readonly text=eventText;readonly place=eventLocation;readonly ended=channelEnded;
 constructor(private events:EventService,private route:ActivatedRoute,private router:Router,private raffles:RaffleService,private auctions:AuctionService,public common:CommonService,private sql:SqlService,private sanitizer:DomSanitizer,private title:Title,private meta:Meta,@Inject(PLATFORM_ID) private platformId:Object){}
 get admissionQuery(){return {...this.query,admission_channel:'auction'};} 
 get highlights() {
  if (this.channel === 'auction') {
   const items: {label:string;icon:string}[]=[];
   const id=this.selected?.event_id;
   if(this.auctionItemStates[id]==='loaded' && this.auctionItems[id]?.length)items.push({label:this.auctionItems[id].length+' Public '+(this.auctionItems[id].length===1?'Item':'Items'),icon:'bi-hammer'});
   const closing=this.datePart(this.auctionClosing(this.selected),'date');
   if(closing)items.push({label:'Closes '+closing,icon:'bi-calendar-event'});
   const status=this.auctionStatus(this.selected);
   if(status!=='Unavailable')items.push({label:status,icon:'bi-broadcast'});
   return items;
  }
  const items: {label:string;icon:string}[]=[];
  const prizes=this.prizePreviews[this.selected?.event_id] || [];
  if(prizes.length)items.push({label:prizes.length+' '+(prizes.length===1?'Prize':'Prizes')+' to Win',icon:'bi-gift'});
  const drawing=this.datePart(this.selected?.drawing_datetime,'date');
  if(drawing)items.push({label:'Drawing '+drawing,icon:'bi-calendar-event'});
  const price=this.startingPrice(this.selected);
  if(price!==null)items.push({label:'Tickets from '+new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(price),icon:'bi-ticket-perforated'});
  const cause=this.text(this.selected?.campaign_name);
  if(cause)items.push({label:'Supporting '+cause,icon:'bi-heart'});
  return items;
 }
 get label(){return this.channel==='raffle'?'Raffle':'Auction';}
 get plural(){return this.channel==='raffle'?'Raffles':'Auctions';}
 get results(){const rows=filteredChannelRecords(this.records,this.selected,this.search,this.location);return this.channel==='raffle'?sortRaffles(rows):sortAuctions(rows.filter(row=>!this.auctionFilter || auctionStatus(row)===this.auctionFilter));}
 get pages(){return Math.max(1,Math.ceil(this.results.length/6));}
 get cards(){return this.results.slice((Math.min(this.page,this.pages)-1)*6,Math.min(this.page,this.pages)*6);}
 get locations(){return Array.from(new Set(this.records.map(r=>eventText(r.location?.city)).filter(Boolean))).sort();}
 datePart(value:any,part:'date'|'time'){return validEventDate(value)?formatEventDate(value,listingTimeZone(this.common.campaignData),part):'';}
 date(value:any){const zone=listingTimeZone(this.common.campaignData);return validEventDate(value)?formatEventDate(value,zone,'date')+' · '+formatEventDate(value,zone,'time'):'';}
 sponsorPackages(record:any){const packages=matchingPackages(this.packages,record,this.channel);return this.channel==='raffle'?eligibleRaffleSponsors(packages):packages.filter(pkg=>pkg.available===true && Number(pkg.quantity_remaining ?? pkg.quantity_available)>0);}
 soldOut(record:any){return packagesSoldOut(this.sponsorPackages(record));}
 action(record:any){return this.channel==='raffle'?['/raffle',record.event_id,'detail']:['/auction/auctionitems',record.event_id];}
 get description(){return eventText(this.selected?.description).replace(/<br\s*\/?\s*>|<\/p>|<\/div>/gi,'\n').replace(/<[^>]*>/g,'');}
 get preview(){return this.expanded?this.description:descriptionPreview(this.description,200);}
 ngOnInit(){
  // A recurring server-side timer prevents Angular Universal from becoming stable.
  if(this.channel==='auction' && isPlatformBrowser(this.platformId))interval(30000).pipe(takeUntil(this.destroyed)).subscribe(()=>this.auctionNow=Date.now());
  combineLatest([this.route.queryParams,this.route.params]).pipe(takeUntil(this.destroyed)).subscribe(([query,params])=>{
  const org=String(query.organizationid||'');const changed=org!==this.organization;this.query=query;this.embedded=query.embedded==='1';this.organization=org;
  const id=params[this.channel==='raffle'?'raffleid':'auctionid'];
  if(changed || !this.records.length)this.load(id);else this.select(id);
 });}
 load(id?:string){
  const rev=++this.revision;this.selectionChanged.next();this.records=[];this.selected=null;this.packages=[];this.error='';this.search='';this.location='';this.page=1;this.prizePreviews={};this.prizeStates={};this.auctionNow=Date.now();this.imageFailures.clear();this.auctionItems={};this.auctionItemStates={};this.auctionBids={};this.auctionFilter='';
  if(!this.organization){this.loading=false;this.error='Open this page from your organization’s fundraising link.';return;}
  this.loading=true;
  const source=this.channel==='raffle'?this.raffles.getOrganizationRaffles(this.organization):this.auctions.getOrganizationAuction(this.organization);
  source.pipe(timeout(20000),takeUntil(this.destroyed)).subscribe({next:rows=>{if(rev!==this.revision)return;this.records=channelRecords(rows);this.loading=false;this.select(id);},error:()=>{if(rev===this.revision){this.loading=false;this.error='We could not load '+this.plural.toLowerCase()+'. Please try again.';}}});
  this.common.getOrganizationSponsorshipPackages(this.organization).pipe(timeout(15000),takeUntil(this.destroyed)).subscribe({next:rows=>{if(rev===this.revision)this.packages=Array.isArray(rows)?rows:[];},error:()=>{}});
 }
 select(id?:string){
  const item=this.records.find(r=>r.event_id===id)||this.records[0];if(!item || item.event_id===this.selected?.event_id)return;
  this.selectionChanged.next();this.admissionAvailable=false;this.selected=item;this.expanded=false;this.details=false;this.video=null;this.winners=[];this.purchases=[];this.page=1;
  this.title.setTitle(item.name||this.plural);this.meta.updateTag({name:'description',content:eventText(item.description).replace(/<[^>]*>/g,'').slice(0,200)});
  if(this.channel==='raffle')this.common.setRaffleNavigationLinkData(true,['/raffle',item.event_id],this.query);else this.common.setAuctionNavigationLinkData(true,['/auction',item.event_id],this.query);
  if(this.channel==='auction')this.events.getOrganizationEventTicketTypes(item.event_id).pipe(timeout(15000),takeUntil(this.selectionChanged),takeUntil(this.destroyed)).subscribe({next:rows=>this.admissionAvailable=Array.isArray(rows)&&rows.some(t=>listingTicketAvailable(t)),error:()=>{this.admissionAvailable=false;}});
  this.loadPrizePreviews();
  this.common.showNavigationLink();
  if(this.query.emailid && this.query.actionid)this.common.updateActionTracking(this.organization,this.query.emailid,this.query.actionid,this.label+'-Dashboard').pipe(takeUntil(this.destroyed)).subscribe({error:()=>{}});
 }
 async loadDetails(){
  this.details=!this.details;if(!this.details || this.channel!=='raffle')return;
  const id=this.selected.event_id,org=this.organization;this.detailsLoading=true;this.detailsError='';
  this.raffles.getRaffleWinners(org,id).pipe(timeout(15000),takeUntil(this.selectionChanged),takeUntil(this.destroyed)).subscribe({next:r=>this.winners=Array.isArray(r)?r:[],error:()=>this.detailsError='Some raffle details could not be loaded. Please try again.'});
  try{const escape=(s:string)=>s.replace(/'/g,"''");const result:any=await this.sql.getQueryResultAsync({sql_statement:"SELECT * FROM vwraffletransactions where ( EventId = '"+escape(id)+"' ) and OrganizationId = '"+escape(org)+"' order by TransactionDate desc offset 0 rows limit 5",data_source:'postgres'});if(this.selected?.event_id===id && this.organization===org)this.purchases=result?.data_set||[];}catch{if(this.selected?.event_id===id)this.detailsError='Recent purchases could not be loaded. Please try again.';}finally{if(this.selected?.event_id===id)this.detailsLoading=false;}
 }
 showVideo(){
  if(this.video){this.video=null;return;}try{const u=new URL(this.selected.video_url);let embed='';if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)){const id=u.searchParams.get('v') || u.pathname.split('/').pop();if(/^[\w-]{11}$/.test(id||''))embed='https://www.youtube-nocookie.com/embed/'+id;}else if(u.hostname==='youtu.be' && /^[\w-]{11}$/.test(u.pathname.slice(1)))embed='https://www.youtube-nocookie.com/embed/'+u.pathname.slice(1);else if(['vimeo.com','www.vimeo.com'].includes(u.hostname) && /^\/\d+$/.test(u.pathname))embed='https://player.vimeo.com/video'+u.pathname;if(embed)this.video=this.sanitizer.bypassSecurityTrustResourceUrl(embed);else if(u.protocol==='https:')window.open(u.href,'_blank','noopener,noreferrer');}catch{}
 }
 loadAuctionPreviews(){
  if(this.channel!=='auction')return;
  const rev=this.revision,org=this.organization;
  for(const record of [this.selected,...this.cards].filter(Boolean)){
   const id=record.event_id;if(this.auctionItemStates[id]){if(id===this.selected?.event_id)this.loadAuctionBids();continue;}
   this.auctionItemStates[id]='loading';
   this.auctions.getAuctionDetail(org,id).pipe(timeout(15000),takeUntil(this.destroyed)).subscribe({
    next:rows=>{if(rev!==this.revision)return;this.auctionItems[id]=publicAuctionItems(rows);this.auctionItemStates[id]='loaded';if(id===this.selected?.event_id)this.loadAuctionBids();},
    error:()=>{if(rev===this.revision)this.auctionItemStates[id]='error';}
   });
  }
 }
 loadAuctionBids(){
  const rev=this.revision,id=this.selected?.event_id;
  for(const item of this.featuredItems){
   const key=id+':'+item.auction_item_id;if(item.silent===true || this.auctionBids[key])continue;
   this.auctionBids[key]={};
   this.auctions.getAuctionItemBids(this.organization,id,item.auction_item_id).pipe(timeout(15000),takeUntil(this.destroyed)).subscribe({next:summary=>{if(rev===this.revision)this.auctionBids[key]=summary||{};},error:()=>{}});
  }
 }
 retryAuctionItems(){delete this.auctionItemStates[this.selected.event_id];this.loadAuctionPreviews();}
 loadPrizePreviews(){
  this.loadAuctionPreviews();
  if(this.channel!=='raffle')return;
  const rev=this.revision,org=this.organization;
  for(const record of [this.selected,...this.cards].filter(Boolean)){
   const id=record.event_id;if(this.prizeStates[id])continue;this.prizeStates[id]='loading';
   this.raffles.getOrganizationRafflePrizes(org,id).pipe(timeout(15000),takeUntil(this.destroyed)).subscribe({
    next:rows=>{if(rev===this.revision){this.prizePreviews[id]=publicRafflePrizes(rows);this.prizeStates[id]='loaded';}},
    error:()=>{if(rev===this.revision)this.prizeStates[id]='error';}
   });
  }
 }
 filterChanged(){this.page=1;this.loadPrizePreviews();}
 changePage(page:number){this.page=Math.max(1,Math.min(page,this.pages));this.loadPrizePreviews();}
 get resultStart(){return this.results.length?(Math.min(this.page,this.pages)-1)*6+1:0;}
 get resultEnd(){return Math.min(Math.min(this.page,this.pages)*6,this.results.length);}
 reset(){this.search='';this.location='';this.auctionFilter='';this.page=1;this.loadPrizePreviews();}
 ngOnDestroy(){this.revision++;this.selected=null;this.destroyed.next();this.destroyed.complete();this.selectionChanged.next();this.selectionChanged.complete();}
}


