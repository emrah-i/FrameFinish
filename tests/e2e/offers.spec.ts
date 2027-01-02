import { expect, type Page } from '@playwright/test';
import { fillRequest, submitQuote, submitToPreview, test } from './fixtures';

const shownKey = 'frame-finish.first-project-offer-shown';
const dismissedKey = 'frame-finish.first-project-offer-dismissed';
const claimTitle = 'Unlock Your Discount';

async function scrollToHeroBoundary(page: Page, offset: number) {
  await page.evaluate(async offset => {
    const hero = document.querySelector('main > .quote-form-hero')!.getBoundingClientRect();
    const header = document.querySelector('.site-header')!.getBoundingClientRect();
    const previous = window.scrollY;
    window.scrollTo({ top: Math.ceil(previous + hero.bottom - header.bottom) + offset, behavior: 'instant' });
    if (window.scrollY !== previous) {
      await new Promise<void>(resolve => window.addEventListener('scroll', () => resolve(), { once: true }));
    }
  }, offset);
}

test('shows both footer offers and sends the $500 offer source with a quote', async ({ page, browserName, isMobile }) => {
  await page.goto('/');
  const offers = page.getByRole('region', { name: 'Special offers' });
  const claim = offers.getByRole('link', { name: 'Claim Offer' });
  const referral = offers.getByRole('link', { name: 'Refer a Friend' });
  await expect(offers.getByRole('heading')).toHaveText(['$500 OFF', 'Refer a Friend']);
  await expect(offers.getByRole('paragraph').and(offers.getByText('Give $250, Get $250', { exact: true }))).toBeVisible();
  const tagline = page.getByRole('contentinfo').locator('.footer-brand p');
  expect(await tagline.innerText()).toBe('Better Homes,\nBetter Living');
  for (const width of browserName === 'chromium' && !isMobile ? [320, 700, 701, 768, 1440] : []) {
    await page.setViewportSize({ width, height: 900 });
    const cards = await offers.locator(':scope > div').evaluateAll(elements => elements.map(element => element.getBoundingClientRect()));
    expect(cards[1].top).toBeGreaterThan(cards[0].bottom);
    expect((await claim.boundingBox())?.width).toBe((await referral.boundingBox())?.width);
    await expect.poll(() => offers.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
  await claim.click();
  const dialog = page.getByRole('dialog', { name: claimTitle });
  await expect(dialog).toHaveAccessibleDescription('Enter your details and we’ll contact you about your estimate and discount.');
  await expect(dialog.locator('.form-contact-notice')).toHaveText(
    'We’ll use the information you provide to contact you by phone or email about your inquiry.',
  );
  await expect(dialog.locator('.form-contact-notice + button[type="submit"]')).toBeVisible();
  await fillRequest(dialog);
  expect(await submitToPreview(page, submitQuote(dialog))).toMatchObject({
    source: 'first-project-offer', formId: 'estimate-modal-form',
  });
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(claim).toBeFocused();
  await referral.click();
  const referralOffer = page.getByRole('dialog', { name: 'Refer a Friend' });
  await expect(referralOffer.getByRole('heading')).toBeFocused();
  await referralOffer.getByRole('button', { name: "I Don't Want $250 Off" }).click();
  await expect(referral).toBeFocused();
  await referral.click();
  await referralOffer.getByRole('link', { name: 'Contact Us' }).click();
  await expect(page).toHaveURL(/\/contact#estimate-contact$/);
  await expect(page.getByRole('form', { name: 'Send a message' })).toBeVisible();
});

test.describe('automatic $500 project offer', () => {
  test.use({ autoOffer: true });

  test('waits for the hero to clear, focuses Full Name, and remembers dismissal', async ({ page }) => {
    await page.goto('/');
    const offer = page.getByRole('dialog', { name: claimTitle });
    const priorFocus = page.getByRole('banner').locator('.wordmark');
    await priorFocus.focus();
    await scrollToHeroBoundary(page, -150);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await expect(offer).toHaveCount(0);
    await scrollToHeroBoundary(page, 20);
    await expect(offer.getByLabel('Full Name')).toBeFocused();
    await expect(offer).toHaveCSS('animation-name', 'none');
    await expect.poll(() => page.evaluate(key => sessionStorage.getItem(key), shownKey)).toBe('true');
    await page.keyboard.press('Escape');
    await expect(offer).toHaveCount(0);
    await expect(priorFocus).toBeFocused();
    await expect.poll(() => page.evaluate(key => localStorage.getItem(key), dismissedKey)).toBe('true');
    await page.evaluate(key => sessionStorage.removeItem(key), shownKey);
    await page.goto('/');
    await scrollToHeroBoundary(page, 20);
    await expect(offer).toHaveCount(0);
    await page.getByRole('contentinfo').getByRole('link', { name: 'Claim Offer' }).click();
    await expect(offer).toBeVisible();
  });

  test('works on service and community heroes and waits while another quote dialog is open', async ({ page }) => {
    for (const path of ['/services/kitchen', '/service-areas/norman']) {
      await page.goto(path);
      const footer = page.getByRole('contentinfo');
      const quoteTrigger = footer.getByRole('link', { name: /Get a FREE quote/i });
      await quoteTrigger.evaluate((link: HTMLElement) => link.click());
      const quote = page.getByRole('dialog', { name: /Get a FREE Quote/i });
      const offer = page.getByRole('dialog', { name: claimTitle });
      await expect(quote).toBeVisible();
      await scrollToHeroBoundary(page, 20);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
      await expect(offer).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(quote).toHaveCount(0);
      await expect(quoteTrigger).toBeFocused();
      await expect(offer).toHaveCount(0);
      await page.evaluate(() => window.scrollBy(0, 240));
      await expect(offer).toBeVisible();
      await offer.getByRole('button', { name: 'Close offer' }).click();
      await expect.poll(() => page.evaluate(key => localStorage.getItem(key), dismissedKey)).toBe('true');
      await page.evaluate(([shown, dismissed]) => {
        sessionStorage.removeItem(shown);
        localStorage.removeItem(dismissed);
      }, [shownKey, dismissedKey]);
    }
    await page.goto('/contact');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test('animates the offer and keeps the dialog open while fading out', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/contact');
  await page.getByRole('link', { name: 'Claim Offer' }).click();
  const offer = page.getByRole('dialog', { name: claimTitle });
  await expect(offer).toHaveCSS('animation-name', 'project-offer-enter');
  const closing = await offer.evaluate((dialog: HTMLDialogElement) => {
    dialog.querySelector<HTMLButtonElement>('.dialog-close')!.click();
    return { open: dialog.open, animation: getComputedStyle(dialog).animationName };
  });
  expect(closing).toEqual({ open: true, animation: 'project-offer-fade-out' });
  await expect(offer).toHaveCount(0);
});

test('both offer dialogs show a summary beside the content only on wider screens', async ({ page, browserName, isMobile }) => {
  await page.goto('/contact');
  for (const width of browserName === 'chromium' && !isMobile ? [320, 736, 737, 1440] : [page.viewportSize()!.width]) {
    await page.setViewportSize({ width, height: 740 });
    for (const [trigger, title] of [['Claim Offer', claimTitle], ['Refer a Friend', 'Refer a Friend']]) {
      await page.getByRole('contentinfo').getByRole('link', { name: trigger, exact: true }).click();
      const offer = page.getByRole('dialog', { name: title });
      const summary = offer.locator('.offer-dialog-summary');
      const panel = offer.locator('.offer-dialog-content');
      await expect(panel).toHaveCSS('padding-top', width <= 736 ? '12px' : '16px');
      await expect(panel).toHaveCSS('padding-bottom', '12px');
      if (width <= 736) await expect(panel).toHaveCSS('padding-inline-start', '14px');
      if (width <= 736) await expect(summary).toBeHidden();
      else {
        await expect(summary).toBeVisible();
        const left = (await summary.boundingBox())!;
        const right = (await panel.boundingBox())!;
        expect(left.y).toBe(right.y);
        expect(left.x + left.width).toBeCloseTo(right.x, 0);
      }
      await expect.poll(() => offer.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
      await offer.getByRole('button', { name: 'Close offer' }).click();
      await expect(offer).toHaveCount(0);
    }
  }
});

test('matches the glow and animates both offer dismiss labels', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/contact');
  const footer = page.getByRole('contentinfo');
  const claim = footer.getByRole('link', { name: 'Claim Offer' });
  const referral = footer.getByRole('link', { name: 'Refer a Friend' });
  await claim.hover();
  await expect(claim).toHaveCSS('box-shadow', /0px 0px 22px 0px/);
  const glow = await claim.evaluate(link => getComputedStyle(link).boxShadow);
  await referral.hover();
  await expect(referral).toHaveCSS('box-shadow', glow);

  for (const [trigger, title, amount] of [[claim, claimTitle, '$500'], [referral, 'Refer a Friend', '$250']] as const) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await trigger.click();
    const offer = page.getByRole('dialog', { name: title });
    const dismiss = offer.getByRole('button', { name: `I Don't Want ${amount} Off` });
    const label = dismiss.locator('span');
    await expect(label).toHaveCSS('background-size', '0% 2px');
    await expect(label).toHaveCSS('transition-duration', '0.125s');
    await dismiss.hover();
    await expect(label).toHaveCSS('background-size', '100% 2px');
    await offer.getByRole('button', { name: 'Close offer' }).hover();
    await expect(label).toHaveCSS('background-size', '0% 2px');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.keyboard.press('Tab');
    await dismiss.focus();
    await expect(label).toHaveCSS('background-size', '100% 2px');
    await expect(label).toHaveCSS('transition-duration', '0s');
    await dismiss.click();
    await expect(offer).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }
});

test('shows the $500 coupon before the quote section and opens the offer from it', async ({ page }) => {
  for (const path of ['/', '/service-areas/norman', '/services/kitchen']) {
    await page.goto(path);
    await expect(page.locator('#first-project-coupon + .estimate-section')).toHaveCount(1);
    await expect(page.locator('#customer-reviews, .hero-google-rating')).toHaveCount(0);
    const coupon = page.getByRole('region', { name: 'Get $500 OFF Your First Home Remodeling Project' });
    await expect(coupon).toHaveCSS('background-color', 'rgb(23, 23, 23)');
    const claim = coupon.getByRole('link', { name: 'Claim Offer' });
    await claim.click();
    await expect(page.getByRole('dialog', { name: claimTitle })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(claim).toBeFocused();
  }
});

test('stacks the coupon stub and turns its perforation on phones', async ({ page }) => {
  for (const width of [1440, 1024, 768, 701, 700, 390, 320]) {
    await page.setViewportSize({ width, height: 860 });
    await page.goto('/');
    const coupon = page.locator('#first-project-coupon');
    const stub = coupon.locator('.coupon-stub');
    await expect(stub).toHaveText('$500OFF');
    await expect(stub).toHaveCSS('background-color', 'rgb(251, 93, 50)');
    await expect(stub).toHaveCSS(width <= 700 ? 'border-bottom-style' : 'border-right-style', 'dashed');
    const stubBox = (await stub.boundingBox())!;
    const bodyBox = (await coupon.locator('.coupon-body').boundingBox())!;
    if (width <= 700) expect(bodyBox.y).toBeCloseTo(stubBox.y + stubBox.height, 0);
    else expect(bodyBox.x).toBeCloseTo(stubBox.x + stubBox.width, 0);
    expect(await coupon.evaluate(section => section.scrollWidth <= section.clientWidth + 1)).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  }
});
