export function sponsorshipCheckoutError(packages: any[]): string | null {
  if (packages.length > 10) return 'Select up to 10 sponsorship packages per checkout.';
  if (new Set(packages.map(item => item.sponsorship_package_id)).size !== packages.length) {
    return 'Use quantity to purchase the same sponsorship package more than once.';
  }
  for (const item of packages) {
    if (!Number.isSafeInteger(Number(item.quantity)) || Number(item.quantity) < 1) return 'Choose a positive whole sponsorship quantity.';
    if (!item.payer_name?.trim() || !item.sponsor?.sponsor_name?.trim()) return 'Enter the payer name and sponsor name for every package.';
    if (item.require_additional_info && !item.additional_info?.trim()) return 'Enter the additional sponsor information required by each package.';
    if ((item.additional_info?.length || 0) > 4000) return 'Additional sponsor information must be 4,000 characters or fewer.';
  }
  return null;
}

export function sponsorshipCheckoutLines(packages: any[]): any[] {
  return packages.filter(item => item?.isSelected !== false).map(item => ({
    sponsorship_package_id: item.sponsorship_package_id,
    event_id: item.event_id,
    quantity: Number(item.quantity || 1),
    payer_name: item.payer_name || '',
    sponsor: item.sponsor || {},
    additional_info: item.additional_info || '',
  }));
}
