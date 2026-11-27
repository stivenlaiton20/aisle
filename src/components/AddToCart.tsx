'use client';

import { useActionState } from 'react';
import { addToCart, type AddResult } from '@/app/cart/actions';

/**
 * A form that posts to a Server Action. It works before JavaScript has
 * loaded, and once it has, the button reports progress and the result
 * without a page load.
 */
export function AddToCart({ slug, stock }: { slug: string; stock: number }) {
  const [result, action, pending] = useActionState<AddResult, FormData>(addToCart, { status: 'idle' });
  const soldOut = stock === 0;

  return (
    <form action={action} className="add-to-cart">
      <input type="hidden" name="slug" value={slug} />
      <label className="quantity">
        <span className="sr-only">Quantity</span>
        <select name="quantity" defaultValue="1" disabled={soldOut}>
          {Array.from({ length: Math.max(1, Math.min(stock, 5)) }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="button button-primary" disabled={soldOut || pending}>
        {soldOut ? 'Sold out' : pending ? 'Adding…' : 'Add to bag'}
      </button>
      <p className="form-message" role="status" data-status={result.status}>
        {result.message}
      </p>
    </form>
  );
}
