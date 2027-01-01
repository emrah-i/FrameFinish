import { createEffect, createSignal, onCleanup, onMount, Show } from 'solid-js';
import type { Coverage } from '../shared/coverage';
import { communityRoutes } from '../shared/service-areas';

type ServiceAreaMapHandle = Awaited<ReturnType<typeof import('./service-area-map').createServiceAreaMap>>;

export function ServiceAreaMap(props: { label: string; highlighted?: string; checked?: Coverage; onHover: (city?: string) => void }) {
  const [map, setMap] = createSignal<ServiceAreaMapHandle>();
  const [failed, setFailed] = createSignal(false);
  let container!: HTMLDivElement;

  onMount(() => {
    let disposed = false;
    // The map library is large, so phones wait until the map is close to the screen.
    const observer = new IntersectionObserver(async entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      try {
        const { createServiceAreaMap } = await import('./service-area-map');
        if (disposed) return;
        const created = await createServiceAreaMap({ container, communities: communityRoutes, onHover: city => props.onHover(city) });
        if (disposed) created.remove();
        else setMap(created);
      } catch {
        // Browsers without WebGL cannot draw the map. The list beside it covers the same places.
        if (!disposed) setFailed(true);
      }
    }, { rootMargin: '400px' });
    observer.observe(container);
    onCleanup(() => {
      disposed = true;
      observer.disconnect();
      map()?.remove();
    });
  });

  createEffect(() => map()?.highlight(props.highlighted));
  createEffect(() => map()?.mark(props.checked));

  return <section class="service-area-map rounded" aria-label={props.label} data-ready={map() ? '' : undefined}>
    <div ref={container} class="service-area-map-canvas" />
    <Show when={failed()}><p class="service-area-map-note">The map isn’t available in this browser. Use the list to find your community.</p></Show>
    <noscript><p class="service-area-map-note">Turn on JavaScript to see the map, or use the list to find your community.</p></noscript>
  </section>;
}
