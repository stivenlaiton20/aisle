import type { CategorySlug } from './catalog';
import { allocate, type Cents } from './money';

/**
 * The promotions engine. Pure: a cart and a list of promotions in, a priced
 * cart out. Nothing here reads the clock, the session or the catalog, so
 * every rule can be tested with plain values.
 *
 * Order of application, which is also the order a shopper reads the
 * receipt in:
 *
 *   1. Item promotions, in the order they are listed. A unit takes at most
 *      one item discount: once "3 for 2" has made a mug free, "15% off" does
 *      not reduce it further. Stacking is how stores end up paying
 *      customers to take things away.
 *   2. Order promotions (a coupon), on what remains after step 1, spread
 *      back over the lines in proportion to their totals so every line
 *      knows its own share.
 *   3. Shipping. Free shipping is decided on the total after item
 *      promotions but before the coupon. Measured after the coupon, a
 *      $10 code on a $155 order would cost the shopper $12 of shipping:
 *      the code would make the order dearer, and they would remove it.
 */

export interface CartLine {
  slug: string;
  name: string;
  category: CategorySlug;
  unitCents: Cents;
  quantity: number;
}

export type Promotion =
  | {
      id: string;
      kind: 'percent-off';
      label: string;
      category: CategorySlug;
      percent: number;
    }
  | {
      id: string;
      kind: 'cheapest-free';
      label: string;
      category: CategorySlug;
      /** In every group of this many units, the cheapest is free: 3 means "3 for 2". */
      groupSize: number;
    }
  | {
      id: string;
      kind: 'coupon';
      label: string;
      code: string;
      amountCents: Cents;
      minimumCents: Cents;
    };

export interface ShippingRule {
  flatCents: Cents;
  freeFromCents: Cents;
}

export type CouponState =
  | { status: 'none' }
  | { status: 'applied'; code: string }
  | { status: 'unknown'; code: string }
  | { status: 'below-minimum'; code: string; minimumCents: Cents; shortByCents: Cents };

export interface PricedLine extends CartLine {
  subtotalCents: Cents;
  discountCents: Cents;
  totalCents: Cents;
  promotions: string[];
}

export interface PricedCart {
  lines: PricedLine[];
  /** What a shopper would pay without promotions. */
  subtotalCents: Cents;
  discounts: { id: string; label: string; amountCents: Cents }[];
  discountCents: Cents;
  shippingCents: Cents;
  totalCents: Cents;
  coupon: CouponState;
  /** How much more would make shipping free, or zero. */
  untilFreeShippingCents: Cents;
}

interface Unit {
  line: number;
  priceCents: Cents;
  discountCents: Cents;
  promotion: string | null;
}

export function priceCart(
  lines: readonly CartLine[],
  promotions: readonly Promotion[],
  shipping: ShippingRule,
  couponCode: string | null = null,
): PricedCart {
  // Work unit by unit: "3 for 2" and "one discount per unit" are both rules
  // about units, not lines.
  const units: Unit[] = lines.flatMap((line, index) =>
    Array.from({ length: line.quantity }, () => ({
      line: index,
      priceCents: line.unitCents,
      discountCents: 0,
      promotion: null,
    })),
  );
  const totals = new Map<string, Cents>();
  const credit = (promotion: Promotion, unit: Unit, amount: Cents) => {
    unit.discountCents += amount;
    unit.promotion = promotion.id;
    totals.set(promotion.id, (totals.get(promotion.id) ?? 0) + amount);
  };
  const eligible = (category: CategorySlug) =>
    units.filter((unit) => unit.promotion === null && lines[unit.line].category === category);

  for (const promotion of promotions) {
    if (promotion.kind === 'percent-off') {
      for (const unit of eligible(promotion.category)) {
        credit(promotion, unit, Math.round((unit.priceCents * promotion.percent) / 100));
      }
    } else if (promotion.kind === 'cheapest-free') {
      // Most expensive first, then every Nth unit is free: the shopper gets
      // the cheapest item of each group, which is how "3 for 2" is read in
      // every shop that offers it.
      const candidates = eligible(promotion.category).sort((a, b) => b.priceCents - a.priceCents);
      for (let i = promotion.groupSize - 1; i < candidates.length; i += promotion.groupSize) {
        credit(promotion, candidates[i], candidates[i].priceCents);
      }
    }
  }

  const lineSubtotal = lines.map((line) => line.unitCents * line.quantity);
  const lineItemDiscount = lines.map((_, index) =>
    units.filter((unit) => unit.line === index).reduce((sum, unit) => sum + unit.discountCents, 0),
  );
  const afterItems = lineSubtotal.map((subtotal, index) => subtotal - lineItemDiscount[index]);
  const merchandise = afterItems.reduce((sum, value) => sum + value, 0);

  const { coupon, couponDiscount, couponId } = applyCoupon(promotions, couponCode, merchandise);
  const couponShares = couponDiscount > 0 ? allocate(couponDiscount, afterItems) : afterItems.map(() => 0);
  if (couponId && couponDiscount > 0) totals.set(couponId, couponDiscount);

  const priced: PricedLine[] = lines.map((line, index) => {
    const discountCents = lineItemDiscount[index] + couponShares[index];
    const applied = new Set(
      units.filter((unit) => unit.line === index && unit.promotion).map((unit) => unit.promotion as string),
    );
    if (couponId && couponShares[index] > 0) applied.add(couponId);
    return {
      ...line,
      subtotalCents: lineSubtotal[index],
      discountCents,
      totalCents: lineSubtotal[index] - discountCents,
      promotions: [...applied],
    };
  });

  const subtotalCents = lineSubtotal.reduce((sum, value) => sum + value, 0);
  const merchandiseCents = priced.reduce((sum, line) => sum + line.totalCents, 0);
  const shippingCents = lines.length === 0 || merchandise >= shipping.freeFromCents ? 0 : shipping.flatCents;

  return {
    lines: priced,
    subtotalCents,
    discounts: promotions
      .filter((promotion) => (totals.get(promotion.id) ?? 0) > 0)
      .map((promotion) => ({ id: promotion.id, label: promotion.label, amountCents: totals.get(promotion.id)! })),
    discountCents: subtotalCents - merchandiseCents,
    shippingCents,
    totalCents: merchandiseCents + shippingCents,
    coupon,
    untilFreeShippingCents: lines.length === 0 ? 0 : Math.max(0, shipping.freeFromCents - merchandise),
  };
}

function applyCoupon(
  promotions: readonly Promotion[],
  code: string | null,
  merchandise: Cents,
): { coupon: CouponState; couponDiscount: Cents; couponId: string | null } {
  const none = { couponDiscount: 0, couponId: null };
  if (!code) return { coupon: { status: 'none' }, ...none };

  const normalised = code.trim().toUpperCase();
  const promotion = promotions.find(
    (candidate): candidate is Extract<Promotion, { kind: 'coupon' }> =>
      candidate.kind === 'coupon' && candidate.code === normalised,
  );
  if (!promotion) return { coupon: { status: 'unknown', code: normalised }, ...none };

  if (merchandise < promotion.minimumCents) {
    return {
      coupon: {
        status: 'below-minimum',
        code: normalised,
        minimumCents: promotion.minimumCents,
        shortByCents: promotion.minimumCents - merchandise,
      },
      ...none,
    };
  }
  // Never more than what is left to pay: a coupon cannot make an order cost
  // less than nothing.
  return {
    coupon: { status: 'applied', code: normalised },
    couponDiscount: Math.min(promotion.amountCents, merchandise),
    couponId: promotion.id,
  };
}
