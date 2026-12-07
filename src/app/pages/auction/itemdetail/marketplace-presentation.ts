import { auctionItemStatus, auctionMoney, publicAuctionItems, publicCurrentBid } from '../../../shared/channel-showcase/auction-presentation';
import { eventText, validEventDate } from '../../newui-components/new-ui-events/event-presentation';

export type ItemSort = 'default' | 'ending' | 'price-low' | 'price-high';
export interface MarketplaceItem {
  record: any;
  id: string;
  name: string;
  category: string;
  image: string;
  price: number | null;
  priceLabel: string;
  estimatedValue: number | null;
  bidCount: number | null;
  status: string;
  deadline: number | null;
  timing: string;
}

export function marketplaceItems(rows: any[], auctionId: string, organizationId: string): any[] {
  const seen = new Set<string>();
  return publicAuctionItems(rows).filter(item => {
    if ((item.event_id && item.event_id !== auctionId) || (item.account_id && item.account_id !== organizationId)
      || seen.has(item.auction_item_id)) return false;
    seen.add(item.auction_item_id);
    return true;
  });
}

export function itemPresentation(item: any, auction: any, summary: any, now: number): MarketplaceItem {
  const current = publicCurrentBid(item, summary);
  const date = validEventDate(item.end_datetime);
  const deadline = date ? Date.parse(date) : null;
  const status = auctionItemStatus(item, auction, now);
  let timing = '';
  if (status === 'Ended') timing = 'Auction ended';
  else if (status === 'Bidding open' && deadline !== null) {
    const minutes = Math.max(1, Math.ceil((deadline - now) / 60000));
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    timing = days ? `Ends in ${days}d ${hours}h` : hours ? `Ends in ${hours}h ${minutes % 60}m` : `Ends in ${minutes}m`;
  }
  return {
    record: item, id: item.auction_item_id, name: eventText(item.name), category: eventText(item.category),
    image: eventText(item.image_url) || eventText(item.image_uri),
    price: current ?? auctionMoney(item.start_price), priceLabel: current !== null ? 'Current bid' : 'Starting bid',
    estimatedValue: auctionMoney(item.estimated_value),
    bidCount: item.silent !== true && Number.isInteger(summary?.total_bids) && summary.total_bids >= 0 ? summary.total_bids : null,
    status, deadline, timing
  };
}

export function discoverItems(items: MarketplaceItem[], search: string, category: string, sort: ItemSort): MarketplaceItem[] {
  const term = search.trim().toLocaleLowerCase();
  const filtered = items.filter(item => (!category || item.category === category)
    && (!term || [item.name, item.category, eventText(item.record.description)].join(' ').toLocaleLowerCase().includes(term)));
  if (sort === 'default') return filtered;
  // Missing prices/deadlines remain last in both directions; ties retain the public default order.
  return filtered.sort((a, b) => {
    const left = sort === 'ending' ? a.deadline : a.price;
    const right = sort === 'ending' ? b.deadline : b.price;
    if (left === null) return right === null ? 0 : 1;
    if (right === null) return -1;
    return (left - right) * (sort === 'price-high' ? -1 : 1);
  });
}
