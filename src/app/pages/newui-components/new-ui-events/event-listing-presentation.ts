import { eventText, validEventDate } from './event-presentation';
import { EVENT_WINDOWS_ZONES } from './event-windows-zones';

/** Events has no event-zone field today. Do not infer a zone from address/browser. */
export function listingTimeZone(profile: any): string {
  const configured = eventText(profile?.geo_info?.time_zone_name);
  const zone = EVENT_WINDOWS_ZONES[configured] || configured;
  if (zone) {
    try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); return zone; } catch { /* UTC fallback */ }
  }
  return 'UTC';
}

export function sortListingEvents(events: any[]): any[] {
  const instant = (event: any) => {
    const value = validEventDate(event.event_datetime);
    return value ? Date.parse(value) : Infinity;
  };
  return [...events].sort((a, b) => {
    const left = instant(a), right = instant(b);
    return (left === right ? 0 : left < right ? -1 : 1)
      || String(a.event_id).localeCompare(String(b.event_id), 'en', { numeric: true });
  });
}

export function listingVenue(event: any): string {
  const location = [event?.location?.city, event?.location?.state].map(eventText).filter(Boolean).join(', ');
  const venue = eventText(event?.location_name);
  if (location) return location;
  if (!venue || /\b(tbc|tbd|to (be )?(confirm(?:ed)?|announce(?:d)?)|unconfirmed)\b/i.test(venue)) return 'Venue to be announced';
  return venue;
}

/** Mirror the existing ticket selection limits without changing inventory or checkout. */
export function listingTicketAvailable(ticket: any): boolean {
  if (!ticket?.available) return false;
  const stock = Number(ticket.number_on_hand), minimum = Number(ticket.min_allowed), maximum = Number(ticket.max_allowed);
  return Number.isFinite(stock) && stock > 0 && minimum > 0 && stock >= minimum
    && (!ticket.max_allowed || maximum === 0 || (Number.isFinite(maximum) && maximum >= minimum));
}
