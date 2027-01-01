import { createSignal, For } from 'solid-js';
import { CoverageCheck } from '../components/CoverageCheck';
import { ServiceAreaMap } from '../components/ServiceAreaMap';
import type { Coverage } from '../shared/coverage';
import { communityRoutes } from '../shared/service-areas';
import './service-areas.css';

export default function ServiceAreas() {
  const [hovered, setHovered] = createSignal<string>();
  const [checked, setChecked] = createSignal<Coverage>();
  let mapPanel!: HTMLDivElement;
  const checkedCity = () => {
    const result = checked();
    return result?.status === 'served' ? result.community?.city : undefined;
  };
  const highlighted = () => hovered() ?? checkedCity();

  function showResult(result?: Coverage) {
    setChecked(result);
    // On phones the map sits below the answer, so bring both into view together.
    if (result && result.status !== 'unclear') mapPanel.scrollIntoView({ block: 'nearest' });
  }

  return <main id="main-content" tabindex="-1" class="shell support-page service-areas-page" data-reveal-group="" data-reveal-children="">
    <div class="service-areas-copy">
      <h1>Our Service Areas</h1>
      <p>We remodel kitchens, bathrooms, and basements across Oklahoma County, OK, and nearby communities. Choose yours to learn more.</p>
      <nav class="service-area-list" aria-label="Service areas">
        <ul role="list" style={{ '--half': Math.ceil(communityRoutes.length / 2), '--third': Math.ceil(communityRoutes.length / 3) }}><For each={communityRoutes}>{community =>
          <li><a href={community.href} data-highlighted={highlighted() === community.city ? '' : undefined}
            onPointerEnter={() => setHovered(community.city)} onPointerLeave={() => setHovered()}
            onFocus={() => setHovered(community.city)} onBlur={() => setHovered()}><span>{community.label}</span></a></li>
        }</For></ul>
      </nav>
      <CoverageCheck onResult={showResult} />
    </div>
    <div ref={mapPanel} class="service-areas-map-panel">
      <ServiceAreaMap label="Map of our Oklahoma County service area" highlighted={highlighted()} checked={checked()} onHover={setHovered} />
    </div>
  </main>;
}
