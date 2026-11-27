'use server';

import { addItem, removeItem, setCoupon, setQuantity } from '@/domain/cart';
import { product } from '@/domain/catalog';
import { readCart, writeCart } from '@/lib/cart-session';

/**
 * Server Actions are public endpoints: anything can POST to them, not only
 * the forms on these pages. Each one validates its input as if it came from
 * anywhere, because it can.
 */

export interface AddResult {
  status: 'idle' | 'added' | 'unavailable';
  message?: string;
}

export async function addToCart(_previous: AddResult, form: FormData): Promise<AddResult> {
  const slug = String(form.get('slug') ?? '');
  const quantity = Number(form.get('quantity') ?? 1);
  const found = product(slug);

  if (!found || !Number.isInteger(quantity) || quantity < 1) {
    return { status: 'unavailable', message: 'That item could not be added.' };
  }
  if (found.stock === 0) {
    return { status: 'unavailable', message: 'Sold out.' };
  }

  const cart = await readCart();
  const inCart = cart.items.find((item) => item.slug === slug)?.quantity ?? 0;
  if (inCart + quantity > found.stock) {
    return { status: 'unavailable', message: `Only ${found.stock} in stock, and ${inCart} already in your bag.` };
  }

  await writeCart(addItem(cart, slug, quantity));
  return { status: 'added', message: 'Added to your bag.' };
}

export async function updateQuantity(form: FormData): Promise<void> {
  const slug = String(form.get('slug') ?? '');
  const quantity = Number(form.get('quantity'));
  const found = product(slug);
  if (!found || !Number.isInteger(quantity)) return;

  const cart = await readCart();
  await writeCart(setQuantity(cart, slug, Math.min(quantity, found.stock)));
}

export async function removeLine(form: FormData): Promise<void> {
  const cart = await readCart();
  await writeCart(removeItem(cart, String(form.get('slug') ?? '')));
}

export async function applyCoupon(form: FormData): Promise<void> {
  const cart = await readCart();
  await writeCart(setCoupon(cart, String(form.get('code') ?? '')));
}

export async function removeCoupon(): Promise<void> {
  const cart = await readCart();
  await writeCart(setCoupon(cart, null));
}
