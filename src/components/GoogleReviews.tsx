import { createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { site } from '../shared/content';
import { Icon } from './Icon';
import ReviewPlatformLogos from './ReviewPlatformLogos';
import ReviewStars from './ReviewStars';
import SectionHeading from './SectionHeading';
import googleMark from './google-mark.svg';
import yelpMark from './yelp-mark.svg';
import './google-reviews.css';

const { rating, count, googleUrl, facebookUrl, yelpUrl, entries } = site.reviews;
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const reviewActions = [
  ['Google', googleUrl, 'google'],
  ['Facebook', facebookUrl, 'facebook'],
  ['Yelp', yelpUrl, 'yelp'],
] as const;

function ReviewActionIcon(props: { platform: (typeof reviewActions)[number][2] }) {
  if (props.platform === 'facebook') return <Icon name="facebook" size={22} />;
  return <img src={props.platform === 'google' ? googleMark : yelpMark} alt="" width="22" height="22" />;
}

function ReviewText(props: { text: string; id: string }) {
  const [truncated, setTruncated] = createSignal(false);
  const [expanded, setExpanded] = createSignal(false);
  let paragraph!: HTMLParagraphElement;

  onMount(() => {
    const measure = () => {
      const lineHeight = Number.parseFloat(getComputedStyle(paragraph).lineHeight);
      setTruncated(paragraph.scrollHeight > lineHeight * 3 + 1);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(paragraph);
    measure();
    onCleanup(() => observer.disconnect());
  });

  return <>
    <p ref={paragraph} id={props.id} classList={{ 'google-review-clamped': !expanded() }}>{props.text}</p>
    <Show when={truncated() || expanded()}>
      <button class="google-review-expand" type="button" aria-controls={props.id} aria-expanded={expanded()}
        onClick={() => setExpanded(value => !value)}>{expanded() ? 'Read less' : 'Read more'}</button>
    </Show>
  </>;
}

export default function GoogleReviews() {
  const [batchSize, setBatchSize] = createSignal(8);
  const [loadedBatches, setLoadedBatches] = createSignal(1);
  const visibleCount = () => Math.min(entries.length, batchSize() * loadedBatches());
  let grid!: HTMLUListElement;

  onMount(() => {
    const phone = matchMedia('(max-width: 540px)');
    const tablet = matchMedia('(max-width: 940px)');
    const updateBatchSize = () => setBatchSize(phone.matches ? 3 : tablet.matches ? 6 : 8);
    phone.addEventListener('change', updateBatchSize);
    tablet.addEventListener('change', updateBatchSize);
    updateBatchSize();
    onCleanup(() => {
      phone.removeEventListener('change', updateBatchSize);
      tablet.removeEventListener('change', updateBatchSize);
    });
  });

  function loadMoreReviews() {
    const firstNewReview = visibleCount();
    setLoadedBatches(value => value + 1);
    queueMicrotask(() => (grid.children[firstNewReview] as HTMLElement | undefined)?.focus());
  }

  return <section id="customer-reviews" class="google-reviews" aria-labelledby="google-reviews-title">
    <div class="section shell">
      <SectionHeading id="google-reviews-title" title={<>Remodeling Reviews from <span class="pencil-underline">Homeowners Like You</span></>} class="section-head--fit" />
      <div class="google-reviews-summary rounded" data-reveal-group="">
        <div class="google-reviews-overview">
          <ReviewPlatformLogos />
          <div class="google-reviews-summary-copy">
            <div class="google-reviews-average">
              <strong aria-hidden="true">{rating.toFixed(1)}</strong>
              <ReviewStars rating={rating} />
              <span aria-label={`${count} customer reviews`}>({count.toLocaleString('en-US')} reviews)</span>
            </div>
            <p class="google-reviews-sources">Google, Facebook, and Yelp reviews</p>
          </div>
        </div>
        <div class="google-reviews-platform-actions">
          <For each={reviewActions}>{([platform, url, id]) =>
            <a class={`google-reviews-platform-action google-reviews-platform-action-${id} rounded`}
              href={url} target="_blank" rel="noopener noreferrer">
              <ReviewActionIcon platform={id} />
              <span>Review on {platform}</span>
            </a>
          }</For>
        </div>
      </div>

      <ul ref={grid} class="google-reviews-grid" id="google-reviews-grid" role="list">
        <For each={entries.slice(0, visibleCount())}>{(review, index) =>
          <li class="google-review-card rounded" data-reveal-group="" tabindex="-1">
            <div class="google-review-author">
              <span class="google-review-avatar rounded" aria-hidden="true">{Array.from(review.author)[0]}</span>
              <div>
                <h3>{review.author}</h3>
                <time dateTime={review.date}>{dateFormat.format(new Date(review.date))}</time>
              </div>
            </div>
            <ReviewStars rating={review.rating} />
            <ReviewText text={review.text} id={`review-text-${index()}`} />
          </li>
        }</For>
      </ul>
      <Show when={visibleCount() < entries.length}>
        <div class="google-reviews-action" data-reveal-group="">
          <button class="button google-reviews-more rounded" type="button" aria-controls="google-reviews-grid"
            onClick={loadMoreReviews}>Load More <Icon name="plus" /></button>
        </div>
      </Show>
    </div>
  </section>;
}
