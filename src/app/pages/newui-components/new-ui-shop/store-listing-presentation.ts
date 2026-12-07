import { eventText } from '../new-ui-events/event-presentation';
import { isPodProduct } from '../../../services/print-on-demand';

export interface ProductPreview {
  item: any;
  price: number | null;
  status: string;
  purchasable: boolean;
  fulfillment: string;
}

export function storeText(value: unknown): string {
  return eventText(value).replace(/<[^>]*>/g, '').trim();
}
function amount(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

/** Read-only catalog summary. Product selection and checkout remain authoritative. */
export function productPreview(item: any): ProductPreview {
  const price = amount(item?.price);
  const result: ProductPreview = { item, price, status: 'Check availability', purchasable: false,
    fulfillment: item?.require_shipping_address === true ? 'Shipping address required' : '' };
  if (isPodProduct(item)) {
    // The existing POD contract maps one variant per provider and resolves delivery at checkout.
    const valid = item.manage_inventory === false && item.has_attributes === false &&
      !item.storefront_item_attributes?.length && Object.values(item.print_on_demand.variants).every(value => typeof value === 'string' && !!value.trim());
    result.status = valid ? 'Made to order' : 'Unavailable';
    result.fulfillment = valid ? 'Delivery availability checked at checkout' : '';
    return result;
  }
  let attributes: any[] = [];
  if (item?.has_attributes === true) {
    attributes = Array.isArray(item.storefront_item_attributes) ? item.storefront_item_attributes : [];
    if (!attributes.length) return result;
    if (attributes.some(attribute => !Array.isArray(attribute.fields))) return result;
    if (attributes.some(attribute => !attribute.fields.some((field: any) => field.available === true))) {
      result.status = 'Unavailable'; return result;
    }
  } else if (item?.has_attributes !== false) return result;
  if (item.manage_inventory === true) {
    // The public API does not map scalar NumberOnHand reliably. Never infer stock from its default zero.
    if (!attributes.length || !Array.isArray(item.inventory_field_items) || !item.inventory_field_items.length) return result;
    const rows = item.inventory_field_items.filter((row: any) => Array.isArray(row?.key_values) && row.key_values.length === attributes.length &&
      attributes.every(attribute => row.key_values.some((pair: any) => pair.key === attribute.name &&
        attribute.fields.some((field: any) => field.available === true && field.label === pair.value))));
    if (!rows.length || rows.some((row: any) => amount(row.number_on_hand) === null || !Number.isInteger(row.number_on_hand))) return result;
    const minimum = typeof item.minimum_allow === 'number' && Number.isInteger(item.minimum_allow) ? Math.max(1, item.minimum_allow) : 1;
    const hasStock = rows.some((row: any) => row.number_on_hand >= minimum);
    result.status = hasStock ? 'Options available' : rows.some((row: any) => row.number_on_hand > 0) ? 'Unavailable' : 'Out of stock';
    result.purchasable = hasStock && price !== null;
  } else if (item.manage_inventory === false) {
    result.status = attributes.length ? 'Options available' : 'Available';
    result.purchasable = price !== null;
  }
  if (price === null && result.purchasable === false && ['Available', 'Options available'].includes(result.status)) result.status = 'Check availability';
  return result;
}

/** The existing store-scoped association endpoint is the public catalog source. */
export function storeProductPreviews(response: unknown): ProductPreview[] {
  if (!Array.isArray(response)) throw new Error('Invalid Store product response');
  const unique = new Map<string, any>();
  for (const item of response) if (eventText(item?.storefront_item_id)) unique.set(item.storefront_item_id, item);
  // No featured/rank field exists in the product contract. Stable name/ID ordering is explicit.
  return [...unique.values()].sort((a, b) => storeText(a.name).localeCompare(storeText(b.name), 'en', { sensitivity: 'base' }) || a.storefront_item_id.localeCompare(b.storefront_item_id))
    .map(productPreview);
}
