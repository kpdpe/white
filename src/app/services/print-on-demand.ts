export interface PodOptions {
  storefront_item_id: string;
  country_code: string;
  print_on_demand: boolean;
  selected_provider: string | null;
  options: { provider: string; country_code: string; priority: number }[];
}

export function normalizePodCountry(value: unknown): string {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

export function isPodProduct(item: any): boolean {
  return Object.keys(item?.print_on_demand?.variants ?? {}).length > 0;
}

// Malformed/error envelopes must never be treated as delivery availability.
export function parsePodOptions(result: any, itemId: string, country: string): PodOptions {
  if (!result || result.storefront_item_id !== itemId || result.country_code !== country ||
      result.print_on_demand !== true || !Array.isArray(result.options) ||
      !(result.selected_provider === null || typeof result.selected_provider === 'string') ||
      result.options.some((option: any) => !option || typeof option.provider !== 'string' ||
        !option.provider || option.country_code !== country || !Number.isFinite(option.priority)) ||
      (result.selected_provider !== null && !result.options.some((option: any) => option.provider === result.selected_provider))) {
    throw new Error('Invalid delivery availability response.');
  }
  return result;
}

export function podShipmentSummaries(value: unknown): { status: string; tracking: string[] }[] {
  if (!Array.isArray(value)) return [];
  const labels: Record<string, string> = {
    submitted: 'Order received', processing: 'In production', fulfilled: 'Shipped',
    canceled: 'Canceled', on_hold: 'Awaiting review', failed: 'Contact the organization for assistance'
  };
  return value.filter(item => item && typeof item === 'object').map(item => ({
    status: labels[item.status] || 'Awaiting fulfillment update',
    tracking: Array.isArray(item.tracking_urls) ? Array.from(new Set<string>(item.tracking_urls.filter((url: unknown) => {
      if (typeof url !== 'string') return false;
      try { const parsed = new URL(url); return parsed.protocol === 'https:' && !parsed.username && !parsed.password; }
      catch { return false; }
    }))) : []
  }));
}
