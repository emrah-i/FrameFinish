import { Show } from 'solid-js';
import type { ServiceRoute } from '../shared/service-routes';
import { projectPhotos, type PhotoAsset } from '../shared/content';
import LoopingMediaCarousel, { serviceCarouselImageSizes } from './LoopingMediaCarousel';
import { photoSourceSet } from './Photo';
import ProjectPhotoCarousel from './ProjectPhotoCarousel';
import SectionHeading from './SectionHeading';
import './featured-work-gallery.css';

const serviceNames = { kitchen: 'Kitchen', bathroom: 'Bathroom', basement: 'Basement' } as const;

function galleryPhoto(image: PhotoAsset, service: keyof typeof serviceNames) {
  return {
    ...image,
    title: `${serviceNames[service]} Remodeling`,
    src: `/images/${image.id}.webp`,
    service,
  };
}

const servicePhotos = Object.fromEntries(Object.entries(projectPhotos).map(([service, images]) => [
  service,
  images.map(image => galleryPhoto(image, service as keyof typeof serviceNames)),
])) as Record<keyof typeof serviceNames, ReturnType<typeof galleryPhoto>[]>;

export default function FeaturedWorkGallery(props: { service?: ServiceRoute['id']; placement?: 'estimate' }) {
  const inEstimate = !props.service || props.placement === 'estimate';
  const items = props.service ? servicePhotos[props.service] : [];
  const showCaptions = !props.service;

  return <div id={inEstimate ? 'why-customers-return' : undefined} class={`project-gallery${inEstimate ? ' featured-gallery' : ''}`}
    role={inEstimate ? 'group' : undefined} aria-labelledby={inEstimate ? 'featured-gallery-title' : undefined}>
    <Show when={inEstimate}>
      <SectionHeading id="featured-gallery-title" title="Why Homeowners Keep Returning" class="remodel-gallery-heading" />
    </Show>
    <Show when={!props.service} fallback={
      <LoopingMediaCarousel variant="services" label={`${serviceNames[props.service!]} remodeling projects`}
        items={items} showCaptions={showCaptions}
        renderImage={photo => <img class="rounded home-carousel-photo" src={photo.src} srcset={photoSourceSet(photo)}
          sizes={serviceCarouselImageSizes} width={photo.width} height={photo.height} alt={photo.alt}
          loading="lazy" decoding="async" draggable={false} />} />
    }>
      <ProjectPhotoCarousel label="Completed remodeling projects" />
    </Show>
  </div>;
}
