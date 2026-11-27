import type { Product, Shape } from '@/domain/catalog';

/**
 * Each product is drawn rather than photographed: a flat silhouette in the
 * product's own colour. It keeps the demo free of images it has no right
 * to, and still lets a shopper tell a brass pendant from a black one.
 */

const TONES: Record<string, string> = {
  Brass: '#b08d57',
  Black: '#2b2926',
  White: '#f4f1ea',
  Oat: '#d8c9ae',
  Terracotta: '#b5643f',
  Sage: '#98a68a',
  Indigo: '#3e4b6c',
  Natural: '#c9a679',
  Walnut: '#6d4a32',
};

const LIGHT_BACKGROUND = '#ece7de';
const DARK_BACKGROUND = '#d9d2c5';

function shapeFor(shape: Shape, fill: string, line: string) {
  switch (shape) {
    case 'pendant':
      return (
        <>
          <line x1="200" y1="0" x2="200" y2="190" stroke={line} strokeWidth="3" />
          <path d="M110 290 Q110 190 200 190 Q290 190 290 290 Z" fill={fill} />
          <ellipse cx="200" cy="296" rx="42" ry="10" fill="#fff6d8" opacity="0.9" />
        </>
      );
    case 'table-lamp':
      return (
        <>
          <path d="M140 150 L260 150 L295 270 L105 270 Z" fill={fill} />
          <rect x="192" y="270" width="16" height="110" fill={line} />
          <ellipse cx="200" cy="385" rx="70" ry="16" fill={line} />
        </>
      );
    case 'floor-lamp':
      return (
        <>
          <path d="M150 70 L250 70 L280 160 L120 160 Z" fill={fill} />
          <rect x="196" y="160" width="8" height="270" fill={line} />
          <ellipse cx="200" cy="435" rx="62" ry="13" fill={line} />
        </>
      );
    case 'vase':
      return (
        <path
          d="M175 90 L225 90 L222 130 Q290 190 280 300 Q270 400 200 410 Q130 400 120 300 Q110 190 178 130 Z"
          fill={fill}
        />
      );
    case 'bowl':
      return (
        <>
          <path d="M80 230 L320 230 Q310 360 200 365 Q90 360 80 230 Z" fill={fill} />
          <ellipse cx="200" cy="230" rx="120" ry="20" fill={line} opacity="0.35" />
        </>
      );
    case 'mug':
      return (
        <>
          <path d="M260 210 Q330 210 330 265 Q330 320 262 320" fill="none" stroke={fill} strokeWidth="22" />
          <path d="M120 180 L270 180 L270 340 Q270 370 240 370 L150 370 Q120 370 120 340 Z" fill={fill} />
        </>
      );
    case 'plate':
      return (
        <>
          <ellipse cx="200" cy="270" rx="150" ry="60" fill={fill} />
          <ellipse cx="200" cy="268" rx="96" ry="36" fill={line} opacity="0.18" />
        </>
      );
    case 'throw':
      return (
        <>
          <path d="M90 170 L310 150 L320 330 L100 350 Z" fill={fill} />
          <path d="M95 250 L315 232" stroke={line} strokeWidth="3" opacity="0.35" />
          {Array.from({ length: 11 }, (_, i) => (
            <line key={i} x1={104 + i * 20} y1={349 - i * 2} x2={104 + i * 20} y2={372 - i * 2} stroke={fill} strokeWidth="3" />
          ))}
        </>
      );
    case 'cushion':
      return (
        <>
          <path d="M100 170 Q200 140 300 170 Q330 260 300 350 Q200 380 100 350 Q70 260 100 170 Z" fill={fill} />
          {[150, 185, 220, 255].map((x) => (
            <path key={x} d={`M${x} 165 Q${x - 6} 260 ${x} 360`} stroke={line} strokeWidth="2" opacity="0.25" fill="none" />
          ))}
        </>
      );
    case 'rug':
      return (
        <>
          <path d="M70 330 L140 190 L330 190 L330 330 Z" fill={fill} />
          {[215, 245, 275, 305].map((y) => (
            <line key={y} x1={70 + (330 - y) * 0.5} y1={y} x2="330" y2={y} stroke={line} strokeWidth="3" opacity="0.3" />
          ))}
        </>
      );
    case 'stool':
      return (
        <>
          <path d="M130 200 L112 400 M270 200 L288 400 M200 210 L200 410" stroke={fill} strokeWidth="16" strokeLinecap="round" />
          <ellipse cx="200" cy="195" rx="95" ry="26" fill={fill} />
          <ellipse cx="200" cy="190" rx="95" ry="26" fill={line} opacity="0.12" />
        </>
      );
    case 'chair':
      return (
        <>
          <path d="M140 270 L128 420 M260 270 L272 420" stroke={fill} strokeWidth="12" strokeLinecap="round" />
          {[150, 175, 200, 225, 250].map((x) => (
            <line key={x} x1={x} y1="110" x2={x} y2="250" stroke={fill} strokeWidth="7" strokeLinecap="round" />
          ))}
          <path d="M140 105 Q200 85 260 105" stroke={fill} strokeWidth="14" fill="none" strokeLinecap="round" />
          <path d="M115 250 L285 250 L275 280 L125 280 Z" fill={fill} />
        </>
      );
    case 'shelf':
      return (
        <>
          <rect x="70" y="250" width="260" height="18" fill={fill} />
          <path d="M110 268 L110 320 L150 268 M290 268 L290 320 L250 268" stroke={line} strokeWidth="6" fill="none" />
          <rect x="105" y="190" width="38" height="60" fill={line} opacity="0.55" />
          <ellipse cx="230" cy="236" rx="36" ry="14" fill={line} opacity="0.4" />
        </>
      );
  }
}

export function ProductArt({ product, className }: { product: Pick<Product, 'shape' | 'color' | 'name'>; className?: string }) {
  const fill = TONES[product.color] ?? '#999';
  const background = product.color === 'White' ? DARK_BACKGROUND : LIGHT_BACKGROUND;
  const line = product.color === 'Black' ? '#5a5650' : '#2b2926';

  return (
    <svg viewBox="0 0 400 500" className={className} role="img" aria-label={`${product.name} in ${product.color.toLowerCase()}`}>
      <rect width="400" height="500" fill={background} />
      <ellipse cx="200" cy="452" rx="130" ry="10" fill="#000" opacity="0.06" />
      {shapeFor(product.shape, fill, line)}
    </svg>
  );
}
