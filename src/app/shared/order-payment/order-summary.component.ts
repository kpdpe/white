import { formatEventDate, validEventDate } from '../../pages/newui-components/new-ui-events/event-presentation';
import { listingTimeZone } from '../../pages/newui-components/new-ui-events/event-listing-presentation';
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
export function summaryItems(data: any, channel: string, prizes: any = {}, profile: any = {}): any[] {
  const order = data?.order || {};
  const sources = channel === 'class' ? [data?.signup_items, order.signup_items] : [data?.purchased_items, order.event_tickets, order.order_items, data?.order_items];
  const source = sources.find(value => Array.isArray(value) && value.length) || [];
  const number = (value: any): number | null => value !== null && value !== undefined && Number.isFinite(Number(value)) ? Number(value) : null;
  const items = source.map((item: any) => {
    if(channel==='raffle') {
      const event=item.event||{}, prize=prizes[item.event_id+':'+item.prize_id];
      const quantity=number(item.bundle_id?item.bundle_quantity:item.quantity);
      const price=number(item.bundle_id?item.bundle_price:item.price);
      const total=number(item.line_total) ?? (quantity!==null&&price!==null?quantity*price:null);
      const drawing=validEventDate(event.drawing_datetime), zone=listingTimeZone(profile);
      return {name:prize?.name||event.name||item.name||'Raffle entries',raffleName:prize?.name?event.name:'',image:prize?.image_url||event.image_url||item.image_url,icon:'ticket-perforated',
        detail:item.bundle_name||'Single entries',attributes:[],quantity,price,total,entries:number(item.quantity),isBundle:!!item.bundle_id,
        entriesPerBundle:number(item.entries_per_bundle),allocation:item.prize_id?(prize?.name?'Selected prize drawing':'Prize-specific entries; prize details unavailable'):'Shared entries for this raffle',
        drawing:drawing?formatEventDate(drawing,zone,'date')+' · '+formatEventDate(drawing,zone,'time'):''};
    }
    const entity = item.class || item.ticket_event || item.event || item.storefront_item || {};
    const quantity = number(item.bundle_quantity ?? item.quantity);
    const price = number(item.price ?? item.unit_price ?? item.price_category?.price ?? item.ticket_type?.price);
    const explicitTotal = number(item.line_total ?? item.amount);
    const dateValue = item.active_class_date || item.class_date || entity.event_datetime;
    return {name: item.name || entity.name || item.ticket_type?.name || item.bundle_name || 'Order item',
      image: item.image_url || entity.image_url, icon: channel === 'class' ? 'calendar-event' : channel === 'store' ? 'bag' : 'ticket-perforated',
      detail: item.ticket_type?.name || item.bundle_name || '', category: item.price_category?.name,
      date: dateValue && Number.isFinite(Date.parse(dateValue)) ? dateValue : null,
      location: entity.location_name, attributes: item.attribute_fields || [], quantity, price,
      total: explicitTotal ?? (quantity !== null && price !== null ? quantity * price : null)};
  });
  const sponsor = order.sponsorship_purchase;
  const sponsorships = Array.isArray(sponsor?.packages) && sponsor.packages.length ? sponsor.packages : sponsor ? [sponsor] : [];
  for (const packageItem of sponsorships) {
    items.push({ name: packageItem.package_name || 'Sponsorship package', icon: 'star-fill', detail: 'Sponsorship',
      attributes: [], quantity: number(packageItem.quantity), price: number(packageItem.unit_price), total: number(packageItem.base_amount) });
  }
  return items;
}
@Component({selector:'app-order-summary',standalone:true,imports:[CommonModule],templateUrl:'./order-summary.component.html',styleUrls:['./order-summary.component.css']})
export class OrderSummaryComponent {
 @Input() prizes:any={}; @Input() profile:any={};
 @Input() details:any; @Input() channel='event'; @Input() amount:number|null=null;
 @Input() fees:number|null=null; @Input() total:number|null=null; @Input() pending=false;
 get items(){return summaryItems(this.details,this.channel,this.prizes,this.profile);}
 get adjustments(){const o=this.details?.order || {}; return [{label:'Discount included',value:o.discount_amount},{label:'Tax included',value:o.tax_amount},{label:'Shipping included',value:o.shipping_amount}].filter(x=>Number.isFinite(Number(x.value)) && Number(x.value)>0);}
}
