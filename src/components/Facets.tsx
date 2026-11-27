import Link from 'next/link';
import type { CategorySlug } from '@/domain/catalog';
import {
  type FacetKey,
  type FacetOption,
  type Filter,
  listingPath,
  type Listing,
  type Sort,
  toggle,
} from '@/domain/facets';
import { isIndexable } from '@/domain/seo';

/**
 * Every filter is a plain link to the URL of the filtered listing, not a
 * checkbox wired to client state. Crawlers can follow it, it can be opened
 * in a new tab or shared, and the browser's back button undoes it.
 *
 * Links to listings the indexing policy will not index carry rel="nofollow",
 * so crawl budget is spent on the pages meant to rank rather than on every
 * combination of checkboxes.
 */

function FacetGroup({
  title,
  facet,
  options,
  category,
  filter,
}: {
  title: string;
  facet: FacetKey;
  options: FacetOption[];
  category: CategorySlug;
  filter: Filter;
}) {
  return (
    <section className="facet" aria-labelledby={`facet-${facet}`}>
      <h2 id={`facet-${facet}`} className="facet-title">
        {title}
      </h2>
      <ul>
        {options.map((option) => {
          const target = toggle(filter, facet, option.value);
          const disabled = option.count === 0 && !option.selected;
          const content = (
            <>
              <span className="checkbox" data-checked={option.selected} aria-hidden="true" />
              <span className="facet-label">{option.label}</span>
              <span className="facet-count">{option.count}</span>
              {option.selected && <span className="sr-only">, selected</span>}
            </>
          );
          return (
            <li key={option.value}>
              {disabled ? (
                <span className="facet-option facet-option-disabled">{content}</span>
              ) : (
                <Link
                  href={listingPath(category, target)}
                  className="facet-option"
                  rel={isIndexable(target) ? undefined : 'nofollow'}
                  scroll={false}
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function FacetPanel({ category, filter, listing }: { category: CategorySlug; filter: Filter; listing: Listing }) {
  const stockTarget = { ...filter, inStock: !filter.inStock, page: 1 };
  return (
    <aside className="facets" aria-label="Filters">
      <FacetGroup title="Colour" facet="color" options={listing.facets.color} category={category} filter={filter} />
      <FacetGroup title="Material" facet="material" options={listing.facets.material} category={category} filter={filter} />
      <FacetGroup title="Price" facet="price" options={listing.facets.price} category={category} filter={filter} />
      <section className="facet" aria-labelledby="facet-stock">
        <h2 id="facet-stock" className="facet-title">
          Availability
        </h2>
        <Link href={listingPath(category, stockTarget)} className="facet-option" rel="nofollow" scroll={false}>
          <span className="checkbox" data-checked={filter.inStock} aria-hidden="true" />
          <span className="facet-label">In stock only</span>
          <span className="facet-count">{listing.inStockCount}</span>
          {filter.inStock && <span className="sr-only">, selected</span>}
        </Link>
      </section>
    </aside>
  );
}

const SORT_LABELS: Record<Sort, string> = {
  featured: 'Featured',
  'price-asc': 'Price, low to high',
  'price-desc': 'Price, high to low',
  name: 'Name',
};

export function SortOptions({ category, filter }: { category: CategorySlug; filter: Filter }) {
  return (
    <nav aria-label="Sort" className="sort">
      <span className="sort-label">Sort</span>
      {(Object.keys(SORT_LABELS) as Sort[]).map((sort) => (
        <Link
          key={sort}
          href={listingPath(category, { ...filter, sort, page: 1 })}
          aria-current={filter.sort === sort ? 'true' : undefined}
          rel={sort === 'featured' ? undefined : 'nofollow'}
          scroll={false}
        >
          {SORT_LABELS[sort]}
        </Link>
      ))}
    </nav>
  );
}

export function SelectedFilters({
  category,
  filter,
  label,
}: {
  category: CategorySlug;
  filter: Filter;
  label: (value: string) => string;
}) {
  const chips = (['color', 'material', 'price'] as const).flatMap((facet) =>
    filter[facet].map((value) => ({ facet, value })),
  );
  if (chips.length === 0 && !filter.inStock) return null;

  return (
    <ul className="chips" aria-label="Active filters">
      {chips.map(({ facet, value }) => (
        <li key={`${facet}-${value}`}>
          <Link href={listingPath(category, toggle(filter, facet, value))} className="chip" scroll={false}>
            {label(value)}
            <span aria-hidden="true">×</span>
            <span className="sr-only"> (remove)</span>
          </Link>
        </li>
      ))}
      {filter.inStock && (
        <li>
          <Link href={listingPath(category, { ...filter, inStock: false, page: 1 })} className="chip" scroll={false}>
            In stock only <span aria-hidden="true">×</span>
            <span className="sr-only"> (remove)</span>
          </Link>
        </li>
      )}
      <li>
        <Link href={listingPath(category, { ...filter, color: [], material: [], price: [], inStock: false, page: 1 })} className="chip-clear">
          Clear all
        </Link>
      </li>
    </ul>
  );
}

export function Pagination({ category, filter, pages }: { category: CategorySlug; filter: Filter; pages: number }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="pagination">
      {Array.from({ length: pages }, (_, i) => i + 1).map((page) => (
        <Link
          key={page}
          href={listingPath(category, { ...filter, page })}
          aria-current={page === filter.page ? 'page' : undefined}
        >
          {page}
        </Link>
      ))}
    </nav>
  );
}
