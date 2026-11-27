import type { Category } from './catalog';
import { EMPTY_FILTER, type Filter, listingPath } from './facets';

/**
 * Which listing URLs a search engine should index.
 *
 * Faceted navigation multiplies URLs: four facets with a handful of values
 * each, times four sort orders, times pagination, is thousands of addresses
 * for a few dozen products. Left alone, a crawler spends its budget on
 * near-duplicates and the pages worth ranking are diluted among them. This
 * is the ?map= problem on VTEX stores, and the answer is the same anywhere:
 * decide on purpose which combinations deserve to be pages.
 *
 * The rule here:
 *
 *   - The category itself is indexed.
 *   - A single colour or a single material is indexed, because "brass
 *     lighting" and "stoneware ceramics" are things people search for.
 *   - Anything else (two values, two facets, a price band, the in-stock
 *     switch, a sort order) is noindex, follow. Crawlers still follow its
 *     links to products, but it is not offered as a page in its own right,
 *     and its canonical points to the nearest URL that is.
 *   - Later pages of an indexed listing are indexed with their own
 *     canonical. Pointing page 2 at page 1 would tell the engine the
 *     products on page 2 are not worth finding.
 *   - An empty listing is never indexed.
 */
export interface IndexPolicy {
  index: boolean;
  canonical: string;
  title: string;
  description: string;
}

export function listingPolicy(
  category: Category,
  filter: Filter,
  total: number,
  labelOf: (value: string) => string,
): IndexPolicy {
  const values = filter.color.length + filter.material.length;
  const single = values === 1 ? (filter.color[0] ? 'color' : 'material') : null;

  // The nearest listing worth indexing: the single facet value if there is
  // exactly one, otherwise the bare category.
  const landing: Filter = single ? { ...EMPTY_FILTER, [single]: filter[single] } : EMPTY_FILTER;
  const qualifier = single ? labelOf(filter[single][0]) : null;

  const name = qualifier ? `${qualifier} ${category.name.toLowerCase()}` : category.name;
  const title = filter.page > 1 ? `${name} · page ${filter.page}` : name;
  const description = qualifier
    ? `${qualifier} pieces from our ${category.name.toLowerCase()} range. ${category.description}`
    : category.description;

  const index = isIndexable(filter) && total > 0;
  return {
    index,
    canonical: listingPath(category.slug, index ? { ...landing, page: filter.page } : landing),
    title,
    description,
  };
}

/**
 * Whether a filter combination is one the store wants indexed, before
 * knowing how many products it holds. The listing uses this to mark links
 * to everything else rel="nofollow".
 */
export function isIndexable(filter: Filter): boolean {
  return (
    filter.color.length + filter.material.length <= 1 &&
    filter.price.length === 0 &&
    !filter.inStock &&
    filter.sort === 'featured'
  );
}
