import coverage from '../content/service-area-coverage.json';
import { communityRoutes, type CommunityRoute } from './service-areas';

export const serviceAreaPath = '/service-areas';

/** `zip` and `town` tell the map what to mark. A town is simplified text, such as "norman,ok". */
export type Coverage =
  | { status: 'served'; place: string; community?: CommunityRoute; zip?: string; town?: string }
  | { status: 'partial'; place: string; zip?: string; town?: string }
  | { status: 'outside'; place: string; zip?: string; town?: string }
  | { status: 'unclear'; hint: string };

const stateNames: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska',
  NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina',
  ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island',
  SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia',
  WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};
// "12 Oak Ct" and "40 Main St NE" end in street words, so these need a comma before them to count as states.
const streetWords = new Set(['CT', 'NE']);

export const simplify = (text: string) => text.toLowerCase().replace(/[.'’]/g, '').replace(/[^a-z0-9,]+/g, ' ').replace(/ ?, ?/g, ',').trim();
const aliases: Record<string, string> = { okc: 'oklahoma city' };
const places = new Map<string, { place: string; community?: CommunityRoute }>([
  ...[coverage.county, ...coverage.towns].map(name => [simplify(name), { place: name }] as const),
  ...communityRoutes.map(community => [simplify(community.city), { place: community.city, community }] as const),
]);
const placeNames = [...places.keys()].sort((a, b) => b.length - a.length);
const localPrefixes = new Set([...coverage.served, ...coverage.partial].map(zip => zip.slice(0, 3)));

/** Separates a trailing state from the rest of an already simplified address. */
function splitState(text: string): [rest: string, state?: string] {
  for (const [code, name] of Object.entries(stateNames)) {
    for (const label of [name.toLowerCase(), code.toLowerCase()]) {
      if (text === label) return ['', code];
      const separator = text.at(-label.length - 1);
      if (!text.endsWith(label) || (separator !== ',' && separator !== ' ')) continue;
      if (separator === ' ' && streetWords.has(label.toUpperCase()) && /^\d/.test(text)) continue;
      return [text.slice(0, -label.length - 1), code];
    }
  }
  return [text];
}

function findPlace(text: string, isStreetAddress: boolean) {
  const segment = text.split(',').filter(Boolean).at(-1) ?? '';
  const name = aliases[segment] ?? segment;
  const match = places.has(name) ? name
    : isStreetAddress ? placeNames.find(place => name.endsWith(` ${place}`)) : undefined;
  return match ? places.get(match) : undefined;
}

/** Checks a ZIP code, city, or street address in the browser, so nothing the visitor types is sent anywhere. */
export function checkCoverage(input: string): Coverage {
  const text = simplify(input).replace(/,?\b(?:usa|us|united states)$/, '').replace(/[, ]+$/, '');
  if (!text) return { status: 'unclear', hint: 'Enter a ZIP code, city, or address.' };

  // A five-digit number only counts as a ZIP at the end, because house numbers can have five digits too.
  const zip = text.match(/(?:^|[ ,])(\d{5})(?: ?\d{4})?$/);
  const [rest, state] = splitState(zip ? text.slice(0, zip.index).replace(/[, ]+$/, '') : text);
  if (zip) {
    if (coverage.served.includes(zip[1])) return { status: 'served', place: zip[1], zip: zip[1] };
    if (coverage.partial.includes(zip[1])) return { status: 'partial', place: zip[1], zip: zip[1] };
  }
  const isStreetAddress = /^\d/.test(rest);
  const match = !state || state === coverage.state ? findPlace(rest, isStreetAddress) : undefined;
  // PO box ZIPs have no mapped area, so a local one falls back to its city.
  if (match && (!zip || localPrefixes.has(zip[1].slice(0, 3)))) return { status: 'served', ...match, town: `${simplify(match.place)},${coverage.state.toLowerCase()}` };
  if (zip) return { status: 'outside', place: zip[1], zip: zip[1] };

  const partialCounty = (!state || state === coverage.state) && coverage.partialCounties.find((name: string) => simplify(name) === rest);
  if (partialCounty) return { status: 'partial', place: partialCounty, town: `${rest},${coverage.state.toLowerCase()}` };
  const town = [rest.split(',').filter(Boolean).at(-1), state?.toLowerCase()].filter(Boolean).join(',');

  if (/^\d+$/.test(text)) return { status: 'unclear', hint: 'Enter all five digits of the ZIP code.' };
  if (state && state !== coverage.state) return { status: 'outside', place: input.trim(), town };
  if (!rest || (isStreetAddress && !rest.includes(','))) return { status: 'unclear', hint: 'Add a city or ZIP code so we can check.' };
  return { status: 'outside', place: input.trim(), town };
}
