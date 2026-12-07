import { eventText, validEventDate } from '../../pages/newui-components/new-ui-events/event-presentation';
import { channelRecords } from './channel-showcase.helpers';

function amount(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}
/** Mirrors the existing bundle contract; no invented bundle inventory or sales-date fields. */
export function eligibleRaffleBundles(record: any): any[] {
  return (Array.isArray(record?.raffle_bundles) ? record.raffle_bundles : []).filter(bundle =>
    bundle?.available === true && eventText(bundle.bundle_id) && eventText(bundle.name)
    && Number.isSafeInteger(Number(bundle.entries_per_bundle)) && Number(bundle.entries_per_bundle) > 0
    && amount(bundle.price) !== null && Number(bundle.price) > 0
    && Math.abs(Number(bundle.price) * 100 - Math.round(Number(bundle.price) * 100)) < 0.000001);
}
export function raffleStartingPrice(record: any): number | null {
  if (!channelRecords([record]).length) return null;
  if (Array.isArray(record?.raffle_bundles) && record.raffle_bundles.length) {
    const prices = eligibleRaffleBundles(record).map(bundle => Number(bundle.price));
    const singlePrice = amount(record?.price);
    if (singlePrice !== null && singlePrice > 0) prices.push(singlePrice);
    return prices.length ? Math.min(...prices) : null;
  }
  return amount(record?.price); // Existing single-entry raffles remain supported.
}
export function rafflePurchaseAvailable(record: any): boolean {
  return channelRecords([record]).length > 0 && raffleStartingPrice(record) !== null;
}
export function raffleTicketStatus(record: any): string {
  if (!channelRecords([record]).length) return 'Ticket sales unavailable';
  return rafflePurchaseAvailable(record) ? 'Tickets available' : 'Tickets currently unavailable';
}
export function sortRaffles(records: any[]): any[] {
  const instant = (record: any) => { const date = validEventDate(record.drawing_datetime); return date ? Date.parse(date) : Infinity; };
  return [...records].sort((a, b) => {
    const left = instant(a), right = instant(b);
    return (left === right ? 0 : left < right ? -1 : 1) || String(a.event_id).localeCompare(String(b.event_id), 'en', {numeric:true});
  });
}
export function eligibleRaffleSponsors(packages: any[]): any[] {
  return packages.filter(pkg => pkg.available === true && eventText(pkg.sponsorship_package_id || pkg.package_id || pkg.id)
    && Number(pkg.quantity_available) > 0 && Number(pkg.quantity_remaining ?? pkg.quantity_available) > 0
    && Number(pkg.quantity_remaining ?? pkg.quantity_available) <= Number(pkg.quantity_available));
}
export function publicRafflePrizes(rows: any): any[] {
  return Array.isArray(rows) ? rows.filter(prize => eventText(prize?.name)) : [];
}
