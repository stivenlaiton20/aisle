import { formatMoney } from '@/domain/money';

export function Price({ cents, compareAtCents, large = false }: { cents: number; compareAtCents?: number; large?: boolean }) {
  return (
    <span className={large ? 'price price-large' : 'price'}>
      {compareAtCents ? (
        <>
          <span className="sr-only">Now </span>
          <span className="price-now">{formatMoney(cents)}</span>
          <span className="sr-only">, was </span>
          <s className="price-was">{formatMoney(compareAtCents)}</s>
        </>
      ) : (
        formatMoney(cents)
      )}
    </span>
  );
}
