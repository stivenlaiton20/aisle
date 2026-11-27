import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Not found',
};

export default function NotFound() {
  return (
    <div className="not-found">
      <h1 className="page-title">This page is not on the shelves</h1>
      <p>It may have sold out of the range, or the link may be mistyped.</p>
      <Link href="/" className="button">
        Back to the shop
      </Link>
    </div>
  );
}
