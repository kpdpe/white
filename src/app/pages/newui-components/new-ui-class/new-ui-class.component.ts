import { descriptionPreview } from '../../../shared/channel-detail/description-preview';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../../environments/environment';
import { Component, Inject, PLATFORM_ID, OnDestroy, OnInit } from '@angular/core';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, combineLatest, from, interval, of } from 'rxjs';
import { catchError, mergeMap, takeUntil, timeout, tap } from 'rxjs/operators';
import { ClassService } from '../../../services/class.service';
import { CommonService } from '../../../services/common.service';
import { eventText, formatEventDate, validEventDate } from '../new-ui-events/event-presentation';
import { classTimeZone, classRecurring, classSummary, classDuration, classPrice, scheduleInstants, nextClassSession, sessionAvailability } from './class-listing-presentation';

interface ClassPresentation { recurring:boolean; summary:string; duration:number|null; price:number|null; sessions:string[]; next:string|null; state:string; availability:any; availabilityKey?:string; rejectedSessions?:number; status:string; register:boolean; seats:number|null; }
@Component({selector:'app-new-ui-class',templateUrl:'./new-ui-class.component.html',styleUrls: ['../../../shared/channel-showcase/public-tile-header.css', './new-ui-class.component.css', '../../../shared/public-featured/public-featured.css', '../../../shared/channel-detail/channel-detail-layout.css', '../../../shared/channel-showcase/showcase-detail-alignment.css']})
export class NewUiClassComponent implements OnInit,OnDestroy {
 get highlights() {
  const vm=this.info[this.class?.class_id];
  if(!vm)return [];
  const items: {label:string;icon:string}[]=[];
  if(vm.duration)items.push({label:vm.duration+' minutes',icon:'bi-clock'});
  const location=this.text(this.class?.location?.city)||this.text(this.class?.location_name);
  if(location)items.push({label:location,icon:'bi-geo-alt'});
  if(vm.state==='loaded')items.push({label:vm.status,icon:'bi-calendar-check'});
  return items;
 }
 get registrationHeading() {
  const vm=this.info[this.class?.class_id];
  if(vm?.status==='Next session full')return 'Class Full';
  if(vm?.state==='loaded' && !vm.next)return 'No upcoming sessions';
  return vm?.status || 'Registration unavailable';
 }
 get registrationMessage() {
  return this.info[this.class?.class_id]?.status==='Next session full'
   ? 'All available spots for the next session are currently filled.'
   : 'Registration is currently unavailable for this class.';
 }

 classList:any[]=[];class:any;info:Record<string,ClassPresentation>={};query:any={};organization='';loading=false;error='';search='';location='';scheduleFilter='';availabilityFilter='';page=1;readonly pageSize=3;embedded=false;expanded=false;details=false;video:SafeResourceUrl|null=null;imageFailures=new Set<string>();
 private destroyed=new Subject<void>();private reloaded=new Subject<void>();private revision=0;
 readonly previewDescription=descriptionPreview;
 readonly text=eventText;
 constructor(@Inject(PLATFORM_ID) private platformId: object, private route:ActivatedRoute,private router:Router,private classes:ClassService,public common:CommonService,private title:Title,private meta:Meta,private sanitizer:DomSanitizer){}
 ngOnInit(){
  combineLatest([this.route.queryParams,this.route.params]).pipe(takeUntil(this.destroyed)).subscribe(([query,params])=>{
   const org=eventText(query.organizationid),changed=org!==this.organization;this.query=query;this.embedded=query.embedded==='1';this.organization=org;
   if(changed||!this.classList.length)this.load(params.classid);else this.select(params.classid);
  });
  // Recurring refresh work must not prevent server rendering from becoming stable.
  if (isPlatformBrowser(this.platformId)) {
    interval(60000).pipe(takeUntil(this.destroyed)).subscribe(() => {
      for (const record of this.classList) this.refresh(record);
      this.loadVisibleAvailability();
    });
  }
 }
 load(id?:string){
  const rev=++this.revision;this.reloaded.next();this.classList=[];this.class=null;this.info={};this.imageFailures.clear();this.error='';this.page=1;this.search='';this.location='';this.scheduleFilter='';this.availabilityFilter='';
  if(!this.organization){this.loading=false;this.error='Open Classes from your organization’s link.';return;}
  this.loading=true;
  this.classes.getOrganizationClasses(this.organization).pipe(timeout(20000),takeUntil(this.reloaded),takeUntil(this.destroyed)).subscribe({next:rows=>{
   if(rev!==this.revision)return;this.loading=false;
   this.classList=(Array.isArray(rows)?rows:[]).filter(row=>row?.class_id&&row.display===true);
   for(const record of this.classList)this.info[record.class_id]={recurring:classRecurring(record),summary:classSummary(record),duration:classDuration(record),price:classPrice(record),sessions:[],next:null,state:'loading',availability:null,status:'Loading schedule…',register:false,seats:null};
   this.select(id);this.loadSchedules(this.classList,rev);
  },error:()=>{if(rev===this.revision){this.loading=false;this.error='Classes could not be loaded. Please try again.';}}});
 }
 select(id?:string){
  const record=this.classList.find(row=>row.class_id===id)||this.classList[0];if(!record)return;
  if(this.class?.class_id!==record.class_id){this.class=record;this.expanded=false;this.details=false;this.video=null;this.page=1;this.title.setTitle(record.name||'Classes & Workshops');this.updateMetadata(record);this.common.setClassNavigationLinkData(true,['/class',record.class_id],this.query);this.common.showNavigationLink();}
  // Preserve existing first-record featured selection and canonical public route.
  if(id!==record.class_id)this.router.navigate(['/class',record.class_id],{queryParams:this.query,replaceUrl:true});
  this.loadVisibleAvailability();
 }
 loadSchedules(records:any[],rev=this.revision){
  // The existing endpoint delegates to iCal.NET. No client recurrence expansion or API per occurrence.
  from(records).pipe(mergeMap(record=>{
   const modern=!!eventText(record.schedule?.recurrence_rule);
   const fromDate=modern?new Date().toISOString():validEventDate(record.start_date);
   if(!record.schedule || !fromDate || (!modern && Number(record.schedule.count)>500)){this.info[record.class_id].state='unavailable';this.refresh(record);return of(null);}
   const body={account_id:this.organization,owner_account_id:this.organization,class_id:record.class_id,start_date:fromDate};
   return this.classes.getSchedule(this.organization,record.class_id,body).pipe(timeout(15000),tap(response=>{
    if(rev!==this.revision)return;const vm=this.info[record.class_id];vm.sessions=scheduleInstants(record,response);vm.state='loaded';this.refresh(record);this.loadVisibleAvailability();
   }),catchError(()=>{if(rev===this.revision){this.info[record.class_id].state='error';this.refresh(record);}return of(null);}));
  },3),takeUntil(this.reloaded),takeUntil(this.destroyed)).subscribe();
 }
 refresh(record:any){
  const vm=this.info[record.class_id];if(!vm)return;
  vm.next=nextClassSession(vm.sessions);
  Object.assign(vm,sessionAvailability(record,vm.next,vm.availability));
  if(vm.state==='unavailable')vm.next=null;
  if(vm.state!=='loaded'){vm.register=false;vm.seats=null;vm.status=vm.state==='loading'?'Loading schedule…':'Schedule unavailable';}
 }
 loadVisibleAvailability(){
  for(const record of [this.class,...this.cards].filter(Boolean)){
   const vm=this.info[record.class_id];if(!vm?.next || vm.state!=='loaded' || record.open!==true || vm.status==='Registration closed' || vm.availabilityKey===vm.next)continue;
   const rev=this.revision,next=vm.next;vm.availabilityKey=next;
   const body={account_id:this.organization,owner_account_id:this.organization,class_id:record.class_id,signup_classes:[{account_id:this.organization,class_id:record.class_id,class_date:next,quantity:1,recurring:vm.recurring,repeat_count:record.schedule?.count||0}]};
   this.classes.getAvailability(this.organization,record.class_id,body).pipe(timeout(15000),takeUntil(this.reloaded),takeUntil(this.destroyed)).subscribe({next:rows=>{if(rev===this.revision && vm.next===next){vm.availability=rows;this.refresh(record);
     if(vm.status==='Next session unavailable'){
      vm.sessions=vm.sessions.filter(value=>value.slice(0,10)!==next.slice(0,10));vm.rejectedSessions=(vm.rejectedSessions||0)+1;
      if(vm.rejectedSessions>=3)vm.state='unavailable';
      this.refresh(record);this.loadVisibleAvailability();
     }}},error:()=>{if(rev===this.revision){vm.availability=null;this.refresh(record);}}});
  }
 }
 retrySchedule(record:any){const vm=this.info[record.class_id];vm.state='loading';vm.status='Loading schedule…';this.loadSchedules([record]);}
 get results(){const term=this.search.trim().toLowerCase();return this.classList.filter(record=>{
  const vm=this.info[record.class_id];return record.class_id!==this.class?.class_id && (!term||[record.name,record.description,record.location_name].map(value=>this.description({description:value})).join(' ').toLowerCase().includes(term)) && (!this.location||eventText(record.location?.city)===this.location) && (!this.scheduleFilter||(this.scheduleFilter==='recurring')===vm.recurring) && (!this.availabilityFilter || (this.availabilityFilter==='upcoming'?!!vm.next:!vm.next&&vm.state==='loaded'));
 }).sort((a,b)=>{const x=Date.parse(this.info[a.class_id].next||'')||Infinity,y=Date.parse(this.info[b.class_id].next||'')||Infinity;return (x===y?0:x<y?-1:1)||String(a.class_id).localeCompare(String(b.class_id),'en',{numeric:true});});}
 get pages(){return Math.max(1,Math.ceil(this.results.length/this.pageSize));}
 get cards(){return this.results.slice((Math.min(this.page,this.pages)-1)*this.pageSize,Math.min(this.page,this.pages)*this.pageSize);}
 get resultStart(){return this.results.length?(Math.min(this.page,this.pages)-1)*this.pageSize+1:0;}
 get resultEnd(){return Math.min(Math.min(this.page,this.pages)*this.pageSize,this.results.length);}
 get locations(){return Array.from(new Set(this.classList.map(record=>eventText(record.location?.city)).filter(Boolean))).sort();}
 filterChanged(){this.page=1;this.loadVisibleAvailability();}
 changePage(page:number){this.page=Math.max(1,Math.min(page,this.pages));this.loadVisibleAvailability();}
 reset(){this.search='';this.location='';this.scheduleFilter='';this.availabilityFilter='';this.filterChanged();}
 updateMetadata(record:any){
  const description=this.description(record).slice(0,160),image=eventText(record.image_url);
  const url=environment.domain_url+'/class/'+encodeURIComponent(record.class_id)+'?'+new URLSearchParams(this.query).toString();
  this.meta.updateTag({name:'description',content:description});
  for(const [property,content] of Object.entries({'og:title':record.name||'Classes & Workshops','og:description':description,'og:image':image,'og:url':url,'og:type':'website'}))this.meta.updateTag({property,content});
  for(const [name,content] of Object.entries({'twitter:card':'summary_large_image','twitter:title':record.name||'Classes & Workshops','twitter:description':description,'twitter:image':image}))this.meta.updateTag({name,content});
 }
 description(record:any){return eventText(record?.description).replace(/<br\s*\/?\s*>|<\/p>|<\/div>/gi,'\n').replace(/<[^>]*>/g,'');}
 date(value:any,record:any){return validEventDate(value)?formatEventDate(value,classTimeZone(record,this.common.campaignData),'date')+' · '+formatEventDate(value,classTimeZone(record,this.common.campaignData),'time'):'';}
 place(record:any){return [eventText(record.location_name),...[record.location?.city,record.location?.state].map(eventText)].filter(Boolean).join(' · ');}
 showVideo(){if(this.video){this.video=null;return;}this.video=this.common.getTrustedVideoURL(this.class.video_url);}
 ngOnDestroy(){this.revision++;this.reloaded.next();this.reloaded.complete();this.destroyed.next();this.destroyed.complete();}
}
