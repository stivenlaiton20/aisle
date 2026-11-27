import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';
import { CartBadge } from '@/components/CartBadge';
import { categories } from '@/domain/catalog';
import { SITE_URL } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'aisle · objects for the home', template: '%s · aisle' },
  description: 'Lighting, ceramics, textiles and furniture from small workshops.',
  openGraph: { siteName: 'aisle', type: 'website' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <header className="site-header">
          <div className="site-header-inner">
            <Link href="/" className="logo">
              aisle
            </Link>
            <nav aria-label="Categories" className="site-nav">
              {categories().map((category) => (
                <Link key={category.slug} href={`/c/${category.slug}`}>
                  {category.name}
                </Link>
              ))}
            </nav>
            {/* The one part of the header that differs per visitor. It is
                rendered per request and streamed into a static shell, so it
                does not make every page dynamic. */}
            <Suspense fallback={<span className="bag-link bag-link-pending">Bag</span>}>
              <CartBadge />
            </Suspense>
          </div>
        </header>
        <main id="main" className="site-main">
          {children}
        </main>
        <footer className="site-footer">
          <p>
            aisle is a demonstration store. Nothing here is for sale, and the products are drawn rather than
            photographed.
          </p>
        </footer>
      </body>
    </html>
  );
}
