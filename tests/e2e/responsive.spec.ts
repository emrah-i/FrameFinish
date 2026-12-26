import { expect, type Locator, type Page } from '@playwright/test';
import { businessPhone, businessPhoneHref, dialog, fillRequest, quoteButton, submitQuote, submitToPreview, test } from './fixtures';

async function expectNoPageOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
}

async function expectInsideViewport(locator: Locator) {
  await expect(locator).toBeVisible();
  await expect.poll(() => locator.evaluate(element => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    return left >= -1 && top >= -1 && right <= clientWidth + 1 && bottom <= clientHeight + 1;
  })).toBe(true);
}

async function expectReviewBadgeLayout(page: Page) {
  const badge = page.locator('.hero-google-rating');
  await expect(badge).toBeVisible();
  await expect(badge).toHaveCSS('border-top-width', '0px');
  await expect(badge).toHaveCSS('border-radius', await page.locator('.hero-cta-buttons .button-secondary').evaluate(
    element => getComputedStyle(element).borderRadius));
  const logos = badge.locator('.hero-review-logo');
  await expect(logos.nth(0)).toHaveClass(/hero-review-yelp/);
  await expect(logos.nth(1)).toHaveClass(/hero-review-facebook/);
  await expect(logos.nth(2)).toHaveClass(/hero-review-google/);
  await expect(logos.nth(0)).toHaveCSS('background-color', 'rgb(211, 35, 35)');
  await expect(logos.nth(1)).toHaveCSS('background-color', 'rgb(24, 119, 242)');
  await expect(logos.nth(2)).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect.poll(() => logos.evaluateAll(elements => elements.every(element =>
    ['Top', 'Right', 'Bottom', 'Left'].every(side =>
      getComputedStyle(element).getPropertyValue(`border-${side.toLowerCase()}-width`) === '0px')
  ))).toBe(true);
  await expect.poll(() => badge.evaluate(element => {
    const badge = element.getBoundingClientRect();
    const copy = element.closest('.hero-copy')!.getBoundingClientRect();
    const subtitle = element.closest('.hero-copy')!.querySelector('p:not(.hero-eyebrow)')!.getBoundingClientRect();
    const buttons = element.nextElementSibling!.getBoundingClientRect();
    const trustPoints = element.parentElement!.querySelector('.hero-trust-points')!;
    return Math.abs(badge.top - subtitle.bottom - 18) <= 1 &&
      Math.abs(buttons.top - badge.bottom - 24) <= 1 &&
      Math.abs(trustPoints.getBoundingClientRect().top - buttons.bottom - 24) <= 1 &&
      badge.right <= copy.right &&
      element.scrollWidth <= element.clientWidth;
  })).toBe(true);
}

test('keeps county and local headlines and the trust grid readable across screen sizes', async ({ page }) => {
  test.slow(); // Loads many pages at several widths.
  const grid = page.locator('.hero-trust-points');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/services/kitchen', '/services/bathroom', '/services/basement-remodeling', '/service-areas/norman']) {
      await page.goto(path);
      const city = page.locator('h1 .hero-city');
      await expect(city).toHaveText(path === '/service-areas/norman' ? 'Norman' : 'Oklahoma County');
      await expect.poll(() => city.evaluate(element => getComputedStyle(element, '::after').maskImage)).toContain('data:image/svg+xml');
      await expect.poll(() => city.evaluate(element => getComputedStyle(element, '::after').height)).toBe('11px');
      await expect(city.locator('..')).toHaveCSS('max-width', 'none');
      if (path === '/') {
        await expect(page.getByRole('heading', { name: 'Kitchens, Bathrooms, and Basements Done Right' })).toBeAttached();
        const closing = page.locator('#services-title .pencil-underline');
        await expect(closing).toHaveText('Done Right');
        await expect.poll(() => closing.evaluate(element => getComputedStyle(element, '::after').height)).toBe('11px');
        const headline = page.locator('#hero-title');
        await expect(headline).toHaveText('Home Remodeling Experts in Oklahoma County, OK');
        await expect(headline.locator('br')).toHaveCount(1);
      } else if (path.startsWith('/services/')) {
        await expect(city.locator('..').locator('br')).toHaveCount(0);
      } else {
        await expect(page.locator('#hero-title')).toHaveText('Home Remodeling Experts in Norman, OK');
      }
      if (!path.startsWith('/services/')) await expect.poll(() => page.locator('#home-hero').evaluate(hero => {
        const heading = hero.querySelector('h1')!;
        const subheader = hero.querySelector('.hero-subheader')!;
        const range = document.createRange();
        range.selectNodeContents(heading);
        const headingLeft = heading.getBoundingClientRect().left;
        const visibleWidth = Math.max(...Array.from(range.getClientRects(), rect => rect.right - headingLeft));
        const subheaderWidth = subheader.getBoundingClientRect().width;
        return Math.abs(subheaderWidth / visibleWidth - .95) <= .01 && subheader.getBoundingClientRect().right <= headingLeft + visibleWidth + 1;
      })).toBe(true);
      await expect(grid.getByRole('listitem')).toHaveText([
        'Licensed & Insured', 'FREE In-Home Estimates', 'Locally Owned & Operated', 'Fixed-Price Proposals',
      ]);
      const badge = page.locator('.hero-google-rating');
      await expect(badge).toHaveAccessibleName('Read 46 customer reviews, rated 4.9 out of 5');
      await expect(badge).toHaveAttribute('href', '#customer-reviews');
      await expect(badge.locator('.hero-review-sources')).toHaveText('Google, Facebook & Yelp reviews');
      await expect(badge.locator('.review-stars-row').first().locator('svg')).toHaveCount(5);
      await expect(badge.locator('.review-stars-row').first()).toHaveCSS('color', 'rgb(155, 148, 140)');
      await expect(badge.locator('.review-stars-fill')).toHaveCSS('color', 'rgb(255, 196, 0)');
      await expect(badge.locator('.review-stars-row svg').first()).toHaveCSS('border-top-width', '0px');
      await expect(badge.locator('.review-stars-row svg').first()).toHaveCSS('stroke', 'none');
      await expect(badge.locator('.hero-review-logo')).toHaveCount(3);
      await expect.poll(() => badge.locator('img').evaluateAll(images =>
        images.every(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0))).toBe(true);
      await expectReviewBadgeLayout(page);
      await expect(grid).toHaveCSS('margin-top', '0px');
      await expect(grid).toHaveCSS('row-gap', '24px');
      await expect(grid).toHaveCSS('line-height', '24px');
      await expect(grid).toHaveCSS('font-size', width <= 620 ? '15px' : '16px');
      await expect(grid.locator('svg').first()).toHaveCSS('width', '24px');
      await expect.poll(() => grid.evaluate(element => {
        const aligned = Array.from(element.querySelectorAll('li')).every(item =>
          item.querySelector('svg')!.getBoundingClientRect().top === item.querySelector('span')!.getBoundingClientRect().top
        );
        const [first, second, third, fourth] = Array.from(element.children, item => item.getBoundingClientRect());
        return aligned && first.top === second.top && third.top === fourth.top && third.top > first.bottom &&
          first.left === third.left && second.left === fourth.left && second.left > first.left;
      })).toBe(true);
      await expect.poll(() => page.locator('.hero-cta-buttons').evaluate(container => {
        const buttons = Array.from(container.children, button => button.getBoundingClientRect());
        const stacked = buttons[0].top !== buttons[1].top;
        const home = !!container.closest('.home-hero');
        if (home) {
          const copy = container.closest('.hero-copy')!;
          const style = getComputedStyle(copy);
          const width = copy.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          return buttons.every(button => button.width < width) &&
            (innerWidth <= 390 ? stacked : !stacked && buttons[0].right <= buttons[1].left);
        }
        if (innerWidth <= 390 && !stacked) return false;
        if (!stacked) return buttons[0].right <= buttons[1].left;
        const copy = container.closest('.hero-copy')!;
        const style = getComputedStyle(copy);
        const width = copy.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        return buttons.every(button => Math.abs(button.width - width) < 1 && Math.abs(button.left - container.getBoundingClientRect().left) < 1);
      })).toBe(true);
      await expectNoPageOverflow(page);
      if (width < 1100) await expect(page.locator('.hero-estimate')).toBeHidden();
      else await expect.poll(() => grid.evaluate(element => {
        const copy = element.closest('.hero-copy')!.getBoundingClientRect();
        const form = document.querySelector('.hero-estimate')!.getBoundingClientRect();
        return copy.right <= form.left;
      })).toBe(true);
      await page.locator('.hero-google-rating').evaluate(element => element.remove());
      await expect(page.locator('.hero-actions')).toHaveCSS('margin-top', width <= 620 ? '17px' : '24px');
      await expect(grid).toHaveCSS('margin-top', '0px');
      await expect.poll(() => grid.evaluate(element =>
        element.getBoundingClientRect().top - element.previousElementSibling!.getBoundingClientRect().bottom
      )).toBe(24);
    }
  }
});

test('keeps the home headline and eyebrow responsive beside the estimate form', async ({ page }) => {
  const actionWidths: number[][] = [];
  for (const width of [320, 390, 768, 1099, 1100, 1279, 1280, 1366, 1440, 1600, 1680, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    const eyebrow = page.locator('.hero-eyebrow');
    const headline = page.locator('#hero-title');
    await expect(eyebrow).toHaveText('Home remodeling across Oklahoma County');
    await expect(eyebrow).toBeVisible();
    await expect(eyebrow).toHaveCSS('text-transform', 'uppercase');
    await expect(eyebrow).toHaveCSS('font-weight', '800');
    await expect(eyebrow).toHaveCSS('white-space', 'nowrap');
    await expect.poll(() => eyebrow.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await expect(headline).toHaveText('Home Remodeling Experts in Oklahoma County, OK');
    await expect.poll(() => headline.locator('br').evaluate(breakElement =>
      breakElement.previousSibling?.textContent?.trimEnd() === 'Home Remodeling Experts' &&
      breakElement.nextSibling?.textContent?.trim() === 'in'
    )).toBe(true);
    const layout = await page.locator('#home-hero').evaluate(hero => {
      const heading = hero.querySelector('h1')!;
      const copy = hero.querySelector('.hero-copy')!;
      const subheader = hero.querySelector('.hero-subheader')!;
      const review = hero.querySelector('.hero-google-rating')!;
      const headingStyle = getComputedStyle(heading);
      const copyStyle = getComputedStyle(copy);
      const headingBounds = heading.getBoundingClientRect();
      const subheaderBounds = subheader.getBoundingClientRect();
      const reviewBounds = review.getBoundingClientRect();
      const buttons = Array.from(hero.querySelectorAll('.hero-cta-buttons .button'), button => button.getBoundingClientRect().width);
      const form = hero.querySelector('.hero-estimate')!;
      const formBounds = form.getBoundingClientRect();
      const firstLine = document.createRange();
      firstLine.selectNodeContents(heading.firstChild!);
      const headline = document.createRange();
      headline.selectNodeContents(heading);
      const visibleHeadlineWidth = Math.max(...Array.from(headline.getClientRects(), rect => rect.right - headingBounds.left));
      const contentWidth = copy.clientWidth - parseFloat(copyStyle.paddingLeft) - parseFloat(copyStyle.paddingRight);
      return {
        lineCount: headingBounds.height / parseFloat(headingStyle.lineHeight),
        headingFits: heading.scrollWidth <= heading.clientWidth + 1,
        headingWidth: headingBounds.width,
        visibleHeadlineWidth,
        firstLineRatio: firstLine.getBoundingClientRect().width / innerWidth,
        subheaderWidth: subheaderBounds.width,
        reviewWidth: reviewBounds.width,
        buttons,
        contentWidth,
        formVisible: getComputedStyle(form).display !== 'none',
        noCollision: getComputedStyle(form).display === 'none' ||
          headingBounds.right <= formBounds.left && subheaderBounds.right <= formBounds.left,
      };
    });
    actionWidths.push(layout.buttons);
    expect(layout.lineCount).toBeCloseTo(2, 1);
    expect(layout.headingFits).toBe(true);
    expect(layout.noCollision).toBe(true);
    expect(layout.formVisible).toBe(width >= 1100);
    expect(layout.subheaderWidth / layout.visibleHeadlineWidth).toBeCloseTo(.95, 2);
    expect(layout.subheaderWidth).toBeLessThanOrEqual(layout.visibleHeadlineWidth);
    if (width >= 1100) {
      expect(layout.firstLineRatio).toBeGreaterThanOrEqual(.4);
      expect(layout.firstLineRatio).toBeLessThanOrEqual(.6);
    } else {
      expect(layout.headingWidth).toBeCloseTo(layout.contentWidth, 0);
      expect(layout.subheaderWidth).toBeLessThanOrEqual(layout.contentWidth * .95);
    }
    if (layout.contentWidth > 406) expect(layout.reviewWidth).toBeLessThan(layout.contentWidth);
    await expectNoPageOverflow(page);
  }
  for (const widths of actionWidths) {
    expect(widths[0]).toBeCloseTo(actionWidths[0][0], 1);
    expect(widths[1]).toBeCloseTo(actionWidths[0][1], 1);
  }

  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/service-areas/norman');
  await expect(page.locator('.hero-eyebrow')).toBeVisible();
  await expect(page.locator('.hero-eyebrow')).toHaveText('Home remodeling in Norman, OK');
});

test('loads production reviews in responsive batches and columns', async ({ page }) => {
  for (const [width, batchSize, columns] of [[390, 3, 1], [768, 6, 2], [1440, 8, 4]] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const reviews = page.getByRole('region', { name: 'Remodeling Reviews from Homeowners Like You' });
    const cards = reviews.getByRole('listitem');
    const more = reviews.getByRole('button', { name: 'Load More' });
    await expect(cards).toHaveCount(batchSize);
    await expect.poll(() => reviews.locator('.google-reviews-grid').evaluate(element =>
      getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(columns);
    await expect.poll(() => reviews.locator('.google-reviews-platform-actions').evaluate(element =>
      getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(width <= 620 ? 1 : 3);
    const expand = reviews.locator('.google-review-expand').first();
    await expect(expand).toBeVisible();
    await expand.click();
    await expect(expand).toHaveAttribute('aria-expanded', 'true');
    await expect(expand).toHaveText('Read less');
    await more.click();
    await expect(cards).toHaveCount(batchSize * 2);
    await expect(cards.nth(batchSize)).toBeFocused();
    if (width === 1440) {
      while (await more.isVisible()) await more.click();
      await expect(cards).toHaveCount(46);
      await expect(more).toBeHidden();
    }
    await expectNoPageOverflow(page);
  }
});

test('smoothly scrolls See Our Work links and preserves focus and history', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const scrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (options) {
      if (typeof options === 'object' && options.behavior === 'smooth') this.setAttribute('data-test-smooth-scroll', '');
      scrollIntoView.call(this, options);
    };
  });
  for (const { path, hash } of [
    { path: '/', hash: '#why-choose-us' },
    { path: '/services/kitchen', hash: '#featured-work' },
  ]) {
    await page.goto(path);
    const link = page.getByRole('link', { name: 'See Our Work' });
    if (path === '/') await link.click();
    else await link.press('Enter');
    const target = page.locator(hash);
    await expect(page).toHaveURL(new RegExp(hash + '$'));
    await expect(target).toBeFocused();
    await expect(target).toHaveAttribute('data-test-smooth-scroll', '');
    await expect.poll(() => target.evaluate(element => {
      const header = document.querySelector('.site-header')!.getBoundingClientRect();
      const top = element.getBoundingClientRect().top;
      return top >= header.bottom && top < window.innerHeight / 2;
    })).toBe(true);
    await page.goBack();
    expect(new URL(page.url()).hash).toBe('');
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('link', { name: 'See Our Work' }).click();
  await expect(page).toHaveURL(/#why-choose-us$/);
  await expect(page.locator('#why-choose-us[data-test-smooth-scroll]')).toHaveCount(0);
});

test('keeps header navigation and the sticky quote usable across their breakpoints', async ({ page }) => {
  const header = page.getByRole('banner');
  const menu = header.getByRole('button', { name: 'Open menu' });
  const desktop = header.getByRole('navigation', { name: 'Main navigation' });
  const stickyForm = header.getByRole('form', { name: 'Quick quote request' });
  const compact = header.locator('.sticky-estimate-compact').getByRole('link', { name: quoteButton });
  const contactStrip = header.locator('.contact-strip');
  const hours = contactStrip.locator('.header-hours');
  const stripPhone = contactStrip.locator('.header-phone');
  const mobileCall = header.locator('.mobile-call-action');

  for (const width of [320, 680, 768, 860, 1099, 1100, 1440]) {
    await test.step(width + 'px', async () => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/services/kitchen');
      const wordmark = header.locator('.wordmark img');
      await expect(wordmark).toHaveJSProperty('naturalWidth', 1941);
      await expect(wordmark).toHaveCSS('object-position', '50% 36%');
      const logo = (await wordmark.boundingBox())!;
      const navRow = (await header.locator('.header-inner').boundingBox())!;
      expect(Math.abs(logo.y + logo.height / 2 - (navRow.y + navRow.height / 2))).toBeLessThan(0.25);
      if (width < 1100) {
        await expectInsideViewport(menu);
        await expectInsideViewport(mobileCall);
        await expect(mobileCall).toHaveAttribute('href', businessPhoneHref);
        await expect(desktop).toBeHidden();
        await expect(menu).toHaveCSS('background-color', 'rgb(251, 93, 50)');
        const toggle = (await menu.boundingBox())!;
        const call = (await mobileCall.boundingBox())!;
        expect(logo.x + logo.width).toBeLessThan(call.x);
        expect(call.x + call.width).toBeLessThan(toggle.x);
        await expect(hours).toBeHidden();
        await expect(stripPhone).toBeHidden();
        await page.locator('#featured-work').scrollIntoViewIfNeeded();
        await expectInsideViewport(mobileCall);
        await expect(header.locator('.header-estimate, .header-contact, .sticky-estimate').filter({ visible: true })).toHaveCount(0);
        await expectNoPageOverflow(page);
        return;
      } else {
        await expectInsideViewport(desktop);
        expect(logo.x + logo.width).toBeLessThan((await desktop.boundingBox())!.x);
        await expect(menu).toBeHidden();
      }
      await expect(mobileCall).toBeHidden();
      await expectInsideViewport(stripPhone);
      await expect(stripPhone).toHaveText(businessPhone);
      await expect(stripPhone).toHaveAttribute('href', businessPhoneHref);
      await expectInsideViewport(hours);
      const phoneBounds = (await stripPhone.boundingBox())!;
      const stripInner = (await contactStrip.locator('.contact-strip-inner').boundingBox())!;
      expect(Math.abs(phoneBounds.x + phoneBounds.width - stripInner.x - stripInner.width)).toBeLessThan(1);
      const stripBounds = (await contactStrip.boundingBox())!;
      expect(stripBounds.height).toBe(36);
      const stripCenter = stripBounds.y + stripBounds.height / 2;
      for (const item of [contactStrip.locator('.header-location'), hours, stripPhone]) {
        const { y, height } = (await item.boundingBox())!;
        expect(Math.abs(y + height / 2 - stripCenter)).toBeLessThan(0.25);
      }
      await expectInsideViewport(header.getByRole('link', { name: quoteButton }));
      await expectNoPageOverflow(page);
      await page.locator('#featured-work').scrollIntoViewIfNeeded();
      await expect(hours).toBeHidden();
      await expect(stripPhone).toBeHidden();
      const stickyHours = header.locator('.header-contact .header-hours');
      await expectInsideViewport(stickyHours);
      await expect(stickyHours).toHaveText('Mon-Sat 9 AM-6 PM CST');
      const stickyPhone = header.locator('.header-contact .header-phone');
      await expectInsideViewport(stickyPhone);
      await expect(stickyPhone).toHaveText(businessPhone);
      await expect(stickyPhone).toHaveAttribute('href', businessPhoneHref);
      const clock = stickyHours.locator('svg[data-icon="clock"]');
      await expect(clock).toHaveCSS('width', '15px');
      await expect(clock).toHaveCSS('height', '15px');
      await expect(header.locator('.header-location')).toBeHidden();
      if (width >= 1100) {
        await expectInsideViewport(stickyForm.getByLabel('Full Name'));
        await expectInsideViewport(submitQuote(stickyForm));
        await expect(compact).toBeHidden();
      } else {
        await expect(compact).toBeHidden();
        await expect(header.locator('.sticky-estimate')).toBeHidden();
        await expect.poll(() => page.locator('html').evaluate(element => getComputedStyle(element).getPropertyValue('--estimate-bar-height').trim())).toBe('0px');
        await expect(stickyForm).toBeHidden();
      }
      await expectNoPageOverflow(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(header.locator('.header-location')).toBeVisible();
    });
  }
});

test('restores keyboard focus across the mobile menu, desktop resize, and skip link', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1099, height: 800 });
  await page.goto('/');
  const header = page.getByRole('banner');
  const open = header.getByRole('button', { name: 'Open menu' });
  const mobile = header.getByRole('navigation', { name: 'Mobile navigation' });
  const desktop = header.getByRole('navigation', { name: 'Main navigation' });
  const mobileServices = mobile.getByRole('button', { name: 'Services', exact: true });
  const kitchen = mobile.getByRole('link', { name: 'Kitchens', exact: true });
  await expect(header.locator('#mobile-navigation')).toHaveCSS('transition-duration', '0s');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  await open.press('Enter');
  await expect(header.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  await mobileServices.press('Enter');
  await kitchen.press('Escape');
  await expect(mobileServices).toBeFocused();
  await mobileServices.press('Escape');
  await expect(mobile).toBeHidden();
  await expect(open).toBeFocused();

  await page.clock.fastForward(300);
  await open.press('Enter');
  await mobileServices.press('Enter');
  await kitchen.focus();
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(mobile).toBeHidden();
  await expect(desktop.getByRole('button', { name: 'Services', exact: true })).toBeFocused();
});

test('fits narrow pages and makes a quote dialog on a short phone scrollable and submittable', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 320, height: 570 });
  for (const path of ['/services/kitchen', '/services/bathroom', '/services/basement-remodeling', '/contact', '/about', '/privacy', '/terms', '/']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoPageOverflow(page);
  }
  const header = page.getByRole('banner');
  await header.getByRole('button', { name: 'Open menu' }).click();
  await page.clock.fastForward(300);
  await header.getByRole('button', { name: 'Close menu' }).click();
  const heroQuote = page.locator('.hero-cta-buttons').getByRole('link', { name: quoteButton });
  await heroQuote.click();

  const quote = dialog(page);
  await expectInsideViewport(quote);
  await expect(quote.getByRole('button', { name: 'Close quote request' })).toBeInViewport({ ratio: 0.95 });
  await fillRequest(quote);
  await submitQuote(quote).scrollIntoViewIfNeeded();
  await expect(submitQuote(quote)).toBeInViewport({ ratio: 0.95 });
  await submitToPreview(page, submitQuote(quote));
  await quote.getByRole('button', { name: 'Done' }).click();
  await expect(heroQuote).toBeFocused();
});

test('advances the process only until the customer chooses a step', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/');
  const process = page.getByRole('region', { name: 'Our Home Remodeling Process' });
  const stepTwo = process.getByRole('button', { name: /Step 2/ });
  await stepTwo.scrollIntoViewIfNeeded();
  await expect(stepTwo).toHaveAttribute('aria-current', 'step');
  const first = process.getByRole('button', { name: /Step 1/ });
  await first.click();
  await page.clock.runFor(4_200);
  await expect(first).toHaveAttribute('aria-current', 'step');
});

test('keeps the keyboard-selected gallery photo in view after a wide-to-narrow resize', async ({ page }) => {
  await page.goto('/services/bathroom');
  const featured = page.getByRole('region', { name: 'Bathroom Remodeling Project Ideas for You' });
  const selected = featured.locator('button[tabindex="0"]');
  await selected.scrollIntoViewIfNeeded();
  await page.setViewportSize({ width: 390, height: 800 });
  await selected.scrollIntoViewIfNeeded();
  await selected.press('ArrowRight');
  await expect(selected).toHaveAccessibleName(/Bathroom Remodeling.*Completed bathroom/);
  await expect(selected).toBeFocused();
  await expect(selected).toBeInViewport({ ratio: 0.95 });
});

test('matches the home carousel image sizing and returning block to the form on desktop', async ({ page }) => {
  for (const width of [1024, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const inspiration = page.locator('#why-choose-us button[tabindex="0"] img');
    await inspiration.scrollIntoViewIfNeeded();

    const returning = page.locator('#why-customers-return button[tabindex="0"] img');
    await returning.scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('.estimate-section-inner').evaluate(section => {
      const gallery = section.querySelector('.estimate-section-copy')!.getBoundingClientRect();
      const carousel = section.querySelector('.media-carousel-viewport')!.getBoundingClientRect();
      const button = section.querySelector('.gallery-photo-button')!.getBoundingClientRect();
      const image = section.querySelector('.gallery-photo-button img')!.getBoundingClientRect();
      const form = section.querySelector('.estimate-form-panel')!.getBoundingClientRect();
      return Math.abs(gallery.top - form.top) < 1 && Math.abs(gallery.bottom - form.bottom) < 1 &&
        Math.abs(carousel.bottom - form.bottom) < 1 && Math.abs(button.bottom - form.bottom) < 1 &&
        Math.abs(image.bottom - form.bottom) < 1;
    })).toBe(true);
  }
});

test('shows gallery photos in their own shape without empty space', async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/services/kitchen', '/services/bathroom', '/services/basement-remodeling']) {
      await page.goto(path);
      const problems = await page.locator('.gallery-photo-button img').evaluateAll(images => images.flatMap(element => {
        const image = element as HTMLImageElement;
        const photo = image.getBoundingClientRect();
        const frame = image.closest('button')!.getBoundingClientRect();
        const column = image.closest('.media-carousel-viewport')!.clientWidth;
        const shape = Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
        const natural = Math.abs(photo.width / photo.height - shape) < .02;
        const limited = Math.abs(photo.width - column) < 1 && getComputedStyle(image).objectFit === 'cover';
        const filled = Math.abs(photo.width - frame.width) < 1 && Math.abs(photo.height - frame.height) < 1;
        return filled && (natural || limited) ? [] : [`${image.src} ${photo.width}x${photo.height} in ${frame.width}x${frame.height}`];
      }));
      expect(problems, `${path} at ${width}px`).toEqual([]);
    }
  }
});

test('shows service eyebrows and keeps the headline to two lines', async ({ page }) => {
  for (const width of [320, 390, 768, 1099, 1100, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, text] of [
      ['/services/kitchen', 'Cabinets, Countertops & Custom Layouts'],
      ['/services/bathroom', 'Showers, Vanities & Tub Conversions'],
      ['/services/basement-remodeling', 'Family Rooms, Offices & Storage'],
    ]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const eyebrow = page.locator('.hero-eyebrow');
      await expect(eyebrow).toHaveText(text);
      expect(await eyebrow.evaluate(element => element.scrollWidth <= element.clientWidth), `${path} eyebrow at ${width}px`).toBe(true);
      expect(await page.locator('h1').evaluate(heading =>
        Math.round(heading.getBoundingClientRect().height / parseFloat(getComputedStyle(heading).lineHeight))), `${path} headline at ${width}px`).toBe(2);
    }
  }
});

test('keeps enlarged gallery images inside the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/');
  const gallery = page.getByRole('group', { name: 'Remodeling inspiration' });
  await gallery.locator('button[tabindex="0"]').click();
  const dialog = gallery.getByRole('dialog');
  const image = dialog.getByRole('img');
  await expect(dialog).toBeVisible();
  await expect.poll(() => image.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const dialogBounds = element.closest('dialog')!.getBoundingClientRect();
    return bounds.height <= innerHeight - 144 + 1 && bounds.width <= innerWidth - 24 + 1 &&
      dialogBounds.top >= 12 - 1 && dialogBounds.bottom <= innerHeight - 12 + 1;
  })).toBe(true);
});


test('keeps the requested paired rows across form variants and screen sizes', async ({ page }) => {
  test.setTimeout(120000);
  for (const width of [320, 390, 700, 759, 760, 768, 800, 801, 900, 901, 1024, 1099, 1100, 1180, 1366, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/services/kitchen', '/services/bathroom', '/services/basement-remodeling', '/contact']) {
      await page.goto(path);
      const forms = path === '/contact' ? ['#contact-form'] : width < 1100 ? ['#bottom-estimate-form'] : ['#hero-estimate-form', '#bottom-estimate-form'];
      for (const selector of forms) {
        const form = page.locator(selector);
        await expect(form.getByLabel('ZIP Code', { exact: true })).toBeVisible();
        await expect(form.getByLabel('Project Type').locator('option[value=""]')).toHaveText('Select Type');
        await expect(form.locator('.form-contact-notice')).toHaveText('We’ll use the information you provide to contact you by phone or email about your inquiry.');
        await expect.poll(() => form.evaluate(form => {
          const button = form.querySelector('button[type=submit]')!.getBoundingClientRect();
          const notice = form.querySelector('.form-contact-notice')!.getBoundingClientRect();
          return notice.top >= button.bottom && notice.right <= form.getBoundingClientRect().right + 1;
        })).toBe(true);
        await expect.poll(() => form.evaluate(form => {
          const fields = form.querySelector('.dialog-fields')!.getBoundingClientRect();
          const button = form.querySelector('button[type=submit]')!.getBoundingClientRect();
          return Math.abs(fields.width - button.width) < 1 && Math.abs(fields.left - button.left) < 1;
        })).toBe(true);
        await expect.poll(() => form.locator('.dialog-field').evaluateAll(fields => {
          const [name, phone, email, zip, type] = fields.map(field => field.getBoundingClientRect());
          return name.width > phone.width && phone.top === email.top && zip.top === type.top &&
            phone.top > name.top && zip.top > phone.top && phone.right <= email.left && zip.right <= type.left;
        })).toBe(true);
      }
      await expect(page.locator('form a[href="/privacy"]')).toHaveCount(0);
      await expect(page.locator('#sticky-estimate-form .form-contact-notice')).toHaveCount(0);
      if (path === '/') {
        await expect(page.locator('#why-title')).toHaveText('Why Oklahoma County Homeowners Choose Us');
        await expect(page.locator('#process-title')).toHaveText('Our Home Remodeling Process');
      }
      if (path !== '/contact') {
        // Headlines fill their column.
        if (width < 760) {
          const expected = await page.locator('.hero-copy').evaluate(copy => {
            const { paddingLeft, paddingRight } = getComputedStyle(copy);
            return copy.getBoundingClientRect().width - parseFloat(paddingLeft) - parseFloat(paddingRight);
          });
          expect((await page.locator('.hero h1').boundingBox())!.width).toBeCloseTo(expected, 1);
        }
        const panel = page.locator('.estimate-form-panel');
        const formWidth = Math.min(640, Math.max(500, width * .445));
        const serviceName = { '/services/kitchen': 'Kitchen', '/services/bathroom': 'Bathroom', '/services/basement-remodeling': 'Basement' }[path];
        await expect(panel.locator('#estimate-section-title')).toHaveText(`Get a FREE ${serviceName ? `${serviceName} ` : ''}Remodeling Quote`);
        const titleLines = await panel.locator('h2').evaluate(heading =>
          Math.round(heading.getBoundingClientRect().height / parseFloat(getComputedStyle(heading).lineHeight)));
        if (width >= 700) expect(titleLines, `${path} form heading at ${width}px`).toBe(1);
        await expect(panel.locator('.section-head p')).toHaveText("Tell us how to reach you, and we'll call to discuss your remodeling project.");
        await expect(page.locator('#featured-gallery-title')).toHaveText(`Real ${serviceName ?? 'Home'}s, Real Remodeling Results`);
        await expect(panel).toHaveCSS('box-shadow', 'none');
        if (width < 1024) {
          const container = (await page.locator('.estimate-section-inner').boundingBox())!;
          expect((await panel.boundingBox())!.width).toBeCloseTo(container.width, 1);
        } else {
          expect((await panel.boundingBox())!.width).toBeCloseTo(formWidth, 0);
        }
        const hero = page.locator('.hero-estimate');
        const cards = width < 1100 ? [panel] : [hero, panel];
        for (const card of cards) {
          await expect(card.locator('.dialog-fields')).toHaveCSS('row-gap', '10px');
          await expect(card.locator('button[type=submit]')).toHaveCSS('margin-top', '24px');
        }
        await expect(page.locator('.estimate-section-copy #estimate-section-title')).toHaveCount(0);
        if (width < 1100) {
          await expect(hero).toBeHidden();
          await hero.getByLabel('Full Name').evaluate(input => (input as HTMLInputElement).focus());
          await expect(hero.getByLabel('Full Name')).not.toBeFocused();
          if (width <= 700) await expect(page.locator('.quote-form-hero')).toHaveCSS('min-height', '0px');
          await expect.poll(() => page.locator('.quote-form-hero').evaluate((section, home) => {
            const copy = section.querySelector('.hero-copy')!.getBoundingClientRect();
            const style = getComputedStyle(section);
            const available = section.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            const gutter = parseFloat(style.paddingRight);
            const expected = !home && innerWidth > 700 ? (innerWidth - 2 * gutter) * 2 / 3 + gutter : available;
            return Math.abs(copy.width - expected) < 1;
          }, path === '/')).toBe(true);
        } else {
          await expect(hero).toBeVisible();
          const heroWidth = (await hero.boundingBox())!.width;
          expect(heroWidth).toBeCloseTo(formWidth, 0);
          expect(heroWidth, 'hero and bottom forms match').toBeCloseTo((await panel.boundingBox())!.width, 1);
          await expect.poll(() => page.locator('.quote-form-hero').evaluate(section =>
            section.querySelector('.hero-copy')!.getBoundingClientRect().right <= section.querySelector('.hero-estimate')!.getBoundingClientRect().left
          )).toBe(true);
        }
        if (path === '/') await expect.poll(() => page.locator('.service-grid').evaluate((grid, stacked) => {
          const cards = Array.from(grid.children, card => card.getBoundingClientRect());
          return stacked ? cards.every((card, index) => Math.abs(card.width - grid.clientWidth) < 1 && (!index || card.top >= cards[index - 1].bottom)) : cards.every(card => card.top === cards[0].top);
        }, width <= 800)).toBe(true);
        await expect.poll(() => page.locator('.estimate-section-inner').evaluate((section, stacked) => {
          const gallery = section.querySelector('.estimate-section-copy')!.getBoundingClientRect();
          const form = section.querySelector('.estimate-form-panel')!.getBoundingClientRect();
          const bounds = section.getBoundingClientRect();
          return stacked ? Math.abs(gallery.width - bounds.width) < 1 && gallery.bottom <= form.top : gallery.right <= form.left;
        }, width < 1024)).toBe(true);
      }
      await expectNoPageOverflow(page);
      if (path !== '/contact' && width === 1099) {
        const trigger = page.locator('.hero-cta-buttons').getByRole('link', { name: quoteButton });
        await trigger.click();
        await expect(dialog(page)).toBeVisible();
        await dialog(page).getByRole('button', { name: 'Close quote request' }).click();
        await expect(trigger).toBeFocused();
      }
      if (path === '/' && width >= 1100) {
        await page.locator('#process').scrollIntoViewIfNeeded();
        await expect.poll(() => page.locator('#sticky-estimate-form .dialog-field').evaluateAll(fields => {
          const boxes = fields.map(field => field.getBoundingClientRect());
          return boxes.length === 5 && boxes.every(box => box.top === boxes[0].top && box.width > 0);
        })).toBe(true);
        await expect(page.locator('#sticky-estimate-form .dialog-fields')).toHaveCSS('gap', '16px');
        await expect(page.locator('#sticky-estimate-form .estimate-form-fields')).toHaveCSS('gap', '16px');
        const fields = (await page.locator('#sticky-estimate-form .dialog-fields').boundingBox())!;
        const action = (await submitQuote(page.locator('#sticky-estimate-form')).boundingBox())!;
        expect(action.x - fields.x - fields.width).toBeCloseTo(16);
        await expect(submitQuote(page.locator('#sticky-estimate-form'))).toHaveCSS('width', '220px');
        await expect(submitQuote(page.locator('#sticky-estimate-form'))).toHaveCSS('height', '44px');
        await expect(page.locator('#sticky-name')).toHaveCSS('height', '44px');
        await expect(submitQuote(page.locator('#hero-estimate-form'))).toHaveCSS('height', '48px');
        await expect.poll(() => page.locator('.sticky-estimate').evaluate(bar =>
          Math.abs(bar.getBoundingClientRect().height - parseFloat(getComputedStyle(document.querySelector('#process')!).scrollMarginTop)))).toBeLessThan(1);
      }
    }
  }
});


test('underlines black FREE in quote headings and keeps popup buttons full width', async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.locator('.hero-cta-buttons').getByRole('link', { name: quoteButton }).click();
    const quote = dialog(page);
    await expect(quote).toBeVisible();
    await expect(quote.locator('.form-contact-notice')).toHaveText('We’ll use the information you provide to contact you by phone or email about your inquiry.');
    const dallasMask = await page.locator('.hero-city').evaluate(element => getComputedStyle(element, '::after').maskImage);
    const marks = page.locator('.estimate-free-mark');
    await expect(marks).toHaveCount(3);
    for (const mark of await marks.all()) {
      await expect(mark).toHaveText('FREE');
      expect(await mark.evaluate(element => getComputedStyle(element, '::after').maskImage)).not.toBe(dallasMask);
      await expect(mark).toHaveCSS('color', 'rgb(23, 23, 23)');
      await expect.poll(() => mark.evaluate(element => {
        const underline = getComputedStyle(element, '::after');
        return underline.backgroundColor === 'rgb(251, 93, 50)' && underline.maskImage.includes('data:image/svg+xml');
      })).toBe(true);
    }
    await expect(submitQuote(quote)).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect.poll(() => quote.locator('form').evaluate(form => {
      const fields = form.querySelector('.dialog-fields')!.getBoundingClientRect();
      const button = form.querySelector('button[type=submit]')!.getBoundingClientRect();
      return Math.abs(fields.width - button.width) < 1 && Math.abs(fields.left - button.left) < 1;
    })).toBe(true);
    await expectNoPageOverflow(page);
  }
});

test('keeps service dropdowns usable and fully expanded on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1099, height: 520 });
  await page.goto('/');
  const header = page.getByRole('banner');
  await header.getByRole('button', { name: 'Open menu' }).click();
  const mobile = header.getByRole('navigation', { name: 'Mobile navigation' });
  const mobileToggle = mobile.getByRole('button', { name: 'Service Areas', exact: true });
  await mobileToggle.click();
  const mobileLinks = mobile.locator('#mobile-service-areas-menu a');
  await expect(mobileLinks).toHaveCount(21);
  expect(await mobileLinks.evaluateAll(links =>
    new Set(links.map(link => Math.round(link.getBoundingClientRect().x))).size
  )).toBe(2);
  await expect(mobile).toHaveCSS('overflow-y', 'auto');

  await page.setViewportSize({ width: 390, height: 520 });
  expect(await mobileLinks.evaluateAll(links =>
    new Set(links.map(link => Math.round(link.getBoundingClientRect().x))).size
  )).toBe(1);
  await expectNoPageOverflow(page);

  await page.setViewportSize({ width: 1100, height: 800 });
  const desktop = header.getByRole('navigation', { name: 'Main navigation' });
  const servicesToggle = desktop.getByRole('button', { name: 'Services', exact: true });
  const servicesLabel = servicesToggle.locator('.nav-dropdown-label');
  await expect.poll(() => servicesToggle.evaluate(toggle => {
    const label = toggle.querySelector('.nav-dropdown-label')!;
    const chevron = toggle.querySelector('.services-chevron')!;
    return getComputedStyle(label).color === getComputedStyle(chevron).color;
  })).toBe(true);
  await expect.poll(() => servicesLabel.evaluate(label => getComputedStyle(label, '::after').transform)).not.toBe('matrix(1, 0, 0, 1, 0, 0)');
  await servicesToggle.click();
  await expect.poll(() => servicesLabel.evaluate(label => getComputedStyle(label, '::after').transform)).toBe('matrix(1, 0, 0, 1, 0, 0)');
  const servicesPanel = desktop.locator('#desktop-services-menu');
  await expect(servicesPanel.getByRole('link')).toHaveText(['Kitchens', 'Bathrooms', 'Basements']);
  await expect(servicesPanel).toHaveCSS('overflow-y', 'visible');
  expect(await servicesPanel.evaluate(panel => panel.scrollHeight)).toBe(await servicesPanel.evaluate(panel => panel.clientHeight));
  const desktopToggle = desktop.getByRole('button', { name: 'Service Areas', exact: true });
  await expect.poll(() => desktopToggle.evaluate(toggle => {
    const label = toggle.querySelector('.nav-dropdown-label')!;
    const chevron = toggle.querySelector('.services-chevron')!;
    return getComputedStyle(label).color === getComputedStyle(chevron).color;
  })).toBe(true);
  await desktopToggle.click();
  await expect(servicesToggle).toHaveAttribute('aria-expanded', 'false');
  const desktopLinks = desktop.locator('#desktop-service-areas-menu a');
  await expect(desktopLinks).toHaveCount(21);
  expect(await desktopLinks.evaluateAll(links =>
    new Set(links.map(link => Math.round(link.getBoundingClientRect().x))).size
  )).toBe(3);
  const areasPanel = desktop.locator('#desktop-service-areas-menu');
  await expect(areasPanel).toHaveCSS('overflow-y', 'visible');
  expect(await areasPanel.evaluate(panel => panel.scrollHeight)).toBe(await areasPanel.evaluate(panel => panel.clientHeight));
  await page.locator('main').click({ position: { x: 5, y: 5 } });
  await expect(desktopToggle).toHaveAttribute('aria-expanded', 'false');
  await expectNoPageOverflow(page);
});


test('keeps customer phone fields required alongside public calling links', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator(`a[href="${businessPhoneHref}"]`)).toHaveCount(3);
  const fields = page.getByLabel('Phone Number', { exact: true });
  await expect(fields).toHaveCount(4);
  for (const field of await fields.all()) {
    await expect(field).toHaveAttribute('required', '');
    await expect(field).toHaveAttribute('placeholder', '(405) 555-0142');
  }
});


test('fits the About image and story in columns or a stacked phone layout', async ({ page }) => {
  for (const width of [320, 390, 780, 781, 861, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/about');
    await expectNoPageOverflow(page);
    await expect(page.locator('.about-photo')).toBeVisible();
    await expect.poll(() => page.locator('.about-layout').evaluate((layout, stacked) => {
      const image = layout.querySelector('img')!.getBoundingClientRect();
      const copy = layout.querySelector('.about-copy')!.getBoundingClientRect();
      const button = layout.querySelector('.about-copy > .button')!.getBoundingClientRect();
      const aligned = Math.abs(button.right - copy.right) < 1;
      return aligned && (stacked ? image.bottom <= copy.top : image.right <= copy.left && Math.abs(image.height - copy.height) < 1 && Math.abs(image.top - copy.top) < 1);
    }, width <= 780)).toBe(true);
  }
});


test('animates About service-link underlines for hover, keyboard focus, and wrapped text', async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/about');
    const links = page.locator('.about-copy a:not(.button)');
    await expect(links).toHaveCount(3);
    for (const link of await links.all()) {
      await expect(link).toHaveCSS('text-decoration-line', 'none');
      await expect(link).toHaveCSS('background-size', '0% 2px');
      await expect(link).toHaveCSS('background-image', 'linear-gradient(rgb(251, 93, 50), rgb(251, 93, 50))');
      await link.hover();
      await expect(link).toHaveCSS('background-size', '100% 2px');
      await page.mouse.move(0, 0);
      await expect(link).toHaveCSS('background-size', '0% 2px');
      await page.keyboard.press('Tab');
      await link.focus();
      await expect(link).toHaveCSS('background-size', '100% 2px');
      await link.evaluate(element => (element as HTMLElement).blur());
    }
    const kitchen = links.first();
    await kitchen.evaluate(element => { element.parentElement!.style.width = '100px'; });
    expect(await kitchen.evaluate(element => element.getClientRects().length)).toBeGreaterThan(1);
    await expect(kitchen).toHaveCSS('box-decoration-break', 'clone');
    await kitchen.hover();
    await expect(kitchen).toHaveCSS('background-size', '100% 2px');
  }
});


test('keeps footer email on one line and preserves sticky form padding', async ({ page }) => {
  for (const width of [320, 950, 1024, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/services/kitchen');
    const email = page.getByRole('contentinfo').locator('a[href^="mailto:"]');
    await expect(email).toHaveCSS('white-space', 'nowrap');
    expect(await email.locator('span').evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getClientRects().length;
    })).toBe(1);
    await expectNoPageOverflow(page);
    if (width >= 1100) {
      await page.locator('#featured-work').scrollIntoViewIfNeeded();
      const form = page.locator('#sticky-estimate-form');
      await expect(form).toBeVisible();
      await expect(form).toHaveCSS('padding-top', '12px');
      await expect(form).toHaveCSS('padding-bottom', '16px');
      await expect.poll(() => form.evaluate(form => {
        const bounds = form.getBoundingClientRect();
        const fields = form.querySelector('fieldset')!.getBoundingClientRect();
        return Math.abs(fields.top - bounds.top - 12) + Math.abs(bounds.bottom - fields.bottom - 16);
      })).toBeLessThan(1);
    }
  }
});


test('moves focus out of the sticky banner when resizing below 1100px', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/');
  await page.locator('#process').scrollIntoViewIfNeeded();
  const sticky = page.locator('.sticky-estimate');
  await sticky.getByLabel('Full Name').focus();
  await page.setViewportSize({ width: 1099, height: 900 });
  await expect(sticky).toBeHidden();
  await expect.poll(() => page.evaluate(() => {
    const active = document.activeElement;
    return active instanceof HTMLElement && !active.closest('.sticky-estimate') && active.getClientRects().length > 0;
  })).toBe(true);
  await page.setViewportSize({ width: 1100, height: 900 });
  await expect(sticky).toBeVisible();
  await sticky.getByLabel('Full Name').focus();
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(sticky).toBeHidden();
  await expect(page.locator('.site-header .wordmark')).toBeFocused();
});

test('aligns footer groups and keeps its bottom strip together on tablets', async ({ page }) => {
  await page.goto('/');
  const widths = [320, 390, 540, 541, 620, 625, 699, 700, 701, 740, 759, 760, 800, 825, 830, 850, 950, 1000, 1099, 1100, 1440];
  for (const width of [...widths, ...[...widths].reverse()]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator('.footer-main > div > h2')).toHaveText(['Get in Touch', 'Explore', 'Remodeling']);
    await expect(page.locator('.footer-service-areas')).toHaveCount(0);
    await expect.poll(() => page.locator('.footer-main').evaluate(footer => {
      const bounds = footer.getBoundingClientRect();
      const [brand, contact, explore, remodeling, offers] = Array.from(footer.children, child => child.getBoundingClientRect());
      const boxes = [brand, contact, explore, remodeling, offers];
      const inside = boxes.every(box => box.left >= bounds.left - 1 && box.right <= bounds.right + 1);
      const separate = boxes.every((box, index) => boxes.slice(index + 1).every(other =>
        box.right <= other.left || other.right <= box.left || box.bottom <= other.top || other.bottom <= box.top));
      if (!inside || !separate) return false;
      if (innerWidth >= 1100) return boxes.every(box => box.top === brand.top) &&
        brand.right <= explore.left && explore.right <= remodeling.left && remodeling.right <= contact.left && contact.right <= offers.left;
      if (innerWidth > 700 && bounds.width >= 760) return brand.top === offers.top && brand.right <= offers.left &&
        explore.top === remodeling.top && explore.top === contact.top && remodeling.right <= contact.left && offers.bottom <= contact.top;
      if (innerWidth > 700) return explore.top === remodeling.top && explore.right <= remodeling.left &&
        contact.top === offers.top && contact.right <= offers.left && brand.bottom <= explore.top && remodeling.bottom <= offers.top;
      return brand.bottom <= contact.top && contact.bottom <= explore.top && explore.bottom <= remodeling.top && remodeling.bottom <= offers.top &&
        boxes.every(box => Math.abs(box.width - bounds.width) < 1);
    })).toBe(true);
    await expect(page.locator('.footer-bottom')).toHaveCSS('gap', '16px');
    await expect(page.locator('.footer-bottom > div:not(.footer-social)')).toHaveCSS('gap', '16px');
    if (width > 700) await expect.poll(() => page.locator('.footer-bottom').evaluate(strip => {
      const boxes = Array.from(strip.children, child => child.getBoundingClientRect());
      const bounds = strip.getBoundingClientRect();
      return Math.abs(boxes[0].left - bounds.left) < 1 && Math.abs(boxes[2].right - bounds.right) < 1 &&
        strip.children[1].matches('.footer-social') && Math.abs((boxes[1].left + boxes[1].right) / 2 - (bounds.left + bounds.right) / 2) < 1 &&
        boxes.every((box, index) => Math.abs(box.top + box.height / 2 - boxes[0].top - boxes[0].height / 2) < 1 &&
          (!index || box.left - boxes[index - 1].right >= 15.5));
    })).toBe(true);
    else await expect.poll(() => page.locator('.footer-bottom').evaluate(strip => {
      const rows = new Map<number, DOMRect[]>();
      for (const child of strip.children) {
        const box = child.getBoundingClientRect();
        const center = Math.round(box.top + box.height / 2);
        rows.set(center, [...(rows.get(center) ?? []), box]);
      }
      const bounds = strip.getBoundingClientRect();
      if (innerWidth <= 700 && rows.size !== 3) return false;
      const lines = Array.from(rows.values());
      return lines.every((row, index) => {
        if (index && Math.min(...row.map(box => box.top)) - Math.max(...lines[index - 1].map(box => box.bottom)) < 15.5) return false;
        if (row.some((box, index) => index && box.left - row[index - 1].right < 15.5)) return false;
        if (row.length === 1) return Math.abs((row[0].left + row[0].right) / 2 - (bounds.left + bounds.right) / 2) < 1;
        return Math.abs(Math.min(...row.map(box => box.left)) - bounds.left) < 1 &&
          Math.abs(Math.max(...row.map(box => box.right)) - bounds.right) < 1;
      });
    })).toBe(true);
    await expectNoPageOverflow(page);
  }
});

test('keeps both hero actions on one row around the 700px breakpoint', async ({ page }) => {
  for (const path of ['/', '/services/kitchen', '/services/bathroom', '/services/basement-remodeling', '/service-areas/norman']) {
    await page.goto(path);
    const actions = page.locator('.hero-cta-buttons');
    for (const width of [699, 700, 701, 710, 720, 730, 740, 741]) {
      await page.setViewportSize({ width, height: 900 });
      const sameRow = await actions.evaluate(group => {
        const bounds = group.getBoundingClientRect();
        const [first, second] = [...group.children].map(button => button.getBoundingClientRect());
        return Math.abs(first.top - second.top) < 1 && first.right <= second.left && second.right <= bounds.right + 1;
      });
      expect(sameRow, `${path} at ${width}px`).toBe(true);
    }
  }
});

test('uses the full homepage hero width and keeps service heroes at two-thirds on tablets', async ({ page }) => {
  for (const width of [701, 768, 800, 820, 900, 1000, 1099]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/services/kitchen', '/services/bathroom', '/services/basement-remodeling']) {
      await page.goto(path);
      await expect(page.locator('.hero-estimate')).toBeHidden();
      await expect.poll(() => page.locator('.quote-form-hero').evaluate(section => {
        const copy = section.querySelector('.hero-copy')!;
        const content = copy.getBoundingClientRect();
        const padding = parseFloat(getComputedStyle(copy).paddingLeft);
        const gutter = parseFloat(getComputedStyle(section).paddingRight);
        const home = section.id === 'home-hero';
        const expectedWidth = home ? innerWidth - 2 * gutter : (innerWidth - 2 * gutter) * 2 / 3;
        const reviewWidth = copy.querySelector('.hero-google-rating')!.getBoundingClientRect().width;
        const actionWidth = copy.querySelector('.hero-cta-buttons')!.getBoundingClientRect().width;
        const trustWidth = copy.querySelector('.hero-trust-points')!.getBoundingClientRect().width;
        return section.getBoundingClientRect().height >= content.height && Math.abs(content.width - padding - expectedWidth) < 1 &&
          (home ? reviewWidth < expectedWidth && actionWidth < expectedWidth && Math.abs(trustWidth - expectedWidth) < 1 :
            [reviewWidth, actionWidth, trustWidth].every(width => Math.abs(width - expectedWidth) < 1));
      })).toBe(true);
      const hero = page.locator('.quote-form-hero');
      const height = (await hero.boundingBox())!.height;
      await page.setViewportSize({ width, height: 1180 });
      await expect.poll(async () => (await hero.boundingBox())!.height).toBeCloseTo(height, 1);
      await expect.poll(() => hero.locator('.hero-photo').evaluate(image =>
        Math.abs(image.getBoundingClientRect().height - image.closest('.hero')!.getBoundingClientRect().height)
      )).toBeLessThan(1);
      await page.setViewportSize({ width, height: 900 });
      await expectNoPageOverflow(page);
    }
  }
});

test('caps homepage and community heroes on tall desktop viewports', async ({ page }) => {
  for (const path of ['/', '/service-areas/norman']) {
    for (const height of [900, 964, 1100, 1400]) {
      await page.setViewportSize({ width: 1440, height });
      await page.goto(path);
      const hero = page.locator('#home-hero');
      const heroBox = (await hero.boundingBox())!;
      const formBox = (await hero.locator('.hero-estimate').boundingBox())!;
      const expectedHeight = Math.min(height - 116, 860);
      expect(heroBox.height, `${path} at ${height}px viewport height`).toBeCloseTo(expectedHeight, 1);
      expect(formBox.y, `${path} form top at ${height}px`).toBeGreaterThanOrEqual(heroBox.y);
      expect(formBox.y + formBox.height, `${path} form bottom at ${height}px`)
        .toBeLessThanOrEqual(heroBox.y + heroBox.height + 1);
      await expect.poll(() => hero.locator('.hero-photo').evaluate(image =>
        Math.abs(image.getBoundingClientRect().height - image.closest('.hero')!.getBoundingClientRect().height)
      )).toBeLessThan(1);
    }
  }
});

test('underlines the key phrase of every section heading on one line', async ({ page }) => {
  test.slow(); // Loads many pages at several widths.
  // Brackets mark the underlined words.
  const shared = { 'google-reviews-title': 'Remodeling Reviews from [Homeowners Like You]' };
  const home = (place: string) => ({
    ...shared,
    'services-title': 'Kitchens, Bathrooms, and Basements [Done Right]',
    'why-title': `Why ${place} Homeowners [Choose Us]`,
    'process-title': 'Our Home [Remodeling Process]',
    'featured-gallery-title': 'Real Homes, [Real Remodeling Results]',
    'estimate-section-title': 'Get a [FREE] Remodeling Quote',
  });
  const service = (name: string) => ({
    ...shared,
    'service-project-title': `What’s Included in [Your ${name} Remodel]`,
    'featured-work-title': `${name} Remodeling [Project Ideas for You]`,
    'service-faq-title': `Planning Your ${name} Remodel? [Start Here]`,
    'featured-gallery-title': `Real ${name}s, [Real Remodeling Results]`,
    'estimate-section-title': `Get a [FREE] ${name} Remodeling Quote`,
  });
  for (const width of [320, 360, 375, 390, 768, 901, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, expected] of [
      ['/', home('Oklahoma County')], ['/service-areas/norman', home('Norman')], ['/service-areas/midwest-city', home('Midwest City')],
      ['/services/kitchen', service('Kitchen')], ['/services/bathroom', service('Bathroom')], ['/services/basement-remodeling', service('Basement')],
    ] as const) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const headings = await page.locator('.section-head h2').evaluateAll(elements => elements.map(heading => {
        const mark = heading.querySelector<HTMLElement>('.pencil-underline, .estimate-free-mark');
        const lineHeight = parseFloat(getComputedStyle(heading).lineHeight);
        return {
          id: heading.id, text: heading.textContent!, mark: mark?.textContent ?? '',
          singleLine: !!mark && mark.getBoundingClientRect().height < lineHeight * 1.5,
          fits: !!mark && mark.getBoundingClientRect().right <= heading.parentElement!.getBoundingClientRect().right + 1,
        };
      }));
      for (const heading of headings) {
        const label = `${path} #${heading.id} at ${width}px`;
        expect(heading.singleLine, `${label} stays on one line`).toBe(true);
        expect(heading.fits, `${label} fits`).toBe(true);
      }
      expect(Object.fromEntries(headings.map(heading => [heading.id, heading.text.replace(heading.mark, `[${heading.mark}]`)]))).toEqual(expected);
      expect(await page.locator('#google-reviews-title').evaluate(heading =>
        Math.round(heading.getBoundingClientRect().height / parseFloat(getComputedStyle(heading).lineHeight))),
      `${path} reviews heading lines at ${width}px`).toBeLessThanOrEqual(2);
      await expectNoPageOverflow(page);
    }
  }
});

test('paints every underline style behind its letters', async ({ page }) => {
  await page.goto('/');
  for (const selector of ['.hero-city', '.section-head .pencil-underline', '.process .estimate-free-mark']) {
    const mark = page.locator(selector).first();
    await expect(mark).toHaveCSS('isolation', 'isolate');
    expect(await mark.evaluate(element => getComputedStyle(element, '::after').zIndex), selector).toBe('-1');
  }
});

test('draws section heading underlines on first reveal and honors reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const heading = page.locator('#process-title');
  const underline = heading.locator('.pencil-underline');
  const scale = () => underline.evaluate(node => new DOMMatrix(getComputedStyle(node, '::after').transform).a);
  await expect(heading.locator('..')).toHaveAttribute('data-reveal', 'ready');
  expect(await scale()).toBe(0);
  const drewFromLeft = await underline.evaluate(node => new Promise<boolean>(resolve => {
    const timer = window.setTimeout(() => resolve(false), 2000);
    node.addEventListener('transitionrun', event => {
      if (!(event instanceof TransitionEvent)) return;
      clearTimeout(timer);
      const style = getComputedStyle(node, '::after');
      resolve(event.pseudoElement === '::after' && event.propertyName === 'transform'
        && style.transformOrigin.startsWith('0px') && new DOMMatrix(style.transform).a === 0);
    }, { once: true });
    node.scrollIntoView({ block: 'center' });
  }));
  expect(drewFromLeft).toBe(true);
  await expect.poll(scale).toBe(1);
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await scale()).toBe(1);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(heading.locator('..')).not.toHaveAttribute('data-reveal', /.+/);
  expect(await scale()).toBe(1);
});
