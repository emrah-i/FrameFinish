import { For } from 'solid-js';
import { Icon } from './Icon';

const stars = [1, 2, 3, 4, 5];

export default function ReviewStars(props: { rating: number; size?: number }) {
  const percentage = () => Math.min(5, Math.max(0, props.rating)) * 20;

  return <span class="review-stars" role="img" aria-label={`${props.rating.toFixed(1)} out of 5 stars`}>
    <span class="review-stars-row" aria-hidden="true">
      <For each={stars}>{() => <Icon name="star" size={props.size} />}</For>
    </span>
    <span class="review-stars-row review-stars-fill" aria-hidden="true" style={{ '--rating-fill': `${percentage()}%` }}>
      <For each={stars}>{() => <Icon name="star" size={props.size} />}</For>
    </span>
  </span>;
}
