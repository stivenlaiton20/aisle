import { CATEGORIES, PRODUCTS } from '../data/catalog';
import type { Cents } from './money';

export type CategorySlug = 'lighting' | 'ceramics' | 'textiles' | 'furniture';

export interface Category {
  slug: CategorySlug;
  name: string;
  /** One sentence for the listing header and the meta description. */
  description: string;
}

export type Shape =
  | 'pendant'
  | 'table-lamp'
  | 'floor-lamp'
  | 'vase'
  | 'bowl'
  | 'mug'
  | 'plate'
  | 'throw'
  | 'cushion'
  | 'rug'
  | 'stool'
  | 'chair'
  | 'shelf';

export interface Product {
  slug: string;
  name: string;
  category: CategorySlug;
  maker: string;
  description: string;
  priceCents: Cents;
  /** The previous price, shown struck through, when the item is reduced. */
  compareAtCents?: Cents;
  color: string;
  material: string;
  stock: number;
  /** How the product is drawn. There are no photographs in this demo. */
  shape: Shape;
  details: string[];
}

export function categories(): readonly Category[] {
  return CATEGORIES;
}

export function category(slug: string): Category | undefined {
  return CATEGORIES.find((candidate) => candidate.slug === slug);
}

export function products(): readonly Product[] {
  return PRODUCTS;
}

export function productsIn(slug: CategorySlug): Product[] {
  return PRODUCTS.filter((product) => product.category === slug);
}

export function product(slug: string): Product | undefined {
  return PRODUCTS.find((candidate) => candidate.slug === slug);
}

/** Other products from the same category, the closest in price first. */
export function related(of: Product, count = 4): Product[] {
  return productsIn(of.category)
    .filter((candidate) => candidate.slug !== of.slug)
    .sort((a, b) => Math.abs(a.priceCents - of.priceCents) - Math.abs(b.priceCents - of.priceCents))
    .slice(0, count);
}
