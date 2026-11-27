import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { AddToCart } from '@/components/AddToCart';
import { Price } from '@/components/Price';
import { ProductArt } from '@/components/ProductArt';
import { ProductCard } from '@/components/ProductCard';
import { category as findCategory, product as findProduct, products, related } from '@/domain/catalog';
import { listingPath } from '@/domain/facets';
import { productJsonLd } from '@/lib/structured-data';

interface Props {
  params: Promise<{ slug: string }>;
}

/** Every product page is rendered at build time. */
export function generateStaticParams() {
  return products().map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = findProduct((await params).slug);
  if (!product) return {};
  const title = `${product.name}, ${product.color.toLowerCase()}`;
  return {
    title,
    description: product.description,
    alternates: { canonical: `/p/${product.slug}` },
    openGraph: { title, description: product.description, type: 'website' },
  };
}

/**
 * Every product is known at build time, so a direct visit gets the whole
 * page prerendered. The boundary is for client navigations, which share one
 * shell across all products: the outline shows at once and the product
 * fills it in.
 */
export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<ProductFallback />}>
      <ProductDetails params={params} />
    </Suspense>
  );
}

async function ProductDetails({ params }: Props) {
  const product = findProduct((await params).slug);
  // The proxy answers unknown slugs with a 404 before this renders.
  if (!product) notFound();
  const category = findCategory(product.category)!;
  const variants = products().filter((other) => other.name === product.name && other.category === product.category);

  return (
    <>
      <script
        type="application/ld+json"
        // JSON-LD is data, but it sits inside HTML. Escaping "<" keeps a
        // product description containing "</script>" from ending the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(product, category)).replace(/</g, '\\u003c') }}
      />
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href={listingPath(category.slug)}>{category.name}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <article className="pdp">
        <div className="pdp-art">
          <ProductArt product={product} />
        </div>
        <div className="pdp-info">
          <p className="pdp-maker">{product.maker}</p>
          <h1 className="pdp-title">{product.name}</h1>
          <Price cents={product.priceCents} compareAtCents={product.compareAtCents} large />

          {variants.length > 1 && (
            <div className="variants">
              <p className="variants-label">
                Colour: <strong>{product.color}</strong>
              </p>
              <ul className="variant-list">
                {variants.map((variant) => (
                  <li key={variant.slug}>
                    <Link
                      href={`/p/${variant.slug}`}
                      className="variant"
                      aria-current={variant.slug === product.slug ? 'true' : undefined}
                      aria-label={variant.color}
                      title={variant.color}
                    >
                      <ProductArt product={variant} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="pdp-description">{product.description}</p>
          <AddToCart slug={product.slug} stock={product.stock} />
          <p className="stock-note">
            {product.stock === 0 ? 'Sold out. More are being made.' : product.stock <= 3 ? `Only ${product.stock} left.` : 'In stock, ships in 2 to 4 days.'}
          </p>

          <h2 className="pdp-subheading">Details</h2>
          <ul className="details">
            {product.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        </div>
      </article>

      <section className="section" aria-labelledby="related-heading">
        <h2 id="related-heading" className="section-heading">
          More {category.name.toLowerCase()}
        </h2>
        <ul className="grid">
          {related(product).map((item) => (
            <ProductCard key={item.slug} product={item} />
          ))}
        </ul>
      </section>
    </>
  );
}

function ProductFallback() {
  return (
    <div aria-busy="true">
      <div className="breadcrumb text-placeholder">
        <span className="line line-short" />
      </div>
      <div className="pdp">
        <div className="card-placeholder" />
        <div className="pdp-info text-placeholder">
          <span className="line line-short" />
          <span className="line line-title" />
          <span className="line line-short" />
          <span className="line" />
          <span className="line" />
        </div>
      </div>
    </div>
  );
}
