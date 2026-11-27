import { describe, expect, it } from 'vitest';
import { category } from './catalog';
import { buildListing, EMPTY_FILTER, type Filter, normaliseQuery, parseFilter, slug, toggle } from './facets';
import { allocate } from './money';
import { listingPolicy } from './seo';

const lighting = category('lighting')!;
const label = (value: string) => value[0].toUpperCase() + value.slice(1);
const filter = (overrides: Partial<Filter>): Filter => ({ ...EMPTY_FILTER, ...overrides });

describe('parseFilter and normaliseQuery', () => {
  it('reads multi-value facets, drops unknown values and sorts', () => {
    expect(parseFilter('lighting', { color: 'Brass,black,purple', sort: 'price-asc', page: '2' })).toEqual({
      color: ['black', 'brass'],
      material: [],
      price: [],
      inStock: false,
      sort: 'price-asc',
      page: 2,
    });
  });

  it('gives every filter exactly one URL', () => {
    expect(normaliseQuery('lighting', '?color=brass&color=black')).toBe('color=black,brass');
    expect(normaliseQuery('lighting', '?sort=price-asc&color=brass')).toBe('color=brass&sort=price-asc');
    expect(normaliseQuery('lighting', '?color=brass&page=1&sort=featured')).toBe('color=brass');
    expect(normaliseQuery('lighting', '?utm_source=mail&color=brass')).toBe('color=brass');
    expect(normaliseQuery('lighting', '?color=brass&sort=price-asc')).toBeNull();
    expect(normaliseQuery('lighting', '')).toBeNull();
  });

  it('moves a page past the end to the last page', () => {
    expect(normaliseQuery('lighting', '?page=9')).toBe('');
    expect(normaliseQuery('lighting', '?color=brass&page=4')).toBe('color=brass');
  });

  it('starts a changed filter from the first page', () => {
    expect(toggle(filter({ page: 3 }), 'color', 'brass')).toMatchObject({ color: ['brass'], page: 1 });
    expect(toggle(filter({ color: ['brass'] }), 'color', 'brass').color).toEqual([]);
  });
});

describe('buildListing', () => {
  it('combines values with OR within a facet and AND across facets', () => {
    const listing = buildListing('lighting', filter({ color: ['black', 'brass'], material: ['steel'] }));
    expect(listing.products.map((p) => p.slug).sort()).toEqual(['mast-floor-lamp-black', 'orbit-pendant-black']);
  });

  it('counts each facet as if its own selection were cleared', () => {
    const listing = buildListing('lighting', filter({ color: ['black'] }));
    const brass = listing.facets.color.find((option) => option.value === 'brass')!;
    expect(brass).toMatchObject({ count: 2, selected: false });
    const steel = listing.facets.material.find((option) => option.value === 'steel')!;
    expect(steel.count).toBe(2);
    expect(listing.facets.material.find((option) => option.value === 'glass')!.count).toBe(0);
  });

  it('filters by price band and stock, and sorts', () => {
    const listing = buildListing('lighting', filter({ price: ['150-300'], inStock: true, sort: 'price-desc' }));
    expect(listing.products.map((p) => p.priceCents)).toEqual([24_000, 22_000, 19_000, 16_500]);
    expect(listing.products.every((p) => p.stock > 0)).toBe(true);
  });

  it('labels facet values with their catalog spelling', () => {
    const listing = buildListing('textiles', EMPTY_FILTER);
    expect(listing.facets.color.map((option) => option.label)).toContain('Terracotta');
    expect(slug('Natural Oak')).toBe('natural-oak');
  });
});

describe('listingPolicy', () => {
  it('indexes the category and a single colour or material', () => {
    expect(listingPolicy(lighting, EMPTY_FILTER, 8, label)).toMatchObject({
      index: true,
      canonical: '/c/lighting',
      title: 'Lighting',
    });
    expect(listingPolicy(lighting, filter({ color: ['brass'] }), 2, label)).toMatchObject({
      index: true,
      canonical: '/c/lighting?color=brass',
      title: 'Brass lighting',
    });
  });

  it('keeps later pages indexable with their own canonical', () => {
    expect(listingPolicy(lighting, filter({ page: 2 }), 30, label)).toMatchObject({
      index: true,
      canonical: '/c/lighting?page=2',
    });
  });

  it.each([
    ['two values', filter({ color: ['black', 'brass'] }), '/c/lighting'],
    ['two facets', filter({ color: ['black'], material: ['steel'] }), '/c/lighting'],
    ['a sort order', filter({ color: ['brass'], sort: 'price-asc' }), '/c/lighting?color=brass'],
    ['a price band', filter({ price: ['50-150'] }), '/c/lighting'],
    ['the stock switch', filter({ material: ['glass'], inStock: true }), '/c/lighting?material=glass'],
  ])('does not index a listing narrowed by %s, and points to the nearest one that is', (_, f, canonical) => {
    expect(listingPolicy(lighting, f, 3, label)).toMatchObject({ index: false, canonical });
  });

  it('never indexes an empty listing', () => {
    expect(listingPolicy(lighting, filter({ color: ['white'] }), 0, label).index).toBe(false);
  });
});

describe('allocate', () => {
  it('splits exactly, giving leftover cents to the largest remainders', () => {
    expect(allocate(1_000, [10_880, 11_500])).toEqual([486, 514]);
    expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocate(0, [5, 5])).toEqual([0, 0]);
  });

  it('refuses inputs it cannot split', () => {
    expect(() => allocate(10, [0, 0])).toThrow(RangeError);
    expect(() => allocate(-1, [1])).toThrow(RangeError);
  });
});
