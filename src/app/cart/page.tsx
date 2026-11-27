import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ProductArt } from '@/components/ProductArt';
import { SubmitButton } from '@/components/SubmitButton';
import { product as findProduct } from '@/domain/catalog';
import { formatMoney } from '@/domain/money';
import type { CouponState, PricedCart } from '@/domain/promotions';
import { price, readCart } from '@/lib/cart-session';
import { applyCoupon, removeCoupon, removeLine, updateQuantity } from './actions';

export const metadata: Metadata = {
  title: 'Your bag',
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <div className="cart">
      <h1 className="page-title">Your bag</h1>
      <Suspense fallback={<p className="empty">Loading your bag…</p>}>
        <CartContents />
      </Suspense>
    </div>
  );
}

async function CartContents() {
  const cart = await readCart();
  const priced = price(cart);

  if (priced.lines.length === 0) {
    return (
      <div className="cart-empty">
        <p>Your bag is empty.</p>
        <Link href="/" className="button">
          Keep shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="cart-layout">
      <ul className="cart-lines" aria-label="Items">
        {priced.lines.map((line) => {
          const item = findProduct(line.slug)!;
          return (
            <li key={line.slug} className="cart-line">
              <Link href={`/p/${line.slug}`} className="cart-line-art" tabIndex={-1} aria-hidden="true">
                <ProductArt product={item} />
              </Link>
              <div className="cart-line-main">
                <Link href={`/p/${line.slug}`} className="cart-line-name">
                  {line.name}
                </Link>
                <span className="cart-line-variant">{item.color}</span>
                <form action={updateQuantity} className="stepper" aria-label={`Quantity of ${line.name}`}>
                  <input type="hidden" name="slug" value={line.slug} />
                  <SubmitButton name="quantity" value={line.quantity - 1} aria-label="One fewer">
                    −
                  </SubmitButton>
                  <output aria-live="polite">{line.quantity}</output>
                  <SubmitButton
                    name="quantity"
                    value={line.quantity + 1}
                    aria-label="One more"
                    disabled={line.quantity >= item.stock}
                  >
                    +
                  </SubmitButton>
                </form>
                <form action={removeLine}>
                  <input type="hidden" name="slug" value={line.slug} />
                  <SubmitButton className="link-button">Remove</SubmitButton>
                </form>
              </div>
              <div className="cart-line-price">
                {line.discountCents > 0 && <s className="price-was">{formatMoney(line.subtotalCents)}</s>}
                <span>{formatMoney(line.totalCents)}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <Summary priced={priced} />
    </div>
  );
}

function Summary({ priced }: { priced: PricedCart }) {
  return (
    <aside className="summary" aria-label="Order summary">
      <dl className="summary-rows">
        <div>
          <dt>Subtotal</dt>
          <dd>{formatMoney(priced.subtotalCents)}</dd>
        </div>
        {priced.discounts.map((discount) => (
          <div key={discount.id} className="summary-discount">
            <dt>{discount.label}</dt>
            <dd>−{formatMoney(discount.amountCents)}</dd>
          </div>
        ))}
        <div>
          <dt>Shipping</dt>
          <dd>{priced.shippingCents === 0 ? 'Free' : formatMoney(priced.shippingCents)}</dd>
        </div>
        <div className="summary-total">
          <dt>Total</dt>
          <dd>{formatMoney(priced.totalCents)}</dd>
        </div>
      </dl>

      {priced.untilFreeShippingCents > 0 && (
        <p className="summary-note">Add {formatMoney(priced.untilFreeShippingCents)} more for free shipping.</p>
      )}

      <CouponForm coupon={priced.coupon} />

      <button type="button" className="button button-primary button-block" disabled>
        Checkout
      </button>
      <p className="summary-note">Checkout is outside the scope of this demonstration.</p>
    </aside>
  );
}

function CouponForm({ coupon }: { coupon: CouponState }) {
  if (coupon.status === 'applied') {
    return (
      <form action={removeCoupon} className="coupon coupon-applied">
        <span>
          Code <strong>{coupon.code}</strong> applied
        </span>
        <SubmitButton className="link-button">Remove</SubmitButton>
      </form>
    );
  }

  const message =
    coupon.status === 'unknown'
      ? `${coupon.code} is not a valid code.`
      : coupon.status === 'below-minimum'
        ? `${coupon.code} needs an order of ${formatMoney(coupon.minimumCents)}. Add ${formatMoney(coupon.shortByCents)} more.`
        : null;

  return (
    <form action={applyCoupon} className="coupon">
      <label htmlFor="coupon-code" className="coupon-label">
        Discount code
      </label>
      <div className="coupon-row">
        <input
          id="coupon-code"
          name="code"
          className="input"
          autoComplete="off"
          defaultValue={coupon.status === 'none' ? '' : coupon.code}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? 'coupon-message' : undefined}
        />
        <SubmitButton className="button">Apply</SubmitButton>
      </div>
      {message && (
        <p id="coupon-message" className="coupon-message" role="alert">
          {message}
        </p>
      )}
    </form>
  );
}
