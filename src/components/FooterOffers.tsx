import { onCleanup, onMount } from 'solid-js';
import { canAutoOpenProjectOffer, closeOfferDialog, closeOnOfferBackdrop, firstProjectOfferAmount, firstProjectOfferHeadline, firstProjectOfferSource, markProjectOfferShown } from '../lib/project-offer';
import { EstimateTrigger, useEstimate } from './estimate/Estimate';
import { Icon } from './Icon';
import './offer-dialog.css';

const referralHeadline = 'Give $250, Get $250';
const referralTagline = 'Good Neighbors. Great Rewards.';
const contactForm = '/contact#estimate-contact';

export default function FooterOffers() {
  const openEstimate = useEstimate();
  let referralDialog!: HTMLDialogElement;
  let referralTrigger!: HTMLAnchorElement;
  let referralTitle!: HTMLHeadingElement;

  onMount(() => {
    const hero = document.querySelector('main > .quote-form-hero');
    if (!hero || !canAutoOpenProjectOffer()) return;
    const header = document.querySelector('.site-header');
    let lastScrollY = window.scrollY;
    const stop = () => window.removeEventListener('scroll', onScroll);
    const onScroll = () => {
      const scrollY = window.scrollY;
      const movingDown = scrollY > lastScrollY;
      lastScrollY = scrollY;
      if (!movingDown || document.querySelector('dialog[open]')) return;
      if (hero.getBoundingClientRect().bottom > (header?.getBoundingClientRect().bottom ?? 0) + 1) return;
      if (!canAutoOpenProjectOffer()) {
        stop();
        return;
      }
      const active = document.activeElement;
      const opener = active instanceof HTMLElement && active !== document.body ? active : undefined;
      if (openEstimate?.(opener, firstProjectOfferSource, undefined, true)) {
        markProjectOfferShown();
        stop();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onCleanup(stop);
  });

  return <section class="footer-offers" aria-label="Special offers">
    <div>
      <h2>{firstProjectOfferAmount}</h2>
      <p>{firstProjectOfferHeadline}</p>
      <EstimateTrigger source={firstProjectOfferSource} class="button button-primary">Claim Offer</EstimateTrigger>
    </div>
    <div>
      <h2>{referralHeadline}</h2>
      <p>{referralTagline}</p>
      <a ref={referralTrigger} class="button button-primary quote-action rounded" href={contactForm} aria-haspopup="dialog" onClick={event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || typeof referralDialog.showModal !== 'function') return;
        event.preventDefault();
        if (!referralDialog.open) referralDialog.showModal();
        referralTitle.focus({ preventScroll: true });
      }}>Refer a Friend<Icon name="chevron-right" /></a>
      <dialog ref={referralDialog} class="offer-dialog rounded" aria-labelledby="referral-offer-title"
        onClose={() => referralTrigger.focus({ preventScroll: true })}
        onClick={event => closeOnOfferBackdrop(referralDialog, event)}
        onCancel={event => { event.preventDefault(); closeOfferDialog(referralDialog); }}>
        <div class="offer-dialog-layout">
          <div class="offer-dialog-summary" aria-hidden="true">
            <span class="offer-dialog-amount">$250</span>
            <p>{referralHeadline}</p>
            <span>{referralTagline}</span>
          </div>
          <div class="offer-dialog-content">
            <div class="dialog-head">
              <h2 ref={referralTitle} id="referral-offer-title" tabindex="-1" autofocus>Refer a Friend</h2>
              <button type="button" class="dialog-close rounded" aria-label="Close offer" onClick={() => closeOfferDialog(referralDialog)}><Icon name="close" /></button>
            </div>
            <p>{referralHeadline}. Contact our team about a referral.</p>
            <div>
              <a class="button button-primary rounded" href={contactForm}>Contact Us<Icon name="chevron-right" /></a>
              <button type="button" class="offer-dialog-dismiss" onClick={() => closeOfferDialog(referralDialog)}><span>I Don't Want $250 Off</span></button>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  </section>;
}
