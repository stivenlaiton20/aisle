import { describe, expect, it } from 'vitest';
import type { CartLine, Promotion, ShippingRule } from './promotions';
import { priceCart } from './promotions';

const shipping: ShippingRule = { flatCents: 1_200, freeFromCents: 15_000 };

const threeForTwo: Promotion = {
  id: 'ceramics-3-for-2',
  kind: 'cheapest-free',
  label: 'Ceramics: 3 for 2',
  category: 'ceramics',
  groupSize: 3,
};
const fifteenOff: Promotion = {
  id: 'ceramics-15',
  kind: 'percent-off',
  label: '15% off ceramics',
  category: 'ceramics',
  percent: 15,
};
const textiles: Promotion = { ...fifteenOff, id: 'textiles-15', label: '15% off textiles', category: 'textiles' };
const welcome: Promotion = {
  id: 'welcome-10',
  kind: 'coupon',
  label: 'WELCOME10',
  code: 'WELCOME10',
  amountCents: 1_000,
  minimumCents: 8_000,
};

function line(slug: string, category: CartLine['category'], unitCents: number, quantity = 1): CartLine {
  return { slug, name: slug, category, unitCents, quantity };
}

describe('priceCart', () => {
  it('prices a cart with no promotions', () => {
    const cart = priceCart([line('lamp', 'lighting', 9_000, 2)], [], shipping);
    expect(cart).toMatchObject({
      subtotalCents: 18_000,
      discountCents: 0,
      shippingCents: 0,
      totalCents: 18_000,
      discounts: [],
    });
  });

  it('gives the cheapest unit of every group of three for free', () => {
    const cart = priceCart(
      [line('vase', 'ceramics', 6_800), line('mug', 'ceramics', 2_400, 2), line('plate', 'ceramics', 3_200)],
      [threeForTwo],
      shipping,
    );
    // Sorted by price: 6800, 3200, 2400, 2400. The third unit is free, the
    // fourth starts a group that is not complete.
    expect(cart.discounts).toEqual([{ id: 'ceramics-3-for-2', label: 'Ceramics: 3 for 2', amountCents: 2_400 }]);
    expect(cart.lines.find((l) => l.slug === 'mug')).toMatchObject({ discountCents: 2_400, totalCents: 2_400 });
    expect(cart.lines.find((l) => l.slug === 'vase')?.discountCents).toBe(0);
  });

  it('does not stack two item promotions on the same unit', () => {
    const cart = priceCart([line('mug', 'ceramics', 2_400, 3)], [threeForTwo, fifteenOff], shipping);
    // One mug is free under the first promotion. The other two get 15% off,
    // and the free one is not discounted again.
    expect(cart.discounts).toEqual([
      { id: 'ceramics-3-for-2', label: 'Ceramics: 3 for 2', amountCents: 2_400 },
      { id: 'ceramics-15', label: '15% off ceramics', amountCents: 720 },
    ]);
    expect(cart.lines[0].totalCents).toBe(7_200 - 2_400 - 720);
  });

  it('applies item promotions in the order they are listed', () => {
    const cart = priceCart([line('mug', 'ceramics', 2_400, 3)], [fifteenOff, threeForTwo], shipping);
    // Listed first, the percentage claims every unit and leaves nothing for "3 for 2".
    expect(cart.discounts.map((d) => d.id)).toEqual(['ceramics-15']);
    expect(cart.discountCents).toBe(1_080);
  });

  it('applies a coupon after item discounts and spreads it across the lines', () => {
    const cart = priceCart(
      [line('throw', 'textiles', 12_800), line('lamp', 'lighting', 11_500)],
      [textiles, welcome],
      shipping,
      'welcome10',
    );
    expect(cart.coupon).toEqual({ status: 'applied', code: 'WELCOME10' });
    const [throwLine, lampLine] = cart.lines;
    // 12800 less 15% is 10880. The coupon's 1000 is split 10880 : 11500.
    expect(throwLine.discountCents).toBe(1_920 + 486);
    expect(lampLine.discountCents).toBe(514);
    expect(throwLine.promotions).toEqual(['textiles-15', 'welcome-10']);
    expect(cart.totalCents).toBe(10_880 + 11_500 - 1_000);
  });

  it('explains a coupon that does not apply', () => {
    const small = [line('mug', 'ceramics', 2_400)];
    expect(priceCart(small, [welcome], shipping, 'WELCOME10').coupon).toEqual({
      status: 'below-minimum',
      code: 'WELCOME10',
      minimumCents: 8_000,
      shortByCents: 5_600,
    });
    expect(priceCart(small, [welcome], shipping, 'NOPE').coupon).toEqual({ status: 'unknown', code: 'NOPE' });
  });

  it('measures the coupon minimum after item discounts', () => {
    // 9000 of textiles is 7650 after 15%, under the 8000 minimum.
    const cart = priceCart([line('cushion', 'textiles', 4_500, 2)], [textiles, welcome], shipping, 'WELCOME10');
    expect(cart.coupon.status).toBe('below-minimum');
  });

  it('charges shipping below the threshold and says how far away free shipping is', () => {
    const cart = priceCart([line('lamp', 'lighting', 11_500)], [], shipping);
    expect(cart.shippingCents).toBe(1_200);
    expect(cart.untilFreeShippingCents).toBe(3_500);
    expect(cart.totalCents).toBe(12_700);
  });

  it('decides free shipping on what is paid, not on the list price', () => {
    const cart = priceCart([line('throw', 'textiles', 16_000)], [textiles], shipping);
    // 16000 less 15% is 13600, under the 15000 threshold.
    expect(cart.shippingCents).toBe(1_200);
  });

  it('never lets a coupon cost the shopper free shipping', () => {
    // 15500 qualifies for free shipping. After the 1000 coupon it is 14500,
    // under the threshold, but the threshold is measured before the coupon.
    const lamp = [line('lamp', 'lighting', 15_500)];
    const withCode = priceCart(lamp, [welcome], shipping, 'WELCOME10');
    expect(withCode).toMatchObject({ shippingCents: 0, totalCents: 14_500, untilFreeShippingCents: 0 });
    expect(withCode.totalCents).toBeLessThan(priceCart(lamp, [welcome], shipping).totalCents);
  });

  it('charges nothing for an empty cart', () => {
    expect(priceCart([], [welcome], shipping)).toMatchObject({ totalCents: 0, shippingCents: 0, untilFreeShippingCents: 0 });
  });

  it('keeps every invariant over random carts', () => {
    const categories = ['ceramics', 'textiles', 'lighting'] as const;
    let seed = 7;
    const random = (n: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31;
      return seed % n;
    };

    for (let run = 0; run < 500; run++) {
      const lines = Array.from({ length: 1 + random(6) }, (_, i) =>
        line(`item-${i}`, categories[random(3)], 100 + random(40_000), 1 + random(5)),
      );
      const cart = priceCart(lines, [threeForTwo, textiles, welcome], shipping, random(2) ? 'WELCOME10' : null);
      const withoutCode = priceCart(lines, [threeForTwo, textiles, welcome], shipping);

      expect(cart.totalCents).toBeLessThanOrEqual(withoutCode.totalCents);
      const lineTotals = cart.lines.reduce((sum, l) => sum + l.totalCents, 0);
      expect(cart.totalCents).toBe(lineTotals + cart.shippingCents);
      expect(cart.subtotalCents - cart.discountCents).toBe(lineTotals);
      expect(cart.discounts.reduce((sum, d) => sum + d.amountCents, 0)).toBe(cart.discountCents);
      for (const l of cart.lines) {
        expect(l.totalCents).toBeGreaterThanOrEqual(0);
        expect(Number.isInteger(l.totalCents)).toBe(true);
      }
    }
  });
});
