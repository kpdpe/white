import { eventText, validEventDate } from '../../pages/newui-components/new-ui-events/event-presentation';

const state = (record: any) => eventText(record?.status_state).toLowerCase();
const instant = (value: any) => { const date = validEventDate(value); return date ? Date.parse(date) : null; };
// Preserve the existing public listing boundary: drawing_datetime, then event_end_datetime.
// The manager labels drawing_datetime as Draw Date Time; item deadlines remain independent.
export function auctionClosing(record: any): any {
  return validEventDate(record?.drawing_datetime) ? record.drawing_datetime : record?.event_end_datetime;
}
export function auctionStatus(record: any, now = Date.now()): string {
  if (['canceled', 'cancelled'].includes(state(record))) return 'Canceled';
  const end = instant(auctionClosing(record));
  if (['closed', 'ended', 'completed'].includes(state(record)) || (end !== null && end <= now)) return 'Ended';
  const start = instant(record?.event_datetime);
  if (start !== null && start > now) return 'Upcoming';
  return record?.open === true && ['', 'open', 'created', 'running'].includes(state(record)) ? 'Live Auction' : 'Unavailable';
}
export function publicAuctionItems(rows: any): any[] {
  // Consume only the public endpoint; do not promote administrative draft/hidden states.
  return (Array.isArray(rows) ? rows : []).filter(item => item && eventText(item.auction_item_id) && eventText(item.name)
    && ['', 'open', 'created', 'running'].includes(state(item)))
    .sort((a, b) => String(a.auction_item_id).localeCompare(String(b.auction_item_id), 'en', {numeric:true}));
}
export function auctionItemStatus(item: any, auction: any, now = Date.now()): string {
  const parent = auctionStatus(auction, now);
  if (parent !== 'Live Auction') return parent;
  if (['canceled', 'cancelled'].includes(state(item))) return 'Canceled';
  const end = instant(item?.end_datetime), start = instant(item?.start_datetime);
  if (state(item) === 'closed' || (end !== null && end <= now)) return 'Ended';
  if (start !== null && start > now) return 'Upcoming';
  return ['', 'open', 'created', 'running'].includes(state(item)) ? 'Bidding open' : 'Unavailable';
}
export function auctionMoney(value: any): number | null {
  if (value == null || String(value).trim() === '') return null;
  const amount = Number(value); return Number.isFinite(amount) && amount >= 0 ? amount : null;
}
export function publicCurrentBid(item: any, summary: any): number | null {
  if (item?.silent === true || !(Number(summary?.total_bids) > 0)) return null;
  return auctionMoney(summary?.highest_bid_amount);
}
export function sortAuctions(rows: any[]): any[] {
  const key = (row: any) => instant(auctionStatus(row) === 'Upcoming' ? row.event_datetime : auctionClosing(row)) ?? Infinity;
  const rank = (row: any) => auctionStatus(row) === 'Live Auction' ? 0 : auctionStatus(row) === 'Upcoming' ? 1 : 2;
  return [...rows].sort((a, b) => rank(a) - rank(b) || (key(a) === key(b) ? 0 : key(a) < key(b) ? -1 : 1)
    || String(a.event_id).localeCompare(String(b.event_id), 'en', {numeric:true}));
}
