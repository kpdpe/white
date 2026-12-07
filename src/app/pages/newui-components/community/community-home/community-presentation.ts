import { eventText } from '../../new-ui-events/event-presentation';
export interface CommunityLocation { id: string; record: any; name: string; address: string; coordinates: [number, number] | null; privateLocation: boolean; }

export function communityDescription(value: unknown): string {
  return eventText(value).replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, '\n\n').replace(/<br\s*\/?\s*>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim();
}
export function publicCoordinates(record: any): [number, number] | null {
  if (eventText(record?.privacy_state).toLowerCase() === 'private') return null;
  const lat = record?.geo_info?.latitude, lon = record?.geo_info?.longitude;
  if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return [lat, lon];
}
export function locationAddress(record: any): string {
  if (eventText(record?.privacy_state).toLowerCase() === 'private') return '';
  const address = record?.location || {};
  return [address.street_1, address.street_2, address.city, address.state || address.province, address.postal_code, address.country_name || address.country_code].map(eventText).filter(Boolean).join(', ');
}
export function communityLocations(response: unknown, communityId: string): CommunityLocation[] {
  if (!Array.isArray(response)) throw new Error('Invalid locations response');
  const seen = new Set<string>();
  return response.filter(record => {
    const id = eventText(record?.community_member_id);
    if (!id || seen.has(id) || (eventText(record.community_id) && record.community_id !== communityId)) return false;
    seen.add(id); return true;
  }).map(record => ({ id: record.community_member_id, record,
    name: eventText(record.organization_name) || 'Community location', address: locationAddress(record),
    coordinates: publicCoordinates(record), privateLocation: eventText(record.privacy_state).toLowerCase() === 'private' }));
}
export function matchingLocations(records: CommunityLocation[], search: string): CommunityLocation[] {
  const term = search.trim().toLowerCase();
  return records.filter(record => [record.name, record.address].some(value => value.toLowerCase().includes(term)));
}
/** Same YouTube/Vimeo providers as the established public Campaign media UI; no autoplay. */
export function communityVideo(value: unknown): string | null {
  try {
    const url = new URL(eventText(value));
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    const host = url.hostname.toLowerCase(); let id = '';
    if (host === 'youtu.be') id = url.pathname.slice(1);
    else if (['youtube.com','www.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
      else if (/^\/(embed|shorts)\//.test(url.pathname)) id = url.pathname.split('/')[2] || '';
    }
    if (/^[a-zA-Z0-9_-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id;
    if (['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(host)) {
      id = url.pathname.split('/').filter(Boolean).pop() || '';
      if (/^\d+$/.test(id)) return 'https://player.vimeo.com/video/' + id;
    }
  } catch {}
  return null;
}
export function publicSpotlights(response: unknown, communityId: string): any[] {
  if (!Array.isArray(response)) throw new Error('Invalid campaigns response');
  const seen = new Set<string>();
  return response.filter(item => {
    const id = eventText(item?.spotlight_item_id) || eventText(item?.campaign_id);
    if (!id || !eventText(item.campaign_id) || seen.has(id) || (eventText(item.community_id) && item.community_id !== communityId)) return false;
    seen.add(id); return true;
  });
}
export function eligibleCommunityCampaign(campaign: any): boolean {
  return !!eventText(campaign?.qrcode_id) && campaign.show_campaign === true && !['draft','inactive','deleted','private'].includes(eventText(campaign.status_state).toLowerCase());
}
