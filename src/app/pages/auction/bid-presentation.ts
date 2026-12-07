import { validEventDate, formatEventDate } from '../newui-components/new-ui-events/event-presentation';
import { listingTimeZone } from '../newui-components/new-ui-events/event-listing-presentation';
import { auctionItemStatus, auctionMoney } from '../../shared/channel-showcase/auction-presentation';

export function nextBid(item: any): number | null {
  const current = auctionMoney(item?.current_price), increment = auctionMoney(item?.increment_price);
  if (current === null || increment === null) return null;
  // AuctionManager requires an absolute multiple of BidIncrement, strictly above CurrentBidPrice.
  const cents = Math.round(current * 100), step = Math.round(increment * 100);
  return (step > 0 ? (Math.floor(cents / step) + 1) * step : cents + 1) / 100;
}
export function eligibleAmount(item: any, value: unknown): boolean {
  const amount = Number(value), minimum = nextBid(item), step = Math.round(Number(item?.increment_price) * 100);
  return value !== '' && value !== null && Number.isFinite(amount) && amount > 0 && minimum !== null
    && amount >= minimum && Math.abs(amount * 100 - Math.round(amount * 100)) < 0.00001
    && (step === 0 || Math.round(amount * 100) % step === 0);
}
export function bidAvailability(item: any, auction: any): string {
  if (!item || !auction || item.silent === true) return 'Bidding unavailable';
  const normalized = {...item, start_datetime:validEventDate(item.start_datetime), end_datetime:validEventDate(item.end_datetime)};
  return auctionItemStatus(normalized, auction);
}
export function closingLabel(item: any, profile: any): string {
  // Current item/event contracts have no timezone field. Organization zone (including Windows mapping), then UTC.
  if (!validEventDate(item?.end_datetime)) return '';
  const zone = listingTimeZone(profile);
  return formatEventDate(item.end_datetime,zone,'date')+' · '+formatEventDate(item.end_datetime,zone,'time');
}
export interface BidAttempt { at:number; amount:number; email:string; state:'pending'|'unknown'|'accepted'; bidId?:string; }
export const attemptKey = (org:string, auction:string, item:string) => 'auction-bid-attempt:'+encodeURIComponent(org)+':'+encodeURIComponent(auction)+':'+encodeURIComponent(item);
export function readAttempt(key:string): BidAttempt | null {
  try { const value=JSON.parse(sessionStorage.getItem(key)||'null');
    return value && ['pending','unknown','accepted'].includes(value.state) && (value.state!=='accepted' || (typeof value.bidId==='string' && value.bidId.trim().length>0)) && Number.isFinite(value.amount) && value.amount>0 && Number.isFinite(value.at) && typeof value.email==='string' ? value : null;
  } catch { return null; }
}
export function saveAttempt(key:string, attempt:BidAttempt):boolean {
  try {sessionStorage.setItem(key,JSON.stringify(attempt));return true;} catch {return false;}
}
export function maskedEmail(email:string):string { const parts=email.split('@');return parts.length===2 ? parts[0].slice(0,1)+'***@'+parts[1] : ''; }
export function rejectedResponse(value:any):boolean {return [400,401,403,404,409,422].includes(Number(value?.code));}

// Generic legacy success is not proof of acceptance. Match the receipt to this submission.
export function acceptedBidId(response:any, itemId:string, amount:number):string|null {
  const data=response?.data;
  return response?.success===true && Number(response?.code)===200 && String(response?.status).toLowerCase()==='success'
    && data?.bid_status==='accepted' && typeof data.bid_id==='string' && data.bid_id.trim().length>0
    && data.auction_item_id===itemId && typeof data.bid_price==='number' && data.bid_price===amount
    ? data.bid_id : null;
}
