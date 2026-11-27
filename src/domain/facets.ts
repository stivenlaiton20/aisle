import type { CategorySlug, Product } from './catalog';
import { productsIn } from './catalog';

/**
 * Faceted navigation for a category listing.
 *
 * The URL is the state: /c/lighting?color=black,brass&price=150-300&sort=price-asc
 * Values within a facet are combined with OR, facets with AND, which is what
 * a shopper expects from a row of checkboxes.
 *
 * Every filter has exactly one URL. Values are lower case, de-duplicated and
 * sorted, parameters come in a fixed order, and defaults are left out, so
 * "?color=brass,black" and "?color=black&color=brass" cannot become two
 * pages with the same content. See normaliseQuery and the proxy that
 * redirects to its result.
 */

export type FacetKey = 'color' | 'material' | 'price';

export const SORTS = ['featured', 'price-asc', 'price-desc', 'name'] as const;
export type Sort = (typeof SORTS)[number];

export const PRICE_BANDS = [
  { value: 'under-50', label: 'Under $50', min: 0, max: 5_000 },
  { value: '50-150', label: '$50 to $150', min: 5_000, max: 15_000 },
  { value: '150-300', label: '$150 to $300', min: 15_000, max: 30_000 },
  { value: 'over-300', label: 'Over $300', min: 30_000, max: Infinity },
] as const;

export const PAGE_SIZE = 12;

export interface Filter {
  color: string[];
  material: string[];
  price: string[];
  inStock: boolean;
  sort: Sort;
  page: number;
}

export const EMPTY_FILTER: Filter = { color: [], material: [], price: [], inStock: false, sort: 'featured', page: 1 };

export type RawQuery = Record<string, string | string[] | undefined>;

export function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function valuesOf(query: RawQuery, key: string): string[] {
  const raw = query[key];
  const joined = Array.isArray(raw) ? raw.join(',') : (raw ?? '');
  return joined
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Reads a query into a filter, keeping only values that exist in this
 * category. A link to a colour that has sold out of the range, or a hand
 * edited URL, degrades to the nearest real listing instead of an error.
 */
export function parseFilter(category: CategorySlug, query: RawQuery): Filter {
  const products = productsIn(category);
  const known = (key: 'color' | 'material') => new Set(products.map((product) => slug(product[key])));
  const keep = (values: string[], allowed: Set<string> | readonly string[]) =>
    [...new Set(values.filter((value) => (allowed instanceof Set ? allowed.has(value) : allowed.includes(value))))].sort();

  const sort = valuesOf(query, 'sort')[0];
  const page = Number(valuesOf(query, 'page')[0] ?? '1');

  return {
    color: keep(valuesOf(query, 'color'), known('color')),
    material: keep(valuesOf(query, 'material'), known('material')),
    price: keep(
      valuesOf(query, 'price'),
      PRICE_BANDS.map((band) => band.value),
    ),
    inStock: valuesOf(query, 'stock')[0] === 'in',
    sort: (SORTS as readonly string[]).includes(sort ?? '') ? (sort as Sort) : 'featured',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** The one query string for a filter, without the leading "?". */
export function toQuery(filter: Filter): string {
  const parts: string[] = [];
  if (filter.color.length) parts.push(`color=${filter.color.join(',')}`);
  if (filter.material.length) parts.push(`material=${filter.material.join(',')}`);
  if (filter.price.length) parts.push(`price=${filter.price.join(',')}`);
  if (filter.inStock) parts.push('stock=in');
  if (filter.sort !== 'featured') parts.push(`sort=${filter.sort}`);
  if (filter.page > 1) parts.push(`page=${filter.page}`);
  return parts.join('&');
}

export function listingPath(category: CategorySlug, filter: Filter = EMPTY_FILTER): string {
  const query = toQuery(filter);
  return query ? `/c/${category}?${query}` : `/c/${category}`;
}

/**
 * The canonical form of a raw query string, or null when it already is
 * canonical. The proxy redirects to the result with a 308.
 *
 * A page past the end goes to the last page that exists. That is what an
 * old link to page 3 becomes once a few products sell out, and sending it
 * somewhere useful beats a 404 for a listing that is still there.
 */
export function normaliseQuery(category: CategorySlug, search: string): string | null {
  const params = new URLSearchParams(search);
  const query: RawQuery = {};
  for (const key of new Set(params.keys())) query[key] = params.getAll(key);

  const filter = parseFilter(category, query);
  const { pages } = buildListing(category, filter);
  const canonical = toQuery(filter.page > pages ? { ...filter, page: pages } : filter);
  const current = search.startsWith('?') ? search.slice(1) : search;
  return decodeURIComponent(current) === canonical ? null : canonical;
}

/** Changes one facet and goes back to the first page, which is where a new filter must start. */
export function toggle(filter: Filter, key: FacetKey, value: string): Filter {
  const current = filter[key];
  const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value].sort();
  return { ...filter, [key]: next, page: 1 };
}

function matches(product: Product, filter: Filter, ignore?: FacetKey | 'stock'): boolean {
  if (ignore !== 'color' && filter.color.length && !filter.color.includes(slug(product.color))) return false;
  if (ignore !== 'material' && filter.material.length && !filter.material.includes(slug(product.material))) return false;
  if (ignore !== 'price' && filter.price.length) {
    const inBand = PRICE_BANDS.some(
      (band) => filter.price.includes(band.value) && product.priceCents >= band.min && product.priceCents < band.max,
    );
    if (!inBand) return false;
  }
  if (ignore !== 'stock' && filter.inStock && product.stock === 0) return false;
  return true;
}

const comparators: Record<Sort, ((a: Product, b: Product) => number) | null> = {
  featured: null,
  'price-asc': (a, b) => a.priceCents - b.priceCents,
  'price-desc': (a, b) => b.priceCents - a.priceCents,
  name: (a, b) => a.name.localeCompare(b.name) || a.color.localeCompare(b.color),
};

export interface FacetOption {
  value: string;
  label: string;
  count: number;
  selected: boolean;
}

export interface Listing {
  products: Product[];
  total: number;
  pages: number;
  facets: Record<FacetKey, FacetOption[]>;
  inStockCount: number;
}

/**
 * Applies the filter and computes the facet counts.
 *
 * Each facet is counted with every filter applied except its own. With
 * "black" selected, the colour facet still shows how many brass items there
 * are, because ticking brass would add them, not narrow to them. Counting a
 * facet against itself would show zero for every other colour, which tells
 * the shopper nothing.
 */
export function buildListing(category: CategorySlug, filter: Filter): Listing {
  const all = productsIn(category);
  const filtered = all.filter((product) => matches(product, filter));
  const compare = comparators[filter.sort];
  const sorted = compare ? [...filtered].sort(compare) : filtered;

  const options = (key: 'color' | 'material'): FacetOption[] => {
    const base = all.filter((product) => matches(product, filter, key));
    const labels = new Map(all.map((product) => [slug(product[key]), product[key]]));
    return [...labels.entries()]
      .map(([value, label]) => ({
        value,
        label,
        count: base.filter((product) => slug(product[key]) === value).length,
        selected: filter[key].includes(value),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  };

  const priceBase = all.filter((product) => matches(product, filter, 'price'));
  const price = PRICE_BANDS.map((band) => ({
    value: band.value,
    label: band.label,
    count: priceBase.filter((product) => product.priceCents >= band.min && product.priceCents < band.max).length,
    selected: filter.price.includes(band.value),
  }));

  const start = (filter.page - 1) * PAGE_SIZE;
  return {
    products: sorted.slice(start, start + PAGE_SIZE),
    total: sorted.length,
    pages: Math.max(1, Math.ceil(sorted.length / PAGE_SIZE)),
    facets: { color: options('color'), material: options('material'), price },
    inStockCount: all.filter((product) => matches(product, filter, 'stock') && product.stock > 0).length,
  };
}
