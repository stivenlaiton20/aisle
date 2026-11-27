import Link from 'next/link';
import { ProductArt } from '@/components/ProductArt';
import { ProductCard } from '@/components/ProductCard';
import { categories, product, productsIn } from '@/domain/catalog';
import { PROMOTIONS } from '@/domain/store-rules';

const FEATURED = ['orbit-pendant-brass', 'tall-vase-sage', 'linen-throw-oat', 'three-leg-stool-oak'];

export default function Home() {
  const featured = FEATURED.map((slug) => product(slug)!);
  return (
    <>
      <section className="hero">
        <div>
          <h1 className="hero-title">Objects made slowly, for rooms lived in.</h1>
          <p className="hero-text">
            Lighting, ceramics, textiles and furniture from four small workshops. Every piece is made in small runs, so
            colours and stock change through the year.
          </p>
          <ul className="offers" aria-label="Current offers">
            {PROMOTIONS.map((promotion) => (
              <li key={promotion.id}>{promotion.label}</li>
            ))}
            <li>Free shipping over $150</li>
          </ul>
        </div>
        <div className="hero-art">
          <ProductArt product={featured[0]} />
        </div>
      </section>

      <section aria-labelledby="categories-heading" className="section">
        <h2 id="categories-heading" className="section-heading">
          Shop by room
        </h2>
        <ul className="tiles">
          {categories().map((category) => {
            const lead = productsIn(category.slug)[0];
            return (
              <li key={category.slug}>
                <Link href={`/c/${category.slug}`} className="tile">
                  <ProductArt product={lead} />
                  <span className="tile-name">{category.name}</span>
                  <span className="tile-text">{category.description}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="featured-heading" className="section">
        <h2 id="featured-heading" className="section-heading">
          From the workshops
        </h2>
        <ul className="grid">
          {featured.map((item) => (
            <ProductCard key={item.slug} product={item} />
          ))}
        </ul>
      </section>
    </>
  );
}
