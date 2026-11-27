import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * The cart lives in a cookie, so the store needs no database to remember it.
 *
 * The cookie holds slugs, quantities and the coupon code, never prices.
 * Prices are looked up in the catalog on every request, so editing the
 * cookie cannot change what anything costs. It is signed anyway: a cookie
 * that was tampered with is dropped whole instead of being parsed, and the
 * limits below hold no matter what a client sends.
 */

export interface CartItem {
  slug: string;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
  coupon: string | null;
}

export const EMPTY_CART: CartState = { items: [], coupon: null };

export const MAX_LINES = 20;
export const MAX_QUANTITY = 10;

export function addItem(cart: CartState, slug: string, quantity = 1): CartState {
  const existing = cart.items.find((item) => item.slug === slug);
  if (existing) return setQuantity(cart, slug, existing.quantity + quantity);
  if (cart.items.length >= MAX_LINES) return cart;
  return { ...cart, items: [...cart.items, { slug, quantity: clamp(quantity) }] };
}

/** Setting a quantity of zero removes the line. */
export function setQuantity(cart: CartState, slug: string, quantity: number): CartState {
  if (quantity <= 0) return removeItem(cart, slug);
  return {
    ...cart,
    items: cart.items.map((item) => (item.slug === slug ? { ...item, quantity: clamp(quantity) } : item)),
  };
}

export function removeItem(cart: CartState, slug: string): CartState {
  return { ...cart, items: cart.items.filter((item) => item.slug !== slug) };
}

export function setCoupon(cart: CartState, code: string | null): CartState {
  const cleaned = code?.trim().toUpperCase().slice(0, 32) || null;
  return { ...cart, coupon: cleaned };
}

export function itemCount(cart: CartState): number {
  return cart.items.reduce((sum, item) => sum + item.quantity, 0);
}

function clamp(quantity: number): number {
  return Math.max(1, Math.min(MAX_QUANTITY, Math.floor(quantity)));
}

/** `<payload>.<signature>`, both base64url. */
export function encodeCart(cart: CartState, secret: string): string {
  const payload = Buffer.from(JSON.stringify(cart)).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

export function decodeCart(value: string | undefined, secret: string): CartState {
  if (!value) return EMPTY_CART;
  const [payload, signature] = value.split('.');
  if (!payload || !signature) return EMPTY_CART;

  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return EMPTY_CART;

  try {
    return sanitise(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')));
  } catch {
    return EMPTY_CART;
  }
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

/**
 * A valid signature means the cookie came from this server, not that its
 * contents are sensible: an older release may have written it. The shape
 * and limits are checked again.
 */
function sanitise(raw: unknown): CartState {
  if (typeof raw !== 'object' || raw === null) return EMPTY_CART;
  const { items, coupon } = raw as { items?: unknown; coupon?: unknown };
  const clean: CartItem[] = [];
  if (Array.isArray(items)) {
    for (const item of items.slice(0, MAX_LINES)) {
      const { slug, quantity } = (item ?? {}) as { slug?: unknown; quantity?: unknown };
      if (typeof slug === 'string' && /^[a-z0-9-]{1,80}$/.test(slug) && typeof quantity === 'number' && quantity > 0) {
        clean.push({ slug, quantity: clamp(quantity) });
      }
    }
  }
  return { items: clean, coupon: typeof coupon === 'string' ? coupon.slice(0, 32) : null };
}
