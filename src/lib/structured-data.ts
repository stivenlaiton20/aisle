import type { Category, Product } from '@/domain/catalog';
import { SITE_URL } from './site';

/**
 * schema.org Product and BreadcrumbList. These are what let a search engine
 * show price, availability and the category path under the result, and
 * they must agree with what the page shows: a price in the markup that
 * differs from the visible one is a reason to drop the rich result.
 */
export function productJsonLd(product: Product, category: Category) {
  const url = `${SITE_URL}/p/${product.slug}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: `${product.name}, ${product.color}`,
      description: product.description,
      sku: product.slug,
      color: product.color,
      material: product.material,
      brand: { '@type': 'Brand', name: product.maker },
      offers: {
        '@type': 'Offer',
        url,
        priceCurrency: 'USD',
        price: (product.priceCents / 100).toFixed(2),
        availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: category.name, item: `${SITE_URL}/c/${category.slug}` },
        { '@type': 'ListItem', position: 3, name: product.name, item: url },
      ],
    },
  ];
}
