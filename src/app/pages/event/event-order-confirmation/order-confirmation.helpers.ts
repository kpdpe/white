import { eventAddress, validEventDate } from '../../newui-components/new-ui-events/event-presentation';
export function isPaidOrder(order: any): boolean { return String(order?.status_state || '').trim().toLowerCase() === 'paid'; }
export function purchasedPrice(item: any): number { return Number(item?.price ?? item?.price_category?.price ?? item?.ticket_type?.price ?? 0); }
export function safeDocumentUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : null; } catch { return null; }
}
export function ticketDocuments(items: any[]): { name: string; url: string }[] {
  const documents: { name: string; url: string }[] = [];
  for (const item of items || []) for (const ticket of Object.values(item?.tickets || {}) as any[]) {
    const url = safeDocumentUrl(ticket?.ticket_url);
    if (url && !documents.some(doc => doc.url === url)) documents.push({ name: ticket.ticket_number || ticket.ticket_type || item.ticket_type?.name || 'Event ticket', url });
  }
  return documents;
}
export function eventCalendar(events: any[]): string {
  const slash = String.fromCharCode(92), cr = String.fromCharCode(13), lf = String.fromCharCode(10);
  const escape = (value: any) => String(value || '').split(slash).join(slash + slash).split(cr).join('').split(lf).join(slash + 'n').split(',').join(slash + ',').split(';').join(slash + ';');
  const stamp = (value: any) => new Date(validEventDate(value)!).toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GiveAnywhere//Event Calendar//EN','CALSCALE:GREGORIAN'];
  for (const event of events) {
    if (!validEventDate(event?.event_datetime)) continue;
    lines.push('BEGIN:VEVENT', 'UID:' + escape(event.event_id) + '@giveanywhere', 'DTSTAMP:' + stamp(new Date().toISOString()), 'DTSTART:' + stamp(event.event_datetime));
    if (validEventDate(event.event_end_datetime)) lines.push('DTEND:' + stamp(event.event_end_datetime));
    lines.push('SUMMARY:' + escape(event.name), 'LOCATION:' + escape([event.location_name,eventAddress(event)].filter(Boolean).join(', ')), 'DESCRIPTION:' + escape(event.description), 'END:VEVENT');
  }
  const fold = (line: string) => {
    let result = '', current = '';
    for (const character of line) {
      if (new TextEncoder().encode(current + character).length > 74) { result += current + cr + lf; current = ' '; }
      current += character;
    }
    return result + current;
  };
  return lines.concat('END:VCALENDAR').map(fold).join(cr + lf) + cr + lf;
}