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
  if(name==='@angular/core')return {Component:()=>x=>x,Input:()=>()=>{},Inject:()=>()=>{}};
  if(name.startsWith('@angular/'))return {};
  if(name==='rxjs'||name==='rxjs/operators')return require(name);
  if(name==='./channel-share.component')return {ChannelShareComponent:class{}};
  if(name.startsWith('.'))return load(path.posix.join(path.posix.dirname(file),name+'.ts'));
  throw Error(name);
 });return exports;
}


const h=load('src/app/pages/newui-components/new-ui-class/class-listing-presentation.ts');
const date=load('src/app/pages/newui-components/new-ui-events/event-presentation.ts');
const now=Date.parse('2026-10-17T12:00:00Z');
const one={class_id:'c1',display:true,open:true,start_date:'2026-10-18T00:00:00Z',class_start_time:'2000-01-01T16:00:00Z',class_end_time:'2000-01-01T17:30:00Z',price:25,schedule:{frequency:'onetime'}};
const series={...one,schedule:{frequency:'weekly',recurrence_rule:'FREQ=WEEKLY;BYDAY=SU',time_zone:'America/Los_Angeles'}};
let checks=0;function check(name,fn){fn();checks++;console.log('PASS '+name);}
check('one-time date container combines only the actual UTC clock',()=>assert.equal(h.oneTimeInstant(one),'2026-10-18T16:00:00.000Z'));
check('past and started sessions never appear upcoming',()=>{const sessions=h.scheduleInstants(one,{schedule:['2026-10-18T00:00:00Z']});assert.equal(h.nextClassSession(sessions,now),sessions[0]);assert.equal(h.nextClassSession(sessions,Date.parse('2026-10-18T16:00:00Z')),null);});
for(const [name,rule] of [['daily','FREQ=DAILY'],['weekly','FREQ=WEEKLY;BYDAY=SU'],['monthly','FREQ=MONTHLY;BYDAY=SA;BYSETPOS=1'],['custom','FREQ=YEARLY;BYMONTH=3;BYDAY=MO'],['COUNT','FREQ=DAILY;COUNT=2'],['UNTIL','FREQ=WEEKLY;UNTIL=20261030T000000Z']])check(name+' recurrence consumes backend occurrences without regenerating',()=>{const record={...series,schedule:{...series.schedule,recurrence_rule:rule}};const input=['2026-10-18T16:00:00Z','2026-10-25T16:00:00Z'];assert.equal(h.scheduleInstants(record,{schedule:input}).length,2);assert.equal(h.nextClassSession(h.scheduleInstants(record,{schedule:[]}),now),null);assert.equal(h.classSummary(record),'Custom schedule');});
check('excluded/canceled dates absent from API stay absent; added dates remain',()=>{const values=['2026-10-18T16:00:00Z','2026-10-20T16:00:00Z'];assert.deepEqual(h.scheduleInstants(series,{schedule:values}),values.map(v=>new Date(v).toISOString()));});
check('schedule is bounded, deduplicated, sorted and rejects malformed response',()=>{assert.equal(h.scheduleInstants(series,{schedule:['bad','2026-10-25T16:00:00Z','2026-10-18T16:00:00Z','2026-10-25T16:00:00Z']}).length,2);assert.throws(()=>h.scheduleInstants(series,{}));assert.ok(h.scheduleInstants(series,{schedule:Array(600).fill('2026-10-18T16:00:00Z')}).length<=500);});
check('class end date bounds occurrences inclusively without changing stored schedules',()=>assert.equal(h.scheduleInstants({...series,end_date:'2026-10-20T00:00:00Z'},{schedule:['2026-10-18T16:00:00Z','2026-10-25T16:00:00Z']}).length,1));
check('UTC occurrences retain local wall clock across DST',()=>{const z=h.classTimeZone(series,{});assert.match(date.formatEventDate('2026-10-25T23:00:00Z',z,'time'),/4:00 PM PDT/);assert.match(date.formatEventDate('2026-11-01T00:00:00Z',z,'time'),/5:00 PM PDT/);assert.match(date.formatEventDate('2026-11-01T00:00:00Z','UTC','time'),/UTC/);assert.match(date.formatEventDate('2026-11-09T00:00:00Z',z,'time'),/4:00 PM PST/);});
check('class zone wins; invalid class zone uses organization, then UTC',()=>{assert.equal(h.classTimeZone(series,{geo_info:{time_zone_name:'UTC'}}),'America/Los_Angeles');for(const value of ['',null,'bad',' '])assert.equal(h.classTimeZone({...one,schedule:{time_zone:value}},{geo_info:{time_zone_name:'Eastern Standard Time'}}),'America/New_York');assert.equal(h.classTimeZone(one,{}),'UTC');});
check('legacy summary uses structured fields; complex monthly stays custom',()=>{assert.equal(h.classSummary(one),'One-time session');assert.equal(h.classSummary({...one,schedule:{frequency:'daily',interval:2}}),'Every 2 days');assert.match(h.classSummary({...one,schedule:{frequency:'weekly',by_day:['Wednesday'],interval:1}}),/Wednesday/);assert.equal(h.classSummary({...one,schedule:{frequency:'monthly',by_month_day:[5]}}),'Custom schedule');});
check('duration uses explicit clocks, never assumed one hour',()=>{assert.equal(h.classDuration(one),90);assert.equal(h.classDuration({...one,class_end_time:null}),null);assert.equal(h.classDuration({...one,class_end_time:'2000-01-01T12:00:00Z'}),null);});
check('free paid missing and malformed prices',()=>{assert.equal(h.classPrice({...one,price:0}),0);assert.equal(h.classPrice(one),25);for(const price of [null,undefined,'',true,-1])assert.equal(h.classPrice({...one,price}),null);});
const next='2026-10-18T16:00:00.000Z', capacity={class_id:'c1',class_date_time:'2026-10-18T00:00:00Z',available_capacity:3,status_state:'Created'};
check('capacity uses exact UTC session date, not class-wide maximum',()=>{assert.equal(h.sessionAvailability({...one,max_capacity:100},next,[capacity]).seats,3);assert.equal(h.sessionAvailability(one,next,[{...capacity,class_date_time:'2026-10-19T00:00:00Z'}]).register,false);});
check('full session does not advertise registration',()=>assert.equal(h.sessionAvailability(one,next,[{...capacity,available_capacity:0}]).status,'Next session full'));
check('closed canceled and missing availability fail safely',()=>{assert.equal(h.sessionAvailability({...one,open:false},next,[capacity]).register,false);assert.equal(h.sessionAvailability(one,next,[{...capacity,status_state:'Canceled'}]).register,false);assert.equal(h.sessionAvailability(one,next,[]).register,false);assert.equal(h.sessionAvailability(one,null,[capacity]).status,'No upcoming sessions');});

const {NewUiClassComponent}=load('src/app/pages/newui-components/new-ui-class/new-ui-class.component.ts');
function component(service){const c=new NewUiClassComponent("server",{}, {navigate:()=>Promise.resolve(true)},service,{setClassNavigationLinkData(){},showNavigationLink(){},campaignData:{}},{setTitle(){}},{updateTag(){}},{});c.organization='org';return c;}
const records=Array.from({length:8},(_,i)=>({...series,class_id:'c'+i,name:'Class '+i,location:{city:i%2?'A':'B'}}));
check('component caches schedules, excludes featured, resets pagination and filters',()=>{let schedules=0;const service={getOrganizationClasses:()=>rx.of(records),getSchedule:()=>{schedules++;return rx.of({schedule:['2099-06-01T16:00:00Z']});},getAvailability:(org,id,body)=>rx.of([{class_id:id,class_date_time:body.signup_classes[0].class_date,available_capacity:2}])};const c=component(service);c.load('c0');assert.equal(c.class.class_id,'c0');assert.equal(c.results.length,7);assert.equal(c.info.c0.register,true);assert.equal(schedules,8);c.changePage(2);assert.equal(c.resultStart,4);c.search='Class 7';c.filterChanged();assert.equal(c.results.length,1);assert.equal(c.page,1);assert.equal(schedules,8);c.ngOnDestroy();});
check('canceled next occurrence is skipped using actual session status',()=>{let requests=0;const service={getOrganizationClasses:()=>rx.of([records[0]]),getSchedule:()=>rx.of({schedule:['2099-06-01T16:00:00Z','2099-06-08T16:00:00Z']}),getAvailability:(org,id,body)=>{requests++;return rx.of([{class_id:id,class_date_time:body.signup_classes[0].class_date,available_capacity:2,status_state:requests===1?'Canceled':'Created'}]);}};const c=component(service);c.load('c0');assert.match(c.info.c0.next,/2099-06-08/);assert.equal(c.info.c0.sessions.length,1);assert.equal(c.info.c0.register,true);c.ngOnDestroy();});
check('cancellation lookahead is bounded and never invents eligibility',()=>{let calls=0;const service={getOrganizationClasses:()=>rx.of([records[0]]),getSchedule:()=>rx.of({schedule:[1,2,3,4,5].map(n=>'2099-06-0'+n+'T16:00:00Z')}),getAvailability:(org,id,body)=>{calls++;return rx.of([{class_id:id,class_date_time:body.signup_classes[0].class_date,available_capacity:2,status_state:'Canceled'}]);}};const c=component(service);c.load('c0');assert.equal(calls,3);assert.equal(c.info.c0.register,false);assert.equal(c.info.c0.next,null);c.ngOnDestroy();});
check('schedule failures do not advertise registration; retry recovers',()=>{let failing=true;const service={getOrganizationClasses:()=>rx.of([records[0]]),getSchedule:()=>failing?rx.throwError(()=>Error('offline')):rx.of({schedule:['2099-06-01T16:00:00Z']}),getAvailability:(org,id,body)=>rx.of([{class_id:id,class_date_time:body.signup_classes[0].class_date,available_capacity:1}])};const c=component(service);c.load('c0');assert.equal(c.info.c0.state,'error');assert.equal(c.info.c0.register,false);failing=false;c.retrySchedule(records[0]);assert.equal(c.info.c0.register,true);c.ngOnDestroy();});
check('schedule concurrency limited to three and stale tenant requests canceled',()=>{const pending=[];const service={getOrganizationClasses:()=>rx.of(records),getSchedule:()=>{const subject=new rx.Subject();pending.push(subject);return subject;},getAvailability:()=>rx.of([])};const c=component(service);c.load('c0');assert.equal(pending.length,3);c.organization='other';c.load('c1');assert.equal(pending.length,6);pending[0].next({schedule:['2099-06-01T16:00:00Z']});assert.equal(c.info.c0.state,'loading');assert.equal(c.class.class_id,'c1');c.ngOnDestroy();});
check('class highlights omit unknown data and preserve full status',()=>{const c=component({});c.class={class_id:'c'};c.info.c={state:'loading'};assert.deepEqual(c.highlights,[]);c.info.c={state:'loaded',duration:30,status:'Next session full',next:'2099-01-01T00:00:00Z'};c.class.location={city:'Lake Forest'};assert.equal(c.highlights.length,3);assert.equal(c.registrationHeading,'Class Full');c.ngOnDestroy();});
console.log(checks+' class presentation checks passed.');

