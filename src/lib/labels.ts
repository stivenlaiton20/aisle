import { productsIn, type CategorySlug } from '@/domain/catalog';
import { PRICE_BANDS, slug } from '@/domain/facets';

/** Maps a facet value in a URL ("brass", "50-150") back to its label ("Brass", "$50 to $150"). */
export function labelFor(category: CategorySlug): (value: string) => string {
  const labels = new Map<string, string>();
  for (const product of productsIn(category)) {
    labels.set(slug(product.color), product.color);
    labels.set(slug(product.material), product.material);
  }
  for (const band of PRICE_BANDS) labels.set(band.value, band.label);
  return (value) => labels.get(value) ?? value;
}
