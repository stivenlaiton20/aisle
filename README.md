# aisle

A storefront in Next.js: faceted navigation with a deliberate indexing
policy, product pages prerendered with structured data, a bag kept in a
signed cookie, and a promotions engine whose rules are written down and
tested.

| | |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components, Partial Prefetching), React 19, TypeScript |
| State | The bag lives in a signed cookie. No database |
| Tests | Vitest for the domain, Playwright against the production build on desktop and phone sizes |
| Delivery | Docker (standalone output, distroless), Kubernetes with Kustomize, GitHub Actions |

## Run it

Node 22.

```bash
npm install
npm run dev
```

Open <http://localhost:3100>. Some things to try:

- In **Lighting**, tick Brass and then Black. The address bar holds the
  filter, the back button undoes it, and the page source shows which of the
  two listings is offered to search engines.
- Visit `/c/lighting?color=Brass&color=black&utm_source=mail`. It redirects
  to `/c/lighting?color=black,brass`, the one spelling of that filter.
- Put three mugs in the bag for "3 for 2", then try the code `WELCOME10`,
  which needs an $80 order. Shipping is free from $150.

The production build, served the way the container serves it:

```bash
npm run build
npm start
```

With Docker, the image itself, read-only as it runs in the cluster:

```bash
docker compose up --build
```

## Design

```
src/
  domain/      the rules, with no Next.js in them: money, catalog, facets,
               the indexing policy, promotions, the cart cookie
  data/        the catalog; in a real store it comes from the commerce platform
  lib/         where the rules meet the request: cookie session, site origin,
               structured data
  app/         routes: home, /c/[category], /p/[slug], /cart, sitemap, robots,
               healthz
  components/  the facet panel, product cards and drawings, the bag badge
  proxy.ts     canonical URLs and 404s, decided before a page renders
e2e/           Playwright
```

### Decisions worth explaining

**The URL is the filter, and each filter has exactly one URL.** Facets are
plain links to the filtered listing, not checkboxes wired to client state,
so they can be crawled, shared and opened in a new tab. Values are sorted
and de-duplicated, parameters come in a fixed order, and defaults and
unknown parameters are dropped. The proxy answers every other spelling with
a 308 to the canonical one, so a duplicate never renders, shared links
consolidate, and a CDN keeps one copy of each listing.

**The store decides which filter pages search engines see.** Four facets
with a few values each, times sort orders, times pages, is thousands of
addresses for a few dozen products. The policy in
[`domain/seo.ts`](src/domain/seo.ts): a category is indexed, and so is a
single colour or a single material, because "brass lighting" is something
people search for. Every other combination is `noindex, follow` with a
canonical pointing at the nearest page that is indexed, links to those
combinations carry `rel="nofollow"`, and the sitemap lists exactly the
indexed set. It is the same problem as `?map=` URLs on VTEX stores.

**Facet counts ignore their own facet.** With Black ticked, Brass still
shows how many brass lamps there are, because ticking it adds them. Counting
a facet against its own selection would show zero next to every other
colour.

**Static where it can be, streamed where it must.** With Cache Components,
every product page is prerendered at build time, structured data included.
Each category page has a prerendered shell with the category's name and
description, and the listing streams in because it depends on the query
string. The bag count in
the header is the only part of the layout that differs per visitor, and it
streams into a static shell instead of making every page dynamic.

**Status codes are decided before streaming starts.** Once the shell is on
its way the response is a 200, and a page that finds out later that its
product does not exist can only show a "not found" message under that 200.
Search engines treat that as a soft 404. The proxy checks the slug first
and answers unknown products and categories with a real 404, and moves a
page past the end of a listing to the last page that exists.

**The bag is a signed cookie with no prices in it.** It holds slugs,
quantities and a code. Prices come from the catalog on every request, so
editing the cookie cannot change what anything costs. It is signed with
HMAC-SHA256 anyway: a tampered cookie is dropped whole, and even a validly
signed one is checked again for shape and limits, since an older release may
have written it. With no server-side session, any pod can serve any shopper.

**Server Actions are treated as public endpoints.** Anything can POST to
them, not only the forms on these pages, so each one validates its input
and checks stock as if the request came from anywhere.

**Promotions are a pure function with written rules.** A unit takes at most
one item discount, so "3 for 2" and "15% off" never stack on the same mug.
A code applies after item promotions and is spread back over the lines by
the largest-remainder method, so a refund of one line returns exactly its
share. Amounts are integer cents throughout. Free shipping is measured
before the code: measured after, a $10 code on a $155 order would add $12
of shipping and cost the shopper more. A property test prices 500 random
carts and checks that totals add up, no line goes negative, and a code
never raises the total.

## Tests

```bash
npm test                     # domain
npm run build && npm run e2e # end to end, against the production build
```

The end-to-end suite drives the Chrome already installed on the machine, so
nothing is downloaded; CI installs Playwright's Chromium instead.

| Suite | What is covered |
| --- | --- |
| Domain (Vitest) | Money allocation, filter parsing and normalisation, facet counts, the indexing policy, every promotion rule and the random-cart invariants, cookie signing and tampering |
| End to end (Playwright, desktop and phone) | Filtering through links, canonical and robots tags, redirects to the canonical URL, real 404s, structured data that matches the visible price, product pages complete in the first HTML, the bag with promotions, a code and shipping, quantities and removal, the stock limit, a forged cookie, the sitemap |

## Deploying

The [`Dockerfile`](Dockerfile) builds the standalone output into a
distroless, non-root image. The public origin is a build argument, not a
runtime setting: canonical URLs, the sitemap and the structured data of the
prerendered pages are written at build time, so each environment gets its
own image.

[`deploy/k8s`](deploy/k8s) holds a Kustomize base and a production overlay:

- One stateless Deployment with an autoscaler and a disruption budget. The
  only secret is the key that signs the bag.
- A read-only root filesystem, with an `emptyDir` for the Next.js cache.
- A NetworkPolicy with no egress at all: the store calls nothing.
- The restricted pod security profile, and an ingress that redirects `www`
  to the one canonical host.

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) lints, type
checks, runs both test suites against a production build, validates the
rendered manifests and builds the image, publishing it from `main`.

## Limits

- **The catalog is in the code.** A real store reads it from its commerce
  platform. The proxy's 404 check would then need a lookup cheap enough to
  run on every request, such as a key-value store at the edge.
- **No checkout.** The bag stops at the totals.
- **Stock is checked, not reserved.** Two shoppers can add the last cushion;
  only checkout could settle who gets it.
- **Pagination is never visible here.** No category has more than twelve
  products. The page rules are covered by the domain tests.
- **Without JavaScript, the listing and the bag stay on their loading
  outlines.** Streamed content is put in place by small inline scripts.
  Product pages arrive complete in the first HTML.
