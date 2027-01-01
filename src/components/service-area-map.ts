import { Map, Marker, NavigationControl, Popup, setWorkerUrl, type GeoJSONSourceSpecification, type StyleSpecification } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import coverage from '../content/service-area-coverage.json';
import areas from '../content/service-area-map.json';
import { simplify, type Coverage } from '../shared/coverage';
import type { CommunityRoute } from '../shared/service-areas';

type MapOptions = {
  container: HTMLElement;
  communities: readonly CommunityRoute[];
  onHover: (city?: string) => void;
};

// A same-origin worker keeps blob: scripts out of the Content Security Policy.
setWorkerUrl(new URL(workerUrl, window.location.href).href);

/** Drops the patchy tribal land shading (park) and the state name, which runs across the borders, and keeps place names in English, as the map fonts lack some scripts. */
function tidyBasemap(style: StyleSpecification): StyleSpecification {
  return { ...style, layers: style.layers.filter(layer => !['park', 'label_state'].includes(layer.id)).map(layer => {
    if (layer.type !== 'symbol' || !JSON.stringify(layer.layout?.['text-field'] ?? '').includes('name:nonlatin')) return layer;
    return { ...layer, layout: { ...layer.layout, 'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']] } };
  }) };
}

/** Loads the street map, or a plain background if the map service is unavailable, so the outlines always show. */
async function loadBasemap(background: string): Promise<StyleSpecification> {
  try {
    const response = await fetch('https://tiles.openfreemap.org/styles/positron', { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Map style returned ${response.status}.`);
    return tidyBasemap(await response.json());
  } catch {
    return { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': background } }] };
  }
}

export async function createServiceAreaMap({ container, communities, onHover }: MapOptions) {
  const styles = getComputedStyle(container);
  const color = styles.getPropertyValue('--service-area-color').trim();
  const [west, south, east, north] = areas.bounds;
  const bounds: [number, number, number, number] = [west, south, east, north];
  // Breathing room around the service area. The map credit takes two lines on phones, so they leave more below.
  const isPhone = container.clientWidth < 420;
  const margin = Math.round(Math.min(container.clientWidth, container.clientHeight) * (isPhone ? .07 : .11));
  const padding = { top: margin, right: margin, bottom: margin + (isPhone ? 32 : 16), left: margin };
  const style = await loadBasemap(styles.backgroundColor);
  const map = new Map({
    container,
    style,
    bounds,
    fitBoundsOptions: { padding },
    maxBounds: [west - 1.5, south - .4, east + 1.5, north + .4],
    maxZoom: 15,
    // Page scrolling passes over the map. Zooming needs Ctrl or ⌘, and touch panning needs two fingers.
    cooperativeGestures: true,
    dragRotate: false,
    pitchWithRotate: false,
    attributionControl: { compact: true },
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
  // Missing tiles leave the outlines usable, so they are not reported as page errors.
  map.on('error', () => {});

  let moved = false;
  let marked = false;
  map.on('movestart', event => { if (event.originalEvent) moved = true; });
  map.on('resize', () => { if (!moved && !marked) map.fitBounds(bounds, { padding, animate: false }); });

  await new Promise<void>(resolve => { map.once('style.load', () => resolve()); });
  const firstLabel = style.layers.find(layer => layer.type === 'symbol')?.id;
  map.addSource('region', { type: 'geojson', data: areas.region as GeoJSONSourceSpecification['data'] });
  map.addSource('counties', { type: 'geojson', data: areas.counties as GeoJSONSourceSpecification['data'] });
  map.addSource('cities', { type: 'geojson', data: areas.cities as GeoJSONSourceSpecification['data'], promoteId: 'city' });
  // Invisible, so the whole county can be clicked.
  map.addLayer({ id: 'county-fill', type: 'fill', source: 'counties', paint: { 'fill-color': color, 'fill-opacity': 0 } }, firstLabel);
  map.addLayer({ id: 'region-fill', type: 'fill', source: 'region', paint: { 'fill-color': color, 'fill-opacity': .14 } }, firstLabel);
  map.addLayer({
    id: 'city-fill', type: 'fill', source: 'cities',
    paint: { 'fill-color': color, 'fill-opacity': ['case', ['boolean', ['feature-state', 'highlighted'], false], .34, .08] },
  }, firstLabel);
  map.addLayer({ id: 'city-outline', type: 'line', source: 'cities', paint: { 'line-color': color, 'line-width': 1, 'line-opacity': .5 } }, firstLabel);
  map.addLayer({
    id: 'county-outline', type: 'line', source: 'counties',
    layout: { 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': 2.5 },
  }, firstLabel);

  const popup = new Popup({ closeButton: false, closeOnClick: false, maxWidth: '240px' });
  const cityAt = (event: { features?: { properties: Record<string, unknown> }[] }) => event.features?.[0]?.properties.city as string | undefined;
  map.on('mousemove', 'city-fill', event => onHover(cityAt(event)));
  map.on('mouseleave', 'city-fill', () => onHover());
  map.on('mouseenter', 'county-fill', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'county-fill', () => { map.getCanvas().style.cursor = ''; });

  /** Describes a place in a popup: a name, which may link to its page, over a line of detail. */
  function describe(name: string, detail: string, href?: string) {
    const card = document.createElement('div');
    const title = document.createElement(href ? 'a' : 'strong');
    title.textContent = name;
    if (href) title.setAttribute('href', href);
    const text = document.createElement('span');
    text.textContent = detail;
    card.className = 'service-area-card';
    card.appendChild(title);
    card.appendChild(text);
    return card;
  }

  map.on('click', event => {
    const properties = (layer: string) => map.queryRenderedFeatures(event.point, { layers: [layer] })[0]?.properties;
    const county = areas.counties.features.find(item => item.properties.county === properties('county-fill')?.county)?.properties;
    const community = communities.find(item => item.city === properties('city-fill')?.city);
    popup.remove();
    if (!county && !community) return;
    const served = county?.county === coverage.county
      ? 'We serve the whole county'
      : `We serve ${new Intl.ListFormat('en').format(county?.cities ?? [])} here`;
    const card = community ? describe(community.label, county?.county ?? '', community.href) : describe(county!.county, served);
    popup.setLngLat(event.lngLat).setDOMContent(card).addTo(map);
  });

  let marker: Marker | undefined;
  const zips: Record<string, number[] | undefined> = areas.zips;
  const towns = (areas.towns as [string, string, number, number][]).map(([name, state, longitude, latitude]) => ({
    name: simplify(name), state: state.toLowerCase(), label: `${name}, ${state}`, point: [longitude, latitude],
  }));
  const notes = { served: 'In our service area', partial: 'Partly in our service area', outside: 'Outside our service area' };

  /** Finds a checked place near the map. In an address typed without commas, the town is the last words. */
  function locate({ zip, town }: { zip?: string; town?: string }) {
    if (zip) return zips[zip] && { label: `ZIP code ${zip}`, point: zips[zip] };
    const [name, state] = (town ?? '').split(',');
    return towns
      .filter(item => (!state || item.state === state) && (item.name === name || (/^\d/.test(name) && name.endsWith(` ${item.name}`))))
      .sort((a, b) => b.name.length - a.name.length)[0];
  }

  /** Draws the pin in the brand color, or gray for a place that is not covered. */
  function drawPin(status: keyof typeof notes) {
    const pin = document.createElement('div');
    pin.className = 'service-area-pin';
    pin.dataset.status = status;
    pin.innerHTML = '<svg aria-hidden="true" width="30" height="38" viewBox="0 0 30 38"><path d="M15 1C7.3 1 1 7.2 1 14.9 1 25 15 37 15 37s14-12 14-22.1C29 7.2 22.7 1 15 1Z"/><circle cx="15" cy="15" r="5"/></svg>';
    return pin;
  }

  /** Pins the checked ZIP code or town. An address is pinned at its ZIP or town, and labeled that way. */
  function mark(result?: Coverage) {
    marker?.remove();
    marker = undefined;
    popup.remove();
    const found = result && result.status !== 'unclear' ? result : undefined;
    const spot = found && locate(found);
    if (!found || !spot) {
      if (marked) map.fitBounds(bounds, { padding });
      marked = false;
      return;
    }
    marked = true;
    const center: [number, number] = [spot.point[0], spot.point[1]];
    marker = new Marker({ element: drawPin(found.status), anchor: 'bottom' })
      .setLngLat(center)
      .setPopup(new Popup({ closeButton: false, closeOnClick: false, focusAfterOpen: false, maxWidth: '240px', offset: 42, anchor: 'bottom' })
        .setDOMContent(describe(spot.label, notes[found.status])))
      .addTo(map);
    marker.getElement().setAttribute('aria-label', `${spot.label}: ${notes[found.status]}`);
    marker.togglePopup();
    map.flyTo({ center, zoom: 10, offset: [0, 40] });
  }

  let highlighted: string | undefined;
  return {
    highlight(city?: string) {
      if (city === highlighted) return;
      if (highlighted) map.setFeatureState({ source: 'cities', id: highlighted }, { highlighted: false });
      if (city) map.setFeatureState({ source: 'cities', id: city }, { highlighted: true });
      highlighted = city;
    },
    mark,
    remove: () => map.remove(),
  };
}
