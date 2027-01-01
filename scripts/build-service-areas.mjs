// Rebuilds the service area boundaries and ZIP codes from public-domain US Census data.
// Run `npm run areas:build` after changing serviceAreas in src/content/site.json.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const state = { fips: '40', code: 'OK' };
// The first county is served in full. The others are outlined because they hold listed cities.
const counties = [
  { fips: '109', name: 'Oklahoma County' },
  { fips: '017', name: 'Canadian County' },
  { fips: '027', name: 'Cleveland County' },
  { fips: '051', name: 'Grady County' },
  { fips: '087', name: 'McClain County' },
];
const [county] = counties;
const stateCodes = { 40: 'OK' };
const tiger = 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb';
const census = 'https://www2.census.gov/geo/docs';
const site = JSON.parse(await readFile(new URL('../src/content/site.json', import.meta.url), 'utf8'));
const cities = site.serviceAreas.flatMap(area => area.locations).map(location => location.city);

async function download(url, params) {
  const response = await fetch(params ? `${url}?${new URLSearchParams(params)}` : url);
  if (!response.ok) throw new Error(`${response.status} from ${url}`);
  return response;
}

const boundaries = async (layer, where) => {
  const response = await download(`${tiger}/${layer}/query`, {
    where, outFields: 'GEOID,BASENAME,INTPTLAT,INTPTLON', outSR: '4326', geometryPrecision: '6', f: 'geojson',
  });
  const data = await response.json();
  if (!data.features) throw new Error(`No boundaries for ${where}: ${JSON.stringify(data)}`);
  return data.features;
};

const table = async path => {
  const [header, ...rows] = (await (await download(`${census}/${path}`)).text()).replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const names = header.split('|');
  return rows.map(row => Object.fromEntries(row.split('|').map((value, index) => [names[index], value])));
};

const placeFilter = `STATE='${state.fips}' AND BASENAME IN (${cities.map(name => `'${name.replaceAll("'", "''")}'`).join(',')})`;
const [incorporated, designated, countyBoundaries, zipCounties, zipPlaces, countyPlaces] = await Promise.all([
  boundaries('Places_CouSub_ConCity_SubMCD/MapServer/4', placeFilter),
  boundaries('Places_CouSub_ConCity_SubMCD/MapServer/5', placeFilter),
  boundaries('State_County/MapServer/1', `STATE='${state.fips}' AND COUNTY IN (${counties.map(item => `'${item.fips}'`).join(',')})`),
  table('maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt'),
  table('maps-data/data/rel2020/zcta520/tab20_zcta520_place20_natl.txt'),
  table('reference/codes2020/national_place_by_county2020.txt'),
]);

const places = cities.flatMap(city => {
  const matches = [...incorporated, ...designated].filter(place => place.properties.BASENAME === city);
  if (!matches.length) throw new Error(`No Census boundary for ${city}.`);
  return matches.map(place => ({ type: 'Feature', geometry: place.geometry, properties: { city, id: place.properties.GEOID } }));
});
const point = ({ INTPTLON, INTPTLAT }) => [INTPTLON, INTPTLAT].map(value => Number(Number(value).toFixed(4)));
const placeIds = new Set(places.map(place => place.properties.id));

// A ZIP is covered when most of its land, or most of a listed city, falls inside the service area.
const zips = new Map();
const entry = zip => zips.get(zip) ?? zips.set(zip, { county: 0, places: 0, holdsCity: false }).get(zip);
for (const row of zipCounties) {
  if (row.GEOID_COUNTY_20 !== state.fips + county.fips || !row.GEOID_ZCTA5_20) continue;
  entry(row.GEOID_ZCTA5_20).county = row.AREALAND_PART / Math.max(1, row.AREALAND_ZCTA5_20);
}
for (const row of zipPlaces) {
  if (!placeIds.has(row.GEOID_PLACE_20) || !row.GEOID_ZCTA5_20) continue;
  const zip = entry(row.GEOID_ZCTA5_20);
  zip.places += row.AREALAND_PART / Math.max(1, row.AREALAND_ZCTA5_20);
  zip.holdsCity ||= row.AREALAND_PART / row.AREALAND_PLACE_20 > .5;
}
const coverage = { served: [], partial: [] };
for (const [zip, share] of [...zips].sort(([a], [b]) => a.localeCompare(b))) {
  const covered = Math.max(share.county, share.places);
  if (covered >= .5 || share.holdsCity) coverage.served.push(zip);
  else if (covered >= .02) coverage.partial.push(zip);
}
const inCounty = fips => countyPlaces
  .filter(row => row.STATEFP === state.fips && row.COUNTYFP === fips)
  .map(row => row.PLACENAME.replace(/ (city|town|village|CDP)$/, ''));
const towns = inCounty(county.fips).filter(name => !cities.includes(name));

const work = await mkdtemp(join(tmpdir(), 'service-areas-'));
try {
  const path = name => join(work, name);
  const collection = features => JSON.stringify({ type: 'FeatureCollection', features });
  await writeFile(path('areas.json'), collection([...places, ...countyBoundaries.map(boundary => {
    const { name } = counties.find(item => boundary.properties.GEOID === state.fips + item.fips);
    return { type: 'Feature', geometry: boundary.geometry, properties: { county: name, main: name === county.name } };
  })]));
  // Simplify once, before dissolving, so the city, county and region outlines line up.
  await promisify(execFile)('npx', ['--yes', 'mapshaper@0.8.41', path('areas.json'),
    '-clean', 'allow-overlaps', 'gap-fill-area=0.2km2',
    '-simplify', 'interval=25', 'keep-shapes',
    '-filter', 'Boolean(county)', '+', 'target=areas', 'name=counties',
    '-filter', '!county || main', 'target=areas',
    '-dissolve', '+', 'target=areas', 'name=region',
    '-filter', 'Boolean(city)', 'target=areas',
    '-dissolve', 'city', 'target=areas', 'name=cities',
    '-filter', 'this.area <= 5e6', '+', 'target=cities', 'name=small',
    '-filter', 'this.area > 5e6', 'target=cities',
    // Shrinking and growing again drops annexed strips under 500 m wide, which look like stray lines.
    // Small towns keep their exact shape, because the same step would erase them.
    '-buffer', '-250m', 'quad-segs=2', 'target=region,cities', '-buffer', '250m', 'quad-segs=2', 'target=region,cities',
    '-simplify', 'interval=40', 'keep-shapes', 'target=region,cities',
    '-clean', 'target=region,cities', 'gap-fill-area=0.5km2',
    '-filter-islands', 'target=region,cities', 'min-area=0.5km2',
    '-o', work, 'target=region,counties,cities,small', 'format=geojson', 'precision=0.0001', 'geojson-type=FeatureCollection']);
  const [region, countyShapes, cityShapes, smallShapes] = await Promise.all(['region', 'counties', 'cities', 'small']
    .map(async name => JSON.parse(await readFile(path(`${name}.json`), 'utf8'))));
  cityShapes.features.push(...smallShapes.features);
  const drawn = new Set(cityShapes.features.map(feature => feature.properties.city));
  const missing = cities.filter(city => !drawn.has(city));
  if (missing.length) throw new Error(`No outline left for ${missing.join(', ')}.`);
  for (const { properties } of countyShapes.features) {
    delete properties.main;
    const { fips } = counties.find(item => item.name === properties.county);
    properties.cities = cities.filter(city => inCounty(fips).includes(city)).sort();
  }
  // The map opens on the supported area, not on the full extent of every outlined county.
  const corners = [];
  JSON.stringify(region, (key, value) => {
    if (Array.isArray(value) && typeof value[0] === 'number') corners.push(value);
    return value;
  });
  const [longitudes, latitudes] = [0, 1].map(axis => corners.map(corner => corner[axis]));
  const bounds = [Math.min(...longitudes), Math.min(...latitudes), Math.max(...longitudes), Math.max(...latitudes)];
  // Points for ZIP codes and towns on or near the map, so a checked place can be marked even when it is not listed or covered.
  const nearby = async (layer, fields) => {
    const data = await (await download(`${tiger}/${layer}/query`, {
      where: '1=1', geometry: [bounds[0] - .5, bounds[1] - .35, bounds[2] + .5, bounds[3] + .35].join(','),
      geometryType: 'esriGeometryEnvelope', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
      outFields: `${fields},INTPTLAT,INTPTLON`, returnGeometry: 'false', f: 'json',
    })).json();
    if (!data.features || data.exceededTransferLimit) throw new Error(`The nearby points from ${layer} are incomplete.`);
    return data.features.map(feature => feature.attributes);
  };
  const [nearbyZips, nearbyCities, nearbyDesignated] = await Promise.all([
    nearby('PUMA_TAD_TAZ_UGA_ZCTA/MapServer/1', 'BASENAME'),
    nearby('Places_CouSub_ConCity_SubMCD/MapServer/4', 'BASENAME,STATE'),
    nearby('Places_CouSub_ConCity_SubMCD/MapServer/5', 'BASENAME,STATE'),
  ]);
  const zipPoints = Object.fromEntries(nearbyZips.map(zip => [zip.BASENAME, point(zip)]));
  const townPoints = [
    ...countyBoundaries.map(({ properties }) => [`${properties.BASENAME} County`, state.code, ...point(properties)]),
    ...[...nearbyCities, ...nearbyDesignated].map(place => [place.BASENAME, stateCodes[place.STATE], ...point(place)]),
  ].filter(([name, code], index, all) => code && all.findIndex(other => other[0] === name && other[1] === code) === index)
    // Places in the home state come first, so they win when a visitor leaves out the state.
    .sort((a, b) => (b[1] === state.code) - (a[1] === state.code));
  const unplaced = [...coverage.served, ...coverage.partial].filter(zip => !zipPoints[zip]);
  if (unplaced.length) throw new Error(`No map point for ${unplaced.join(', ')}.`);
  const content = new URL('../src/content/', import.meta.url);
  await writeFile(new URL('service-area-map.json', content), `${JSON.stringify({ bounds, region, counties: countyShapes, cities: cityShapes, zips: zipPoints, towns: townPoints })}\n`);
  await writeFile(new URL('service-area-coverage.json', content), `${JSON.stringify({ state: state.code, county: county.name, partialCounties: counties.slice(1).map(item => item.name), towns, ...coverage }, null, 2)}\n`);
  console.log(`Saved ${cityShapes.features.length} communities, ${coverage.served.length} covered ZIP codes, and ${coverage.partial.length} partly covered.`);
} finally {
  await rm(work, { recursive: true, force: true });
}
