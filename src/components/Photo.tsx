import type { PhotoAsset } from '../shared/content';

export function photoSourceSet(image: PhotoAsset) {
  const base = `/images/${image.id}`;
  return [
    `${base}-480.webp 480w`,
    image.width >= 960 ? `${base}-960.webp 960w` : undefined,
    `${base}.webp ${image.width}w`,
  ].filter(Boolean).join(', ');
}

export function Photo(props: { image: PhotoAsset; priority?: boolean; sizes: string; class?: string; draggable?: boolean }) {
  const base = () => `/images/${props.image.id}`;
  return <img
    class={props.class} src={`${base()}.webp`} srcset={photoSourceSet(props.image)}
    sizes={props.sizes} alt={props.image.alt} width={props.image.width} height={props.image.height}
    loading={props.priority ? 'eager' : 'lazy'} fetchpriority={props.priority ? 'high' : undefined}
    decoding={props.priority ? undefined : 'async'}
    draggable={props.draggable}
  />;
}
