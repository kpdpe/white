import { eventText, validEventDate } from '../new-ui-events/event-presentation';
import { listingTimeZone } from '../new-ui-events/event-listing-presentation';
import { EVENT_WINDOWS_ZONES } from '../new-ui-events/event-windows-zones';

export function classTimeZone(record:any, profile:any):string {
 const configured=eventText(record?.schedule?.time_zone), zone=EVENT_WINDOWS_ZONES[configured]||configured;
 if(zone){try{new Intl.DateTimeFormat('en-US',{timeZone:zone});return zone;}catch{}}
 return listingTimeZone(profile);
}
export function classRecurring(record:any):boolean {return !!eventText(record?.schedule?.recurrence_rule) || (!!eventText(record?.schedule?.frequency) && record.schedule.frequency.toLowerCase()!=='onetime');}
export function classSummary(record:any):string {
 const s=record?.schedule;
 if(!s)return 'Schedule details unavailable';
 if(eventText(s.recurrence_rule))return 'Custom schedule'; // Do not approximate RFC5545 with string matching.
 const frequency=eventText(s.frequency).toLowerCase(), interval=Number(s.interval??1);
 if(frequency==='onetime')return 'One-time session';
 if(!Number.isInteger(interval)||interval<1 || s.by_week_no?.length || s.by_month_day?.length || s.by_position!=null)return 'Custom schedule';
 const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 const days=(Array.isArray(s.by_day)?s.by_day:[]).map((day:any)=>weekdays.find(name=>name.toLowerCase()===String(day).toLowerCase()));
 if(days.some((day:any)=>!day))return 'Custom schedule';
 if(frequency==='daily'&&!days.length)return interval===1?'Every day':`Every ${interval} days`;
 if(frequency==='weekly'&&days.length)return `${interval===1?'Every week':'Every '+interval+' weeks'} · ${days.join(', ')}`;
 return 'Custom schedule';
}
/** Date-only containers and UTC clock fields match the existing Class domain convention. */
export function oneTimeInstant(record:any):string|null {
 const date=validEventDate(record?.start_date), time=validEventDate(record?.class_start_time);
 if(!date||!time)return null;
 const start=new Date(date), clock=new Date(time);
 start.setUTCHours(clock.getUTCHours(),clock.getUTCMinutes(),clock.getUTCSeconds(),0);
 return start.toISOString();
}
export function classDuration(record:any):number|null {
 const start=validEventDate(record?.class_start_time),end=validEventDate(record?.class_end_time);
 if(!start||!end)return null;
 // These are clock containers, not occurrence dates. Overnight intent is ambiguous: omit it.
 const clock=(value:string)=>{const d=new Date(value);return d.getUTCHours()*60+d.getUTCMinutes();};
 const minutes=clock(end)-clock(start);return minutes>0?minutes:null;
}
export function classPrice(record:any):number|null {
 const value=record?.price;if(value==null || typeof value==='boolean'||String(value).trim()==='')return null;
 const price=Number(value);return Number.isFinite(price)&&price>=0?price:null;
}
export function scheduleInstants(record:any,response:any):string[] {
 const values=Array.isArray(response?.schedule)?response.schedule:Array.isArray(response?.occurrences)?response.occurrences:null;
 if(!values)throw new Error('Invalid schedule response');
 const once=eventText(record?.schedule?.frequency).toLowerCase()==='onetime'&&!eventText(record?.schedule?.recurrence_rule);
 const end=validEventDate(record?.end_date),start=validEventDate(record?.start_date);
 const boundary=end?end.slice(0,10):null, first=start?start.slice(0,10):null;
 return Array.from(new Set(values.slice(0,500).map((value:any)=>{
  const parsed=validEventDate(typeof value==='string'?value.replace(' ','T'):value);
  // A one-time API response supplies its calendar date only; use the stored class clock.
  return parsed?(once?(first && parsed.slice(0,10)===first?oneTimeInstant(record):null):new Date(parsed).toISOString()):null;
 }).filter((value:any)=>value && (!boundary||value.slice(0,10)<=boundary) && (!first||value.slice(0,10)>=first)) as string[])).sort((a,b)=>Date.parse(a)-Date.parse(b));
}
export function nextClassSession(instants:string[],now=Date.now()):string|null {return instants.find(value=>Date.parse(value)>now)||null;}
export function sessionAvailability(record:any,next:string|null,rows:any):{status:string;register:boolean;seats:number|null} {
 if(record?.open!==true || ['closed','canceled','cancelled','completed'].includes(eventText(record?.status_state).toLowerCase()))return {status:'Registration closed',register:false,seats:null};
 if(!next)return {status:'No upcoming sessions',register:false,seats:null};
 // ActiveClass is keyed by the UTC calendar date (ClassOperation.AddActiveClassAsync stores dtClass.Date).
 // Match that session date, never substitute class-wide inventory or a different day.
 const row=Array.isArray(rows)?rows.find(row=>row?.class_id===record.class_id && validEventDate(row.class_date_time) && new Date(validEventDate(row.class_date_time)!).toISOString().slice(0,10)===next.slice(0,10)):null;
 if(!row)return {status:'Check session availability',register:false,seats:null};
 if(['closed','canceled','cancelled','completed'].includes(eventText(row.status_state).toLowerCase()))return {status:'Next session unavailable',register:false,seats:null};
 const capacity=row.available_capacity;
 if(capacity==null||String(capacity).trim()===''||!Number.isSafeInteger(Number(capacity))||Number(capacity)<0)return {status:'Check session availability',register:false,seats:null};
 return Number(capacity)>0?{status:'Registration open',register:true,seats:Number(capacity)}:{status:'Next session full',register:false,seats:0};
}
