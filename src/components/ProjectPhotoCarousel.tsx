import { allProjectPhotos } from '../shared/content';
import LoopingMediaCarousel, { serviceCarouselImageSizes } from './LoopingMediaCarousel';
import { Photo } from './Photo';

const serviceNames = { kitchen: 'Kitchen', bathroom: 'Bathroom', basement: 'Basement' } as const;
const photos = allProjectPhotos.map(image => ({
  title: `${serviceNames[image.service]} Remodeling`,
  src: `/images/${image.id}.webp`,
  alt: image.alt,
  image,
}));

export default function ProjectPhotoCarousel(props: { label: string }) {
  return <LoopingMediaCarousel variant="services" label={props.label} items={photos}
    renderImage={item => <Photo image={item.image} sizes={serviceCarouselImageSizes}
      class="rounded home-carousel-photo" draggable={false} />} />;
}
