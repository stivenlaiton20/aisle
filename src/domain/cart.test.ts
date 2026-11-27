import { describe, expect, it } from 'vitest';
import {
  addItem,
  decodeCart,
  EMPTY_CART,
  encodeCart,
  itemCount,
  MAX_LINES,
  MAX_QUANTITY,
  removeItem,
  setCoupon,
  setQuantity,
  type CartState,
} from './cart';

const SECRET = 'test-secret-with-enough-entropy-0123456789';

describe('cart operations', () => {
  it('adds, merges, updates and removes lines', () => {
    let cart = addItem(EMPTY_CART, 'mug', 2);
    cart = addItem(cart, 'mug', 1);
    cart = addItem(cart, 'vase');
    expect(cart.items).toEqual([
      { slug: 'mug', quantity: 3 },
      { slug: 'vase', quantity: 1 },
    ]);
    expect(itemCount(cart)).toBe(4);

    cart = setQuantity(cart, 'mug', 0);
    expect(cart.items).toEqual([{ slug: 'vase', quantity: 1 }]);
    expect(removeItem(cart, 'vase').items).toEqual([]);
  });

  it('caps quantities and the number of lines', () => {
    expect(addItem(EMPTY_CART, 'mug', 50).items[0].quantity).toBe(MAX_QUANTITY);
    let cart = EMPTY_CART;
    for (let i = 0; i < MAX_LINES + 5; i++) cart = addItem(cart, `item-${i}`);
    expect(cart.items).toHaveLength(MAX_LINES);
  });

  it('normalises coupon codes', () => {
    expect(setCoupon(EMPTY_CART, '  welcome10 ').coupon).toBe('WELCOME10');
    expect(setCoupon(EMPTY_CART, '   ').coupon).toBeNull();
  });
});

describe('cart cookie', () => {
  const cart = setCoupon(addItem(EMPTY_CART, 'tall-vase-sage', 2), 'WELCOME10');

  it('round-trips through the cookie', () => {
    expect(decodeCart(encodeCart(cart, SECRET), SECRET)).toEqual(cart);
  });

  it('drops a cookie whose payload was edited', () => {
    const [, signature] = encodeCart(cart, SECRET).split('.');
    const forged = Buffer.from(JSON.stringify({ items: [{ slug: 'tall-vase-sage', quantity: 9 }], coupon: null })).toString(
      'base64url',
    );
    expect(decodeCart(`${forged}.${signature}`, SECRET)).toEqual(EMPTY_CART);
  });

  it('drops a cookie signed with another secret, or malformed', () => {
    expect(decodeCart(encodeCart(cart, 'another-secret'), SECRET)).toEqual(EMPTY_CART);
    expect(decodeCart('garbage', SECRET)).toEqual(EMPTY_CART);
    expect(decodeCart(undefined, SECRET)).toEqual(EMPTY_CART);
  });

  it('re-checks the contents of a correctly signed cookie', () => {
    // A cookie this server signed, written by an older release or by a bug.
    const odd = { items: [{ slug: '../etc', quantity: 1 }, { slug: 'mug', quantity: 99 }, 'junk'], coupon: 7 };
    const cookie = encodeCart(odd as unknown as CartState, SECRET);
    expect(decodeCart(cookie, SECRET)).toEqual({ items: [{ slug: 'mug', quantity: MAX_QUANTITY }], coupon: null });
  });
});
