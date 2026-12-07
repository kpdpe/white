/** Cart quantity is bundles for a bundle line, entries for a legacy single-entry line. */
export function raffleOrderLine(row: any): any {
  const quantity = Number(row.quantity);
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error('Choose a positive whole quantity.');
  return {
    event_id: row.event_id, prize_id: row.prize_id || '',
    quantity, bundle_id: row.bundle_id || '',
    bundle_quantity: row.bundle_id ? quantity : 0
  };
}
export function sameRaffleCartLine(left: any, right: any): boolean {
  return left.event_id === right.event_id &&
    (left.bundle_id || '') === (right.bundle_id || '') &&
    (left.raffle_prize_id || '') === (right.raffle_prize_id || '');
}
