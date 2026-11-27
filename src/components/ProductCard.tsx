import Link from 'next/link';
import type { Product } from '@/domain/catalog';
import { Price } from './Price';
import { ProductArt } from './ProductArt';

export function ProductCard({ product }: { product: Product }) {
  const soldOut = product.stock === 0;
  return (
    <li className="card">
      <Link href={`/p/${product.slug}`} className="card-link">
        <div className="card-art">
          <ProductArt product={product} />
          {soldOut && <span className="badge">Sold out</span>}
          {!soldOut && product.compareAtCents && <span className="badge badge-sale">Reduced</span>}
        </div>
        <div className="card-body">
          <span className="card-name">{product.name}</span>
          <span className="card-variant">{product.color}</span>
          <Price cents={product.priceCents} compareAtCents={product.compareAtCents} />
        </div>
      </Link>
    </li>
  );
}
