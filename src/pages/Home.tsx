import { For, onCleanup, onMount, Show } from 'solid-js';
import { displayedCategories, photos, site } from '../shared/content';
import { findServiceRoute, serviceHref } from '../shared/service-routes';
import { EstimateTrigger, QuoteLabel } from '../components/estimate/Estimate';
import EstimateSection from '../components/estimate/EstimateSection';
import HeroEstimate from '../components/estimate/HeroEstimate';
import HeroActions from '../components/HeroActions';
import { Photo } from '../components/Photo';
import { Icon } from '../components/Icon';
import SectionHeading from '../components/SectionHeading';
import WhyChooseUs from '../components/WhyChooseUs';
import FeaturedWorkGallery from '../components/FeaturedWorkGallery';
// import GoogleReviews from '../components/GoogleReviews';
import ProjectCoupon from '../components/ProjectCoupon';
import ProcessTimeline from '../components/ProcessTimeline';

export default function Home(props: { location?: string } = {}) {
  const location = () => props.location ?? site.serviceAreas[0]?.name ?? 'Oklahoma County, OK';
  const isCommunityPage = () => Boolean(props.location);
  const place = () => location().split(/,\s*/, 1)[0];
  const state = () => location().slice(place().length);
  let headline!: HTMLHeadingElement;
  let subheader!: HTMLParagraphElement;

  onMount(() => {
    let active = true;
    const measure = () => {
      const range = document.createRange();
      range.selectNodeContents(headline);
      const left = headline.getBoundingClientRect().left;
      const visibleWidth = Math.max(0, ...Array.from(range.getClientRects(), rect => rect.right - left));
      if (visibleWidth) subheader.style.setProperty('--hero-subheader-width', `${visibleWidth * .95}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(headline);
    window.addEventListener('resize', measure);
    measure();
    void document.fonts.ready.then(() => { if (active) measure(); });
    onCleanup(() => {
      active = false;
      observer.disconnect();
      window.removeEventListener('resize', measure);
    });
  });

  return <main id="main-content" class="home-page" tabindex="-1">
    <section id="home-hero" class="hero home-hero quote-form-hero hero-wide-copy" aria-labelledby="hero-title" data-reveal-group="" data-reveal-children="">
      <Photo image={photos.kitchen} priority sizes="100vw" class="hero-photo" />
      <div class="hero-copy">
        <p class="hero-eyebrow">{isCommunityPage() ? `Home remodeling in ${location()}` : 'Home remodeling across Oklahoma County'}</p>
        <h1 ref={headline} id="hero-title">Home Remodeling Experts<br /> in <span class="hero-city">{place()}</span>{state()}</h1>
        <p ref={subheader} class="hero-subheader">Planning a kitchen, bathroom, or basement update? Tell us about your project and get a free quote.</p>
        <HeroActions workHref="#why-choose-us" />
      </div>
      <HeroEstimate />
    </section>

    <section id="services" class="home-services" aria-labelledby="services-title">
      <div class="section shell">
        <SectionHeading id="services-title" title={<>Kitchens, Bathrooms, and Basements <span class="pencil-underline">Done Right</span></>} />
        <div class="service-grid">
          <For each={displayedCategories}>{item => <article id={item.id} class="service-card rounded" data-reveal-group="">
            <Photo image={item.photo} sizes="(max-width: 800px) 92vw, 31vw" />
            <div class="service-body">
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <div class="service-actions">
                <EstimateTrigger source="services" class="button button-primary" prefill={() => ({ category: item.id })}>
                  <span><QuoteLabel /><span class="sr-only"> for {item.name.toLowerCase()}</span></span>
                </EstimateTrigger>
                <Show when={findServiceRoute(serviceHref(item.id))}>{service =>
                  <a class="button button-secondary rounded" href={service().href}>
                    <span>Learn More<span class="sr-only"> about {item.name.toLowerCase()}</span></span><Icon name="chevron-right" />
                  </a>
                }</Show>
              </div>
            </div>
          </article>}</For>
        </div>
      </div>
    </section>

    <WhyChooseUs place={place()} />

    <ProcessTimeline />

    {/* Reviews are hidden until the review data is updated. Uncomment to restore. */}
    {/* <GoogleReviews /> */}
    <ProjectCoupon />
    <EstimateSection><FeaturedWorkGallery /></EstimateSection>
  </main>;
}
