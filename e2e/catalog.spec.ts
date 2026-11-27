import { expect, test } from '@playwright/test';

const robots = (page: import('@playwright/test').Page) => page.locator('meta[name="robots"]');
const canonical = (page: import('@playwright/test').Page) => page.locator('link[rel="canonical"]');

test.describe('faceted navigation', () => {
  test('indexes a single colour and noindexes a combination', async ({ page }) => {
    await page.goto('/c/lighting');
    const colour = page.getByRole('region', { name: 'Colour' });

    await colour.getByRole('link', { name: /^Brass/ }).click();
    await expect(page).toHaveURL('/c/lighting?color=brass');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Brass lighting');
    await expect(page.getByRole('status').first()).toHaveText('2 items');
    await expect(canonical(page)).toHaveAttribute('href', /\/c\/lighting\?color=brass$/);
    await expect(robots(page)).toHaveCount(0);

    await colour.getByRole('link', { name: /^Black/ }).click();
    await expect(page).toHaveURL('/c/lighting?color=black,brass');
    await expect(page.getByRole('status').first()).toHaveText('4 items');
    await expect(robots(page)).toHaveAttribute('content', 'noindex, follow');
    await expect(canonical(page)).toHaveAttribute('href', /\/c\/lighting$/);
  });

  test('keeps counts for the values a shopper could still add', async ({ page }) => {
    await page.goto('/c/lighting?color=black');
    const colour = page.getByRole('region', { name: 'Colour' });
    await expect(colour.getByRole('link', { name: /^Brass/ })).toContainText('2');
  });

  test('marks links to non-indexable listings nofollow', async ({ page }) => {
    await page.goto('/c/lighting');
    await expect(page.getByRole('region', { name: 'Colour' }).getByRole('link', { name: /^Brass/ })).not.toHaveAttribute(
      'rel',
      'nofollow',
    );
    await expect(page.getByRole('region', { name: 'Price' }).getByRole('link').first()).toHaveAttribute('rel', 'nofollow');
  });

  test('sends every spelling of a filter to one URL', async ({ page }) => {
    const response = await page.goto('/c/lighting?color=Brass&color=black&utm_source=mail&sort=featured');
    expect(response?.request().redirectedFrom()).not.toBeNull();
    await expect(page).toHaveURL('/c/lighting?color=black,brass');
  });

  test('moves a page past the end to the last page', async ({ page }) => {
    await page.goto('/c/lighting?page=7');
    await expect(page).toHaveURL('/c/lighting');
  });
});

test.describe('product pages', () => {
  test('describe the product in structured data that matches the page', async ({ page }) => {
    await page.goto('/p/dune-table-lamp');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dune table lamp');

    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const [product, breadcrumb] = JSON.parse(blocks[0]);
    expect(product).toMatchObject({
      '@type': 'Product',
      offers: { price: '165.00', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
    });
    expect(breadcrumb.itemListElement.map((item: { name: string }) => item.name)).toEqual([
      'Home',
      'Lighting',
      'Dune table lamp',
    ]);
    await expect(page.locator('.pdp-info .price-now')).toHaveText('$165.00');
  });

  test('arrive complete in the first HTML, not streamed in later', async ({ request }) => {
    const html = await (await request.get('/p/dune-table-lamp')).text();
    expect(html).toContain('<h1 class="pdp-title">Dune table lamp</h1>');
    expect(html).toContain('application/ld+json');
    expect(html).not.toContain('aria-busy="true"');
  });

  test('cannot be added to the bag when sold out', async ({ page }) => {
    await page.goto('/p/dinner-plate-sage');
    await expect(page.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });
});

test.describe('missing pages', () => {
  for (const path of ['/p/no-such-product', '/c/no-such-category', '/nowhere']) {
    test(`${path} answers with a real 404`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is not on the shelves');
    });
  }
});

test('the sitemap lists only indexable listings', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/c/lighting?color=brass</loc>');
  expect(sitemap).toContain('/p/dune-table-lamp</loc>');
  expect(sitemap).not.toContain('price=');
  expect(sitemap).not.toContain('sort=');
});
