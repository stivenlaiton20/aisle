import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { FacetPanel, Pagination, SelectedFilters, SortOptions } from '@/components/Facets';
import { ProductCard } from '@/components/ProductCard';
import { categories, category as findCategory, type Category } from '@/domain/catalog';
import { buildListing, parseFilter, type RawQuery } from '@/domain/facets';
import { listingPolicy } from '@/domain/seo';
import { labelFor } from '@/lib/labels';

interface Props {
  params: Promise<{ category: string }>;
  searchParams: Promise<RawQuery>;
}

export function generateStaticParams() {
  return categories().map((category) => ({ category: category.slug }));
}

/**
 * Title, canonical and robots follow the indexing policy in domain/seo.ts.
 * They depend on the query string, so they are resolved per request, like
 * the listing itself.
 */
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const category = findCategory((await params).category);
  if (!category) return {};

  const filter = parseFilter(category.slug, await searchParams);
  const { total } = buildListing(category.slug, filter);
  const policy = listingPolicy(category, filter, total, labelFor(category.slug));

  return {
    title: policy.title,
    description: policy.description,
    alternates: { canonical: policy.canonical },
    robots: policy.index ? undefined : { index: false, follow: true },
  };
}

/**
 * Two boundaries, one per kind of URL data. The category comes from the
 * path and is known at build time, so on a direct visit its header is part
 * of the prerendered shell. The listing depends on the query string and
 * streams in per request. On a client navigation between categories the
 * shell is shared by every category, so the outer fallback shows until the
 * new one resolves.
 */
export default function CategoryPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<ListingFallback />}>
      <CategoryListing params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CategoryListing({ params, searchParams }: Props) {
  const category = findCategory((await params).category);
  // The proxy answers unknown categories with a 404 before this renders.
  if (!category) notFound();

  return (
    <>
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{category.name}</span>
      </nav>
      <Suspense fallback={<ListingFallback category={category} />}>
        <Listing category={category} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Listing({ category, searchParams }: { category: Category; searchParams: Promise<RawQuery> }) {
  // The proxy has already moved a page past the end to the last page.
  const filter = parseFilter(category.slug, await searchParams);
  const listing = buildListing(category.slug, filter);

  const label = labelFor(category.slug);
  const policy = listingPolicy(category, { ...filter, page: 1 }, listing.total, label);

  return (
    <div className="listing">
      <div className="listing-head">
        <div>
          <h1 className="listing-title">{policy.title}</h1>
          <p className="listing-intro">{category.description}</p>
        </div>
        <SortOptions category={category.slug} filter={filter} />
      </div>

      <FacetPanel category={category.slug} filter={filter} listing={listing} />

      <section className="listing-results" aria-label="Products">
        <div className="results-bar">
          <p className="results-count" role="status">
            {listing.total} {listing.total === 1 ? 'item' : 'items'}
          </p>
          <SelectedFilters category={category.slug} filter={filter} label={label} />
        </div>
        {listing.products.length === 0 ? (
          <p className="empty">Nothing matches these filters. Try removing one.</p>
        ) : (
          <ul className="grid">
            {listing.products.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </ul>
        )}
        <Pagination category={category.slug} filter={filter} pages={listing.pages} />
      </section>
    </div>
  );
}

function ListingFallback({ category }: { category?: Category }) {
  return (
    <div className="listing" aria-busy="true">
      <div className="listing-head">
        {category ? (
          <div>
            <p className="listing-title">{category.name}</p>
            <p className="listing-intro">{category.description}</p>
          </div>
        ) : (
          <div className="text-placeholder">
            <span className="line line-title" />
            <span className="line" />
          </div>
        )}
      </div>
      <div className="facets" />
      <div className="listing-results">
        <ul className="grid">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="card card-placeholder" />
          ))}
        </ul>
      </div>
    </div>
  );
}
