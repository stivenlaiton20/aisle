import { NextResponse, type NextRequest } from 'next/server';
import { category, product } from './domain/catalog';
import { normaliseQuery } from './domain/facets';

/**
 * Runs before the catalog routes render, while the status code can still be
 * chosen.
 *
 * Pages stream: the static shell goes out first and the parts that read the
 * URL follow. By the time a page component finds that a slug does not exist,
 * a 200 has already been sent, and the visitor gets a "not found" page that
 * search engines record as a soft 404. Unknown slugs are answered here
 * instead, with a real 404.
 *
 * Listing URLs are also sent to their one canonical form with a permanent
 * redirect: parameters in a fixed order, values sorted, defaults and unknown
 * parameters dropped, a page past the end moved to the last page. The
 * canonical tag already tells search engines which URL counts; redirecting
 * means the duplicate never renders, shared links consolidate on one
 * address, and a CDN caches one copy of each listing.
 */
export function proxy(request: NextRequest) {
  const [, section, slug = ''] = request.nextUrl.pathname.split('/');

  if (section === 'p') {
    return product(slug) ? NextResponse.next() : notFound(request);
  }

  const known = category(slug);
  if (!known) return notFound(request);
  if (!request.nextUrl.search) return NextResponse.next();

  const canonical = normaliseQuery(known.slug, request.nextUrl.search);
  if (canonical === null) return NextResponse.next();

  const target = request.nextUrl.clone();
  target.search = canonical;
  return NextResponse.redirect(target, 308);
}

/**
 * Renders the app's not-found page with a 404. Folders whose names start
 * with an underscore are never routes, so nothing can ever be served at
 * this path by mistake.
 */
function notFound(request: NextRequest) {
  return NextResponse.rewrite(new URL('/_missing', request.url), { status: 404 });
}

export const config = {
  matcher: ['/c/:category', '/p/:slug'],
};
