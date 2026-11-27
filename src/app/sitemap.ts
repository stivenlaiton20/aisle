import type { MetadataRoute } from 'next';
import { categories, products, productsIn } from '@/domain/catalog';
import { EMPTY_FILTER, listingPath, slug } from '@/domain/facets';
import { SITE_URL } from '@/lib/site';

/**
 * Lists exactly the URLs the indexing policy wants indexed: the home page,
 * each category, each single-colour and single-material listing, and every
 * product. Filter combinations that are noindex are left out, so the
 * sitemap and the robots tags never disagree.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const listings = categories().flatMap((category) => {
    const items = productsIn(category.slug);
    const facetValues = (key: 'color' | 'material') => [...new Set(items.map((item) => slug(item[key])))].sort();
    return [
      listingPath(category.slug),
      ...facetValues('color').map((value) => listingPath(category.slug, { ...EMPTY_FILTER, color: [value] })),
      ...facetValues('material').map((value) => listingPath(category.slug, { ...EMPTY_FILTER, material: [value] })),
    ];
  });

  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    ...listings.map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...products().map((product) => ({
      url: `${SITE_URL}/p/${product.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}
