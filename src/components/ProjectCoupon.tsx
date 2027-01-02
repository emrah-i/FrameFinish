import { firstProjectOfferAmount, firstProjectOfferHeadline, firstProjectOfferSource } from '../lib/project-offer';
import { EstimateTrigger } from './estimate/Estimate';
import './project-coupon.css';

const [amount, off] = firstProjectOfferAmount.split(' ');

export default function ProjectCoupon() {
  return <section id="first-project-coupon" class="project-coupon" aria-labelledby="first-project-coupon-title">
    <div class="section shell">
      <div class="coupon-content rounded" data-reveal-group="">
        <div class="coupon-stub" aria-hidden="true">
          <span class="coupon-amount">{amount}</span>
          <span class="coupon-off">{off}</span>
        </div>
        <div class="coupon-body">
          <div class="coupon-copy">
            <h2 id="first-project-coupon-title"><span class="sr-only">Get {firstProjectOfferAmount} </span>{firstProjectOfferHeadline}</h2>
            <p>Request a FREE quote and we’ll contact you about your estimate and discount.</p>
          </div>
          <EstimateTrigger source={firstProjectOfferSource} class="button button-primary">Claim Offer</EstimateTrigger>
        </div>
      </div>
    </div>
  </section>;
}
