import type { Category, Product } from '../domain/catalog';

/**
 * The catalog. A real store reads this from a commerce platform; keeping it
 * in a module lets the product pages be generated at build time with no
 * service to run, which is the point being demonstrated.
 */

export const CATEGORIES: Category[] = [
  {
    slug: 'lighting',
    name: 'Lighting',
    description: 'Pendants, table and floor lamps in brass, glass and linen, made in small runs.',
  },
  {
    slug: 'ceramics',
    name: 'Ceramics',
    description: 'Thrown and glazed by hand: vases, bowls, mugs and plates for every day.',
  },
  {
    slug: 'textiles',
    name: 'Textiles',
    description: 'Woven linen and wool throws, cushions and rugs in undyed and earth tones.',
  },
  {
    slug: 'furniture',
    name: 'Furniture',
    description: 'Stools, chairs and shelving in solid oak and walnut, joined without screws.',
  },
];

type Draft = Omit<Product, 'details' | 'description'> & { description?: string; details?: string[] };

function product(draft: Draft): Product {
  return {
    description:
      draft.description ??
      `${draft.name} by ${draft.maker}, in ${draft.color.toLowerCase()} ${draft.material.toLowerCase()}.`,
    details: draft.details ?? [`Material: ${draft.material}`, `Colour: ${draft.color}`, `Made by ${draft.maker}`],
    ...draft,
  };
}

export const PRODUCTS: Product[] = [
  // Lighting
  product({
    slug: 'orbit-pendant-brass',
    name: 'Orbit pendant',
    category: 'lighting',
    maker: 'Casa Lumen',
    priceCents: 24_000,
    color: 'Brass',
    material: 'Brass',
    stock: 7,
    shape: 'pendant',
    description:
      'A spun brass dome that throws light down and glows warm at the rim. Brushed by hand, so no two finishes match exactly.',
    details: ['Diameter 38 cm', 'E27 fitting, bulb not included', '2 m adjustable cord', 'Spun and brushed brass'],
  }),
  product({ slug: 'orbit-pendant-black', name: 'Orbit pendant', category: 'lighting', maker: 'Casa Lumen', priceCents: 22_000, color: 'Black', material: 'Steel', stock: 12, shape: 'pendant' }),
  product({ slug: 'dune-table-lamp', name: 'Dune table lamp', category: 'lighting', maker: 'Casa Lumen', priceCents: 16_500, compareAtCents: 19_500, color: 'Oat', material: 'Linen', stock: 4, shape: 'table-lamp' }),
  product({ slug: 'ridge-table-lamp', name: 'Ridge table lamp', category: 'lighting', maker: 'Taller Arcilla', priceCents: 13_800, color: 'Terracotta', material: 'Stoneware', stock: 9, shape: 'table-lamp' }),
  product({ slug: 'mast-floor-lamp', name: 'Mast floor lamp', category: 'lighting', maker: 'Casa Lumen', priceCents: 38_000, color: 'Brass', material: 'Brass', stock: 3, shape: 'floor-lamp' }),
  product({ slug: 'mast-floor-lamp-black', name: 'Mast floor lamp', category: 'lighting', maker: 'Casa Lumen', priceCents: 34_000, color: 'Black', material: 'Steel', stock: 0, shape: 'floor-lamp' }),
  product({ slug: 'cloud-pendant', name: 'Cloud pendant', category: 'lighting', maker: 'Vidrio Norte', priceCents: 19_000, color: 'White', material: 'Glass', stock: 6, shape: 'pendant' }),
  product({ slug: 'reed-table-lamp', name: 'Reed table lamp', category: 'lighting', maker: 'Vidrio Norte', priceCents: 11_500, color: 'Sage', material: 'Glass', stock: 15, shape: 'table-lamp' }),

  // Ceramics
  product({
    slug: 'tall-vase-sage',
    name: 'Tall vase',
    category: 'ceramics',
    maker: 'Taller Arcilla',
    priceCents: 6_800,
    color: 'Sage',
    material: 'Stoneware',
    stock: 11,
    shape: 'vase',
    description: 'Thrown on the wheel and dipped in a celadon glaze that pools darker where the walls turn.',
    details: ['Height 32 cm', 'Watertight', 'Glazed stoneware, fired to 1280 °C', 'Each piece varies slightly'],
  }),
  product({ slug: 'tall-vase-terracotta', name: 'Tall vase', category: 'ceramics', maker: 'Taller Arcilla', priceCents: 6_800, color: 'Terracotta', material: 'Earthenware', stock: 5, shape: 'vase' }),
  product({ slug: 'serving-bowl-white', name: 'Serving bowl', category: 'ceramics', maker: 'Taller Arcilla', priceCents: 5_400, color: 'White', material: 'Stoneware', stock: 20, shape: 'bowl' }),
  product({ slug: 'serving-bowl-indigo', name: 'Serving bowl', category: 'ceramics', maker: 'Taller Arcilla', priceCents: 5_400, color: 'Indigo', material: 'Stoneware', stock: 8, shape: 'bowl' }),
  product({ slug: 'morning-mug-oat', name: 'Morning mug', category: 'ceramics', maker: 'Taller Arcilla', priceCents: 2_400, color: 'Oat', material: 'Stoneware', stock: 40, shape: 'mug' }),
  product({ slug: 'morning-mug-indigo', name: 'Morning mug', category: 'ceramics', maker: 'Taller Arcilla', priceCents: 2_400, color: 'Indigo', material: 'Stoneware', stock: 36, shape: 'mug' }),
  product({ slug: 'morning-mug-terracotta', name: 'Morning mug', category: 'ceramics', maker: 'Taller Arcilla', priceCents: 2_200, compareAtCents: 2_600, color: 'Terracotta', material: 'Earthenware', stock: 18, shape: 'mug' }),
  product({ slug: 'dinner-plate-white', name: 'Dinner plate', category: 'ceramics', maker: 'Taller Arcilla', priceCents: 3_200, color: 'White', material: 'Porcelain', stock: 30, shape: 'plate' }),
  product({ slug: 'dinner-plate-sage', name: 'Dinner plate', category: 'ceramics', maker: 'Taller Arcilla', priceCents: 3_200, color: 'Sage', material: 'Stoneware', stock: 0, shape: 'plate' }),

  // Textiles
  product({
    slug: 'linen-throw-oat',
    name: 'Linen throw',
    category: 'textiles',
    maker: 'Telar Andino',
    priceCents: 12_800,
    color: 'Oat',
    material: 'Linen',
    stock: 9,
    shape: 'throw',
    description: 'Stonewashed linen, heavy enough to drape and soft from the first use. Undyed.',
    details: ['130 × 180 cm', 'Machine wash at 40 °C', 'European flax, woven in Bogotá', 'Fringed ends'],
  }),
  product({ slug: 'linen-throw-sage', name: 'Linen throw', category: 'textiles', maker: 'Telar Andino', priceCents: 12_800, color: 'Sage', material: 'Linen', stock: 6, shape: 'throw' }),
  product({ slug: 'wool-throw-indigo', name: 'Wool throw', category: 'textiles', maker: 'Telar Andino', priceCents: 16_000, color: 'Indigo', material: 'Wool', stock: 4, shape: 'throw' }),
  product({ slug: 'cushion-terracotta', name: 'Ribbed cushion', category: 'textiles', maker: 'Telar Andino', priceCents: 5_800, color: 'Terracotta', material: 'Wool', stock: 14, shape: 'cushion' }),
  product({ slug: 'cushion-oat', name: 'Ribbed cushion', category: 'textiles', maker: 'Telar Andino', priceCents: 5_800, color: 'Oat', material: 'Linen', stock: 22, shape: 'cushion' }),
  product({ slug: 'cushion-black', name: 'Ribbed cushion', category: 'textiles', maker: 'Telar Andino', priceCents: 5_800, color: 'Black', material: 'Wool', stock: 3, shape: 'cushion' }),
  product({ slug: 'flatweave-rug', name: 'Flatweave rug', category: 'textiles', maker: 'Telar Andino', priceCents: 42_000, compareAtCents: 48_000, color: 'Oat', material: 'Wool', stock: 2, shape: 'rug' }),
  product({ slug: 'flatweave-rug-indigo', name: 'Flatweave rug', category: 'textiles', maker: 'Telar Andino', priceCents: 42_000, color: 'Indigo', material: 'Wool', stock: 5, shape: 'rug' }),

  // Furniture
  product({
    slug: 'three-leg-stool-oak',
    name: 'Three-leg stool',
    category: 'furniture',
    maker: 'Carpintería Roble',
    priceCents: 21_000,
    color: 'Natural',
    material: 'Oak',
    stock: 8,
    shape: 'stool',
    description: 'A turned seat on three splayed legs, wedged through the top. Stable on any floor.',
    details: ['Height 45 cm', 'Solid white oak, oiled', 'Wedged through-tenons, no screws', 'Holds 150 kg'],
  }),
  product({ slug: 'three-leg-stool-walnut', name: 'Three-leg stool', category: 'furniture', maker: 'Carpintería Roble', priceCents: 26_000, color: 'Walnut', material: 'Walnut', stock: 4, shape: 'stool' }),
  product({ slug: 'spindle-chair-oak', name: 'Spindle chair', category: 'furniture', maker: 'Carpintería Roble', priceCents: 48_000, color: 'Natural', material: 'Oak', stock: 3, shape: 'chair' }),
  product({ slug: 'spindle-chair-black', name: 'Spindle chair', category: 'furniture', maker: 'Carpintería Roble', priceCents: 46_000, color: 'Black', material: 'Oak', stock: 0, shape: 'chair' }),
  product({ slug: 'wall-shelf-oak', name: 'Wall shelf', category: 'furniture', maker: 'Carpintería Roble', priceCents: 14_500, color: 'Natural', material: 'Oak', stock: 10, shape: 'shelf' }),
  product({ slug: 'wall-shelf-walnut', name: 'Wall shelf', category: 'furniture', maker: 'Carpintería Roble', priceCents: 17_500, compareAtCents: 19_500, color: 'Walnut', material: 'Walnut', stock: 6, shape: 'shelf' }),
  product({ slug: 'low-stool-walnut', name: 'Low stool', category: 'furniture', maker: 'Carpintería Roble', priceCents: 18_000, color: 'Walnut', material: 'Walnut', stock: 7, shape: 'stool' }),
];
