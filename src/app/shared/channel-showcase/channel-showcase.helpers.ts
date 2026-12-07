import { eventText, validEventDate } from '../../pages/newui-components/new-ui-events/event-presentation';
/** Public listings must be open and must not have reached any closing boundary. */
export function channelRecords(records: any, now = Date.now()): any[] {
  return Array.isArray(records) ? records.filter(item => {
    if (!item?.event_id || item.open !== true) return false;
    const boundaries = [item.event_end_datetime, item.drawing_datetime,
      item.recurring_settings?.recurring_end_date].filter(value => value != null && value !== '');
    return boundaries.every(value => {
      // .NET DateTime.MinValue represents an unset optional date in the API.
      if (typeof value === 'string' && /^0001-01-01(?:T00:00:00(?:\.0+)?(?:Z|\+00:00)?)?$/.test(value.trim())) return true;
      const date = validEventDate(value);
      return !!date && Date.parse(date) > now;
    });
  }) : [];
}
export function matchingPackages(packages:any[],record:any,channel:string):any[]{return packages.filter(p=>p?.event_id===record?.event_id && p.event_type===channel);}
export function packagesSoldOut(packages:any[]):boolean{return packages.length>0 && packages.every(p=>{const remaining=p.quantity_remaining ?? p.quantity_available;return remaining!==null && remaining!==undefined && Number.isFinite(Number(remaining)) && Number(remaining)<=0;});}
export function channelEnded(record:any):boolean {const date=validEventDate(record?.drawing_datetime || record?.event_end_datetime);return !!date && Date.parse(date)<=Date.now();}
export function filteredChannelRecords(records:any[],selected:any,search:string,location:string):any[]{const term=search.trim().toLowerCase();return records.filter(item=>item.event_id!==selected?.event_id && (!location || eventText(item.location?.city)===location) && [item.name,item.description,item.campaign_name,item.location_name,item.location?.city].map(eventText).join(' ').toLowerCase().includes(term));}

