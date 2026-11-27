import Link from 'next/link';
import { itemCount } from '@/domain/cart';
import { readCart } from '@/lib/cart-session';

export async function CartBadge() {
  const count = itemCount(await readCart());
  return (
    <Link href="/cart" className="bag-link" aria-label={count === 0 ? 'Bag, empty' : `Bag, ${count} ${count === 1 ? 'item' : 'items'}`}>
      Bag
      {count > 0 && (
        <span className="bag-count" aria-hidden="true">
          {count}
        </span>
      )}
    </Link>
  );
}
