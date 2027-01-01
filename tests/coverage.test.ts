import { expect, test } from 'vitest';
import coverage from '../src/content/service-area-coverage.json';
import map from '../src/content/service-area-map.json';
import { checkCoverage } from '../src/shared/coverage';
import { communityRoutes } from '../src/shared/service-areas';

test('outlines every listed community on the map', () => {
  expect(map.cities.features.map(feature => feature.properties.city).sort())
    .toEqual(communityRoutes.map(community => community.city).sort());
});

test('outlines every county and has a map point for every community, town, and covered ZIP code', () => {
  expect(map.counties.features.map(feature => feature.properties.county).sort())
    .toEqual([coverage.county, ...coverage.partialCounties].sort());
  const towns = new Set(map.towns.map(([name, state]) => `${name}, ${state}`));
  const names = [coverage.county, ...coverage.partialCounties, ...coverage.towns, ...communityRoutes.map(community => community.city)];
  expect(names.filter(name => !towns.has(`${name}, ${coverage.state}`))).toEqual([]);
  const zips: Record<string, number[] | undefined> = map.zips;
  expect([...coverage.served, ...coverage.partial].filter(zip => zips[zip]?.length !== 2)).toEqual([]);
});

test('recognizes every listed community by name', () => {
  for (const community of communityRoutes) {
    for (const entry of [community.city, community.label, community.city.toUpperCase()]) {
      expect(checkCoverage(entry), entry).toMatchObject({ status: 'served', place: community.city, community: { href: community.href } });
    }
  }
});

test.each([
  ['73072', 'served', '73072'],
  ['73072-1234', 'served', '73072'],
  ['73036', 'served', '73036'],
  ['Oklahoma County', 'served', 'Oklahoma County'],
  ['okc', 'served', 'Oklahoma City'],
  ['Luther, Oklahoma', 'served', 'Luther'],
  ['11621 N Santa Fe Ave Ste B6, Oklahoma City, OK 73114', 'served', '73114'],
  ['11621 N Santa Fe Ave, Oklahoma City', 'served', 'Oklahoma City'],
  ['201 W Gray St Norman OK', 'served', 'Norman'],
  ['PO Box 100, Oklahoma City, OK 73101', 'served', 'Oklahoma City'],
  ['73068', 'partial', '73068'],
  ['74103', 'outside', '74103'],
  ['Guthrie', 'outside', 'Guthrie'],
  ['Tulsa', 'outside', 'Tulsa'],
  ['5 Edmond Rd, Tulsa, OK', 'outside', '5 Edmond Rd, Tulsa, OK'],
  ['Moore, SC 29369', 'outside', '29369'],
  ['Norman, TX', 'outside', 'Norman, TX'],
  ['100 Norman Rd, Dallas, TX 75201', 'outside', '75201'],
])('checks %s', (entry, status, place) => {
  expect(checkCoverage(entry)).toMatchObject({ status, place });
});

test.each(['', '   ', '7307', 'Oklahoma', '11621 N Santa Fe Ave', '12 Oak Ct', '40 Edmond St NE'])('asks for more detail on "%s"', entry => {
  expect(checkCoverage(entry).status).toBe('unclear');
});
