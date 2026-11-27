/**
 * Amounts are integer cents throughout. Prices are added, multiplied by
 * quantities and split across lines; doing that in floating point is how a
 * cart total ends up a cent away from the sum of its lines.
 */
export type Cents = number;

const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function formatMoney(cents: Cents): string {
  return formatter.format(cents / 100);
}

/**
 * Splits an amount across weights so the parts add up to exactly the amount.
 * Each part is rounded down, and the cents left over go to the parts with
 * the largest remainders: the largest-remainder method.
 *
 * Used to spread an order-level discount over the lines it applies to, so
 * that refunding one line later refunds exactly its share.
 */
export function allocate(amount: Cents, weights: readonly number[]): Cents[] {
  if (!Number.isInteger(amount) || amount < 0) throw new RangeError('amount must be a whole, non-negative number of cents');
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (weights.some((weight) => weight < 0) || total === 0) {
    throw new RangeError('weights must be non-negative and not all zero');
  }

  const exact = weights.map((weight) => (amount * weight) / total);
  const parts = exact.map(Math.floor);
  let left = amount - parts.reduce((sum, part) => sum + part, 0);

  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder) {
    if (left === 0) break;
    parts[index] += 1;
    left -= 1;
  }
  return parts;
}
