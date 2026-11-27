import type { Promotion, ShippingRule } from './promotions';

/**
 * The promotions running in the store. In production these come from the
 * commerce platform; the engine does not care where they come from.
 */
export const PROMOTIONS: Promotion[] = [
  {
    id: 'ceramics-3-for-2',
    kind: 'cheapest-free',
    label: 'Ceramics: 3 for 2',
    category: 'ceramics',
    groupSize: 3,
  },
  {
    id: 'textiles-15',
    kind: 'percent-off',
    label: '15% off textiles',
    category: 'textiles',
    percent: 15,
  },
  {
    id: 'welcome-10',
    kind: 'coupon',
    label: 'WELCOME10: $10 off',
    code: 'WELCOME10',
    amountCents: 1_000,
    minimumCents: 8_000,
  },
];

export const SHIPPING: ShippingRule = {
  flatCents: 1_200,
  freeFromCents: 15_000,
};
