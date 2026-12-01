import { site } from '../shared/content';
import ReviewPlatformLogos from './ReviewPlatformLogos';
import ReviewStars from './ReviewStars';

export default function HeroGoogleRating() {
  const { rating, count } = site.reviews;

  return <a class="hero-google-rating" href="#customer-reviews"
    aria-label={`Read ${count} customer reviews, rated ${rating.toFixed(1)} out of 5`}>
    <ReviewPlatformLogos />
    <span class="hero-review-copy">
      <span class="hero-review-score">
        <span aria-hidden="true">{rating.toFixed(1)}</span>
        <ReviewStars rating={rating} />
        <span>{count.toLocaleString('en-US')} reviews</span>
      </span>
      <span class="hero-review-sources">Google, Facebook &amp; Yelp reviews</span>
    </span>
  </a>;
}
