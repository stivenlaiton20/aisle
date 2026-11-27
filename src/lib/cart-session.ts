import 'server-only';
import { cookies } from 'next/headers';
import { decodeCart, encodeCart, type CartState } from '@/domain/cart';
import { product } from '@/domain/catalog';
import { priceCart, type CartLine, type PricedCart } from '@/domain/promotions';
import { PROMOTIONS, SHIPPING } from '@/domain/store-rules';

const COOKIE = 'aisle_cart';
const THIRTY_DAYS = 60 * 60 * 24 * 30;

/**
 * The signing secret. Production refuses to start a request without one: a
 * missing secret would otherwise fall back to something guessable, and the
 * failure would be silent.
 */
function secret(): string {
  const value = process.env.AISLE_CART_SECRET;
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AISLE_CART_SECRET must be set to at least 32 characters');
  }
  return 'development-only-cart-secret-not-for-production';
}

export async function readCart(): Promise<CartState> {
  const store = await cookies();
  return decodeCart(store.get(COOKIE)?.value, secret());
}

export async function writeCart(cart: CartState): Promise<void> {
  const store = await cookies();
  if (cart.items.length === 0 && !cart.coupon) {
    store.delete(COOKIE);
    return;
  }
  store.set(COOKIE, encodeCart(cart, secret()), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: THIRTY_DAYS,
  });
}

/**
 * Prices the cart from the catalog as it is now. A product that has left the
 * catalog is dropped; its slug in an old cookie is not an error.
 */
export function price(cart: CartState): PricedCart {
  const lines: CartLine[] = cart.items.flatMap((item) => {
    const found = product(item.slug);
    if (!found) return [];
    return [
      {
        slug: found.slug,
        name: found.name,
        category: found.category,
        unitCents: found.priceCents,
        quantity: Math.min(item.quantity, Math.max(found.stock, 0)),
      },
    ];
  });
  return priceCart(
    lines.filter((line) => line.quantity > 0),
    PROMOTIONS,
    SHIPPING,
    cart.coupon,
  );
}

