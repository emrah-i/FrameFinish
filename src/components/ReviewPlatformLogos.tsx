import { Icon } from './Icon';
import googleMark from './google-mark.svg';
import yelpMark from './yelp-mark.svg';

export default function ReviewPlatformLogos() {
  return <span class="hero-review-logos" aria-hidden="true">
    <span class="hero-review-logo hero-review-yelp"><img src={yelpMark} alt="" width="24" height="24" /></span>
    <span class="hero-review-logo hero-review-facebook"><Icon name="facebook" size={24} /></span>
    <span class="hero-review-logo hero-review-google"><img src={googleMark} alt="" width="24" height="24" /></span>
  </span>;
}
