export const firstProjectOfferSource = 'first-project-offer';
export const firstProjectOfferAmount = '$500 OFF';
export const firstProjectOfferHeadline = 'Your First Home Remodeling Project';

const shownKey = 'frame-finish.first-project-offer-shown';
const dismissedKey = 'frame-finish.first-project-offer-dismissed';
let shown = false;
let dismissed = false;

export function canAutoOpenProjectOffer() {
  if (shown || dismissed) return false;
  try {
    return sessionStorage.getItem(shownKey) !== 'true' && localStorage.getItem(dismissedKey) !== 'true';
  } catch {
    return true;
  }
}

export function markProjectOfferShown() {
  shown = true;
  try { sessionStorage.setItem(shownKey, 'true'); } catch { /* Keep the in-page flag when storage is unavailable. */ }
}

export function dismissProjectOffer() {
  dismissed = true;
  try { localStorage.setItem(dismissedKey, 'true'); } catch { /* Keep the in-page flag when storage is unavailable. */ }
}

export function closeOfferDialog(dialog: HTMLDialogElement) {
  if (!dialog.open || dialog.hasAttribute('data-offer-closing')) return;
  dialog.setAttribute('data-offer-closing', '');
  const finish = () => {
    dialog.close();
    dialog.removeAttribute('data-offer-closing');
  };
  const animation = dialog.getAnimations?.().find(animation =>
    'animationName' in animation && animation.animationName === 'project-offer-fade-out');
  if (animation) void animation.finished.then(finish, finish);
  else finish();
}

export function closeOnOfferBackdrop(dialog: HTMLDialogElement, event: MouseEvent) {
  if (event.target !== dialog) return;
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) closeOfferDialog(dialog);
}
