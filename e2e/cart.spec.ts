import { expect, type Page, test } from '@playwright/test';

async function add(page: Page, slug: string, quantity = 1) {
  await page.goto(`/p/${slug}`);
  await page.getByLabel('Quantity').selectOption(String(quantity));
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(page.locator('.add-to-cart [role="status"]')).toHaveText('Added to your bag.');
}

function summaryRow(page: Page, label: string | RegExp) {
  return page.getByRole('complementary', { name: 'Order summary' }).locator('dl > div').filter({ hasText: label });
}

test('prices a bag with promotions, a discount code and shipping', async ({ page }) => {
  await add(page, 'morning-mug-oat', 3);
  await expect(page.getByRole('link', { name: 'Bag, 3 items' })).toBeVisible();

  await page.goto('/cart');
  await expect(summaryRow(page, 'Ceramics: 3 for 2')).toContainText('−$24.00');
  await expect(summaryRow(page, 'Shipping')).toContainText('$12.00');
  await expect(summaryRow(page, /^Total/)).toContainText('$60.00');

  // $48.00 after "3 for 2" is under the code's $80 minimum.
  await page.getByLabel('Discount code').fill('welcome10');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.locator('#coupon-message')).toHaveText('WELCOME10 needs an order of $80.00. Add $32.00 more.');

  await add(page, 'linen-throw-oat');
  await page.goto('/cart');
  await expect(page.getByText('Code WELCOME10 applied')).toBeVisible();
  await expect(summaryRow(page, '15% off textiles')).toContainText('−$19.20');
  await expect(summaryRow(page, 'WELCOME10')).toContainText('−$10.00');
  // 4800 + 10880 is 15680, over the free shipping threshold before the code.
  await expect(summaryRow(page, 'Shipping')).toContainText('Free');
  await expect(summaryRow(page, /^Total/)).toContainText('$146.80');
});

test('changes quantities and removes lines', async ({ page }) => {
  await add(page, 'cushion-oat', 2);
  await page.goto('/cart');

  const line = page.getByRole('listitem').filter({ hasText: 'Ribbed cushion' });
  await line.getByRole('button', { name: 'One more' }).click();
  await expect(line.locator('output')).toHaveText('3');
  await line.getByRole('button', { name: 'One fewer' }).click();
  await expect(line.locator('output')).toHaveText('2');

  await line.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Your bag is empty.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Bag, empty' })).toBeVisible();
});

test('refuses more than there is in stock', async ({ page }) => {
  await add(page, 'cushion-black', 3);
  await page.getByRole('button', { name: 'Add to bag' }).click();
  await expect(page.locator('.add-to-cart [role="status"]')).toHaveText('Only 3 in stock, and 3 already in your bag.');
});

test('drops a cart cookie that was tampered with', async ({ page, context }) => {
  await add(page, 'morning-mug-oat');
  const [cookie] = (await context.cookies()).filter((c) => c.name === 'aisle_cart');
  const [payload, signature] = cookie.value.split('.');
  const forged = Buffer.from(JSON.stringify({ items: [{ slug: 'flatweave-rug', quantity: 2 }], coupon: null })).toString(
    'base64url',
  );
  expect(payload).not.toBe(forged);
  await context.addCookies([{ ...cookie, value: `${forged}.${signature}` }]);

  await page.goto('/cart');
  await expect(page.getByText('Your bag is empty.')).toBeVisible();
});
