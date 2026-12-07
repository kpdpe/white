/** Presentation helpers for the complete organization-scoped public Events response. */
export function eventText(value: unknown): string {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  return /^(none|null|undefined)$/i.test(text) ? '' : text;
}

export function validEventDate(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim() || /^000[01]-/.test(value)) return null;
  // Match Web2.0 event-time-zone.ts: legacy timestamps without offsets are stored UTC.
  const timestamp = /^\d{4}-\d{2}-\d{2}T/.test(value) && !/(Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value + 'Z' : value;
  return Number.isFinite(Date.parse(timestamp)) ? timestamp : null;
}

export function eventTimeZone(profile: any): string {
  const zone = eventText(profile?.geo_info?.time_zone_name);
  if (zone) {
    try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); return zone; } catch { /* Explicit UTC fallback. */ }
  }
  return 'UTC';
}

export function formatEventDate(value: unknown, zone: string, format: 'date' | 'time' | 'month' | 'day'): string {
  const timestamp = validEventDate(value);
  if (!timestamp) return '';
  const options: Intl.DateTimeFormatOptions = format === 'date' ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }
    : format === 'time' ? { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }
    : format === 'month' ? { month: 'short' } : { day: 'numeric' };
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: zone }).format(new Date(timestamp));
}

export function eventEnd(event: any): string | null {
  return validEventDate(event?.event_end_datetime) || validEventDate(event?.recurring_settings?.recurring_end_date);
}

export function publicUpcomingEvents(events: any[], now = Date.now()): any[] {
  // Preserve the existing public API's open flag and end/recurrence eligibility.
  return events.filter(event => {
    if (!event?.event_id || !event.open) return false;
    const rawEnd = event.event_end_datetime || event.recurring_settings?.recurring_end_date;
    return !rawEnd || Boolean(validEventDate(rawEnd) && Date.parse(validEventDate(rawEnd)!) > now);
  });
}

export function eventLocation(event: any): string {
  return [event?.location?.city, event?.location?.state].map(eventText).filter(Boolean).join(', ')
    || eventText(event?.location_name);
}

export function eventAddress(event: any): string {
  const location = event?.location;
  return [location?.street_1, location?.street_2, location?.city, location?.state,
    location?.postal_code, location?.country_name].map(eventText).filter(Boolean).join(', ');
}

export function hasEventSponsorship(eventId: string, packages: any[]): boolean {
  return packages.some(pkg => String(pkg.event_id).toLowerCase() === String(eventId).toLowerCase()
    && !['raffle', 'auction'].includes(pkg.event_type)
    && Boolean(pkg.sponsorship_package_id || pkg.id || pkg.package_id)
    && pkg.available === true
    && Number(pkg.quantity_available) > 0
    && Number(pkg.quantity_remaining ?? pkg.quantity_available) > 0
    && Number(pkg.quantity_remaining ?? pkg.quantity_available) <= Number(pkg.quantity_available));
}

export function filterEvents(events: any[], search: string, location: string): any[] {
  const query = search.trim().toLocaleLowerCase();
  return events.filter(event => (!location || eventLocation(event) === location) &&
    (!query || [event.name, event.description, event.location_name, eventLocation(event)]
      .map(eventText).join(' ').toLocaleLowerCase().includes(query)));
}

export function eventSponsorshipSoldOut(eventId: string, packages: any[]): boolean {
  const matching = packages.filter(pkg => String(pkg.event_id).toLowerCase() === String(eventId).toLowerCase()
    && !['raffle', 'auction'].includes(pkg.event_type)
    && Boolean(pkg.sponsorship_package_id || pkg.id || pkg.package_id));
  return matching.length > 0 && matching.every(pkg => {
    const remaining = pkg.quantity_remaining ?? pkg.quantity_available;
    return remaining !== null && remaining !== undefined && remaining !== ''
      && Number.isFinite(Number(remaining)) && Number(remaining) <= 0;
  });
}

export function hasDefinedEventSponsorship(eventId: string, packages: any[]): boolean {
  return packages.some(pkg => String(pkg.event_id).toLowerCase() === String(eventId).toLowerCase()
    && !['raffle', 'auction'].includes(pkg.event_type)
    && Boolean(pkg.sponsorship_package_id || pkg.id || pkg.package_id));
}
