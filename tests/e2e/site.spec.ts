import { expect } from '@playwright/test';
import { businessAddress, businessAddressShort, businessPhone, businessPhoneHref, description, dialog, fillRequest, project, quoteButton, submitQuote, submitToPreview, test } from './fixtures';

test('shows matching business hours and accessible footer social links', async ({ page, browserName, isMobile }) => {
  const hours = page.getByRole('banner').locator('.header-hours');
  const contactHours = page.getByRole('region', { name: 'Business Hours' });
  await page.clock.setFixedTime(new Date('2026-07-15T16:00:00Z'));
  await page.goto('/contact');
  await expect(hours).toHaveText('Mon-Sat 9 AM-6 PM CST');
  await expect(contactHours.getByText('Central Standard Time', { exact: true })).toBeVisible();

  await page.clock.setFixedTime(new Date('2026-01-15T16:00:00Z'));
  await page.goto('/contact');
  const header = page.getByRole('banner');
  const location = header.locator('.header-location');
  const phone = header.locator('.header-phone');
  const mobileCall = header.locator('.mobile-call-action');
  await expect(phone).toHaveText(businessPhone);
  await expect(phone).toHaveAttribute('href', businessPhoneHref);
  await expect(mobileCall).toHaveText('Call Now');
  await expect(mobileCall).toHaveAttribute('href', businessPhoneHref);
  if (isMobile) {
    await expect(location).toBeHidden();
    await expect(phone).toBeHidden();
    await expect(mobileCall).toBeVisible();
  } else {
    await expect(location).toBeVisible();
    await expect(location).toHaveText(businessAddressShort);
    await expect(phone).toBeVisible();
    await expect(mobileCall).toBeHidden();
  }
  await expect(hours).toHaveText('Mon-Sat 9 AM-6 PM CST');
  await expect(contactHours.getByRole('term')).toHaveText(['Monday-Saturday']);
  await expect(contactHours.getByRole('definition')).toHaveText(['9 AM-6 PM']);
  await expect(contactHours.getByText('Central Standard Time', { exact: true })).toBeVisible();

  const footer = page.getByRole('contentinfo');
  await expect(footer.locator('.footer-social')).toHaveCSS('column-gap', '2px');
  for (const icon of await footer.locator('svg').all()) {
    await expect(icon).toHaveCSS('width', '16px');
    await expect(icon).toHaveCSS('height', '16px');
  }
  const contact = page.getByRole('region', { name: 'Contact Information' });
  await expect(contact.locator('.contact-links > :is(a, span)')).toHaveText([
    businessPhone, 'hello@framefinishremodeling.com', businessAddress,
  ]);
  for (const [name, href] of [
    [businessPhone, businessPhoneHref],
    ['hello@framefinishremodeling.com', 'mailto:hello@framefinishremodeling.com'],
  ]) {
    const link = contact.getByRole('link', { name, exact: true });
    const text = link.locator('span');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', href);
    await expect(link).toHaveCSS('text-decoration-line', 'none');
    await expect(text).toHaveCSS('transition-property', 'background-size');
    await expect(text).toHaveCSS('background-size', '0% 2px');
    if (!isMobile) {
      await link.hover();
      await expect(text).toHaveCSS('background-size', '100% 2px');
    }
  }
  const footerPhone = footer.getByRole('link', { name: businessPhone, exact: true });
  await expect(footerPhone).toBeVisible();
  await expect(footerPhone).toHaveAttribute('href', businessPhoneHref);
  for (const section of [contact, footer]) {
    const address = section.locator('.contact-links > span').filter({ hasText: businessAddress });
    await expect(address).toHaveText(businessAddress);
    await expect(address.locator('svg[data-icon="location-dot"]')).toBeVisible();
  }
  const terms = footer.getByRole('link', { name: 'Terms and Conditions' });
  const footerColor = await terms.evaluate(link => getComputedStyle(link).color);
  const orange = await hours.locator('svg').evaluate(icon => getComputedStyle(icon).color);
  const profiles = [
    ['Facebook', 'https://www.facebook.com/people/Frame-Finish-Home-Remodeling/61596722698211/'],
    ['LinkedIn', 'https://www.linkedin.com/company/frame-finish-home-remodeling'],
  ];
  await expect(footer.getByRole('link', { name: 'Instagram' })).toHaveCount(0);
  for (const [name, href] of profiles) {
    const link = footer.getByRole('link', { name });
    await expect(link).toHaveAttribute('href', href);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener');
    await expect(link).toHaveCSS('width', '32px');
    await expect(link).toHaveCSS('height', '44px');
    await expect(link).toHaveCSS('color', footerColor);
    if (!isMobile) {
      await link.hover();
      await expect(link).toHaveCSS('color', orange);
    }
  }
  await footer.getByRole('link', { name: 'Privacy Policy' }).focus();
  // WebKit's default keyboard navigation uses Option+Tab to reach links.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
  const linkedIn = footer.getByRole('link', { name: 'LinkedIn' });
  await expect(linkedIn).toBeFocused();
  await expect(linkedIn).toHaveCSS('color', orange);
  if (!isMobile) {
    for (const [name, href] of profiles) {
      await page.context().route(href, route => route.fulfill({ body: name, contentType: 'text/plain' }));
      const [tab] = await Promise.all([page.waitForEvent('popup'), footer.getByRole('link', { name }).click()]);
      await expect(tab).toHaveURL(href);
      await tab.close();
    }
  }
});

test('matches navbar underline spacing to the footer', async ({ page, isMobile }) => {
  await page.goto('/');
  const header = page.getByRole('banner');
  if (isMobile) await header.getByRole('button', { name: 'Open menu' }).click();
  const navigation = header.getByRole('navigation', { name: isMobile ? 'Mobile navigation' : 'Main navigation' });
  expect(await navigation.locator('.navigation-link > span:first-child').evaluateAll(labels => {
    const footerLink = document.querySelector<HTMLElement>('.footer-main li a')!;
    const footerThickness = parseFloat(getComputedStyle(footerLink).backgroundSize.split(' ')[1]);
    return labels.every(label => {
      const underline = getComputedStyle(label, '::after');
      return Math.abs(-parseFloat(underline.bottom) - parseFloat(underline.height) + footerThickness) < .01;
    });
  })).toBe(true);
});

test('navigates between services, contact, legal pages, and the not-found recovery link', async ({ page, isMobile }) => {
  await page.goto('/');
  const header = page.getByRole('banner');
  if (isMobile) await header.getByRole('button', { name: 'Open menu' }).click();
  const nav = header.getByRole('navigation', { name: isMobile ? 'Mobile navigation' : 'Main navigation' });
  await expect(nav.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('button', { name: 'Services', exact: true }).click();
  await nav.getByRole('link', { name: 'Kitchens', exact: true }).click();
  // Prerendered content shows before the menu is interactive, so wait for the page to load.
  await page.waitForURL(/\/services\/kitchen$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Kitchen Remodeling/);
  if (isMobile) {
    await expect(nav).toBeHidden();
    await header.getByRole('button', { name: 'Open menu' }).click();
  }
  await nav.getByRole('button', { name: 'Services', exact: true }).click();
  await expect(nav.getByRole('link', { name: 'Kitchens', exact: true })).toHaveAttribute('aria-current', 'page');
  await nav.getByRole('link', { name: 'Contact Us' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contact Us');

  const footer = page.getByRole('contentinfo');
  await footer.getByRole('link', { name: 'Privacy Policy' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy Policy');
  await footer.getByRole('link', { name: 'Terms and Conditions' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms and Conditions');
  const missing = await page.goto('/services/unknown');
  expect(missing?.status()).toBe(404);
  await page.getByRole('link', { name: 'Back to homepage' }).click();
  await expect(page).toHaveURL(new URL('/', missing!.url()).href);
  await footer.getByRole('link', { name: 'Our services' }).click();
  await expect(page).toHaveURL(/#services$/);
  await page.getByRole('link', { name: /Learn More about bathroom remodeling/i }).click();
  await expect(page).toHaveURL(/\/services\/bathroom$/);
});

test('opens every service area from its own page and serves a localized homepage', async ({ page, isMobile, request }) => {
  const places = ['Oklahoma City, OK', 'Bethany, OK', 'Blanchard, OK', 'Choctaw, OK', 'Del City, OK', 'Edmond, OK', 'El Reno, OK', 'Forest Park, OK', 'Goldsby, OK', 'Harrah, OK', 'Midwest City, OK', 'Moore, OK', 'Mustang, OK', 'Newcastle, OK', 'Nichols Hills, OK', 'Norman, OK', 'Piedmont, OK', 'The Village, OK', 'Tuttle, OK', 'Warr Acres, OK', 'Yukon, OK'];
  await page.goto('/');
  const header = page.getByRole('banner');
  if (isMobile) await header.getByRole('button', { name: 'Open menu' }).click();
  const nav = header.getByRole('navigation', { name: isMobile ? 'Mobile navigation' : 'Main navigation' });
  await expect(nav.locator(':scope > a, :scope > [data-dropdown] > button')).toHaveText([
    'Home', 'Services', 'Service Areas', 'About Us', 'Contact Us',
  ]);
  const servicesToggle = nav.getByRole('button', { name: 'Services', exact: true });
  await servicesToggle.click();
  await expect(nav.locator('[data-dropdown="services"]').getByRole('link')).toHaveText(['Kitchens', 'Bathrooms', 'Basements']);
  await expect(nav.getByRole('button', { name: 'Service Areas' })).toHaveCount(0);
  await nav.getByRole('link', { name: 'Service Areas', exact: true }).click();
  await expect(page).toHaveURL(/\/service-areas$/);
  await expect(page).toHaveTitle('Service Areas | Frame & Finish Home Remodeling');
  const areasLink = page.locator(`${isMobile ? '.mobile-nav' : '.desktop-nav'} a[href="/service-areas"]`);
  await expect(areasLink).toHaveAttribute('aria-current', 'page');
  const list = page.getByRole('main').getByRole('navigation', { name: 'Service areas' });
  const links = list.getByRole('link');
  await expect(links).toHaveText(places);

  const entries = await links.evaluateAll(items => items.map(link => ({ href: link.getAttribute('href')!, label: link.textContent!.trim() })));
  await Promise.all(entries.map(async ({ href, label }) => {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
    const html = await response.text();
    expect(html).toContain(`Home Remodeling in ${label} | Frame &amp; Finish Home Remodeling`);
  }));

  await list.getByRole('link', { name: 'Norman, OK', exact: true }).click();
  await expect(page).toHaveURL(/\/service-areas\/norman$/);
  await expect(page).toHaveTitle('Home Remodeling in Norman, OK | Frame & Finish Home Remodeling');
  await expect(areasLink).toHaveAttribute('data-current', '');
  const main = page.getByRole('main');
  await expect(main.locator('.hero-eyebrow')).toHaveText('Home remodeling in Norman, OK');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Home Remodeling Experts in Norman, OK');
  for (const id of ['services', 'why-choose-us', 'process', 'estimate-section']) {
    await expect(main.locator(`#${id}`)).toBeVisible();
  }
});

test('shows the service area map and checks ZIP codes, cities, and addresses', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto('/service-areas');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Our Service Areas');
  const map = main.getByRole('region', { name: 'Map of our Oklahoma County service area' });
  await map.scrollIntoViewIfNeeded();
  await expect(map).toHaveAttribute('data-ready', '');
  await expect(map.locator('canvas')).toBeVisible();

  const field = main.getByLabel('Not sure if you’re covered?');
  const result = main.getByRole('status');
  await expect(field).not.toBeFocused();
  const pin = map.locator('.service-area-pin');
  for (const [entry, message, pinned] of [
    ['73072', 'Yes, we serve 73072.', 'ZIP code 73072: In our service area'],
    ['norman', 'Yes, we serve Norman. View Norman', 'Norman, OK: In our service area'],
    ['201 W Gray St, Norman, OK', 'Yes, we serve Norman. View Norman', 'Norman, OK: In our service area'],
    ['73068', 'We serve part of 73068. Contact us to confirm your address.', 'ZIP code 73068: Partly in our service area'],
    ['Luther', 'Yes, we serve Luther.', 'Luther, OK: In our service area'],
    ['Noble, OK', 'Noble, OK isn’t in our service area. If you’re close by, contact us to ask.', 'Noble, OK: Outside our service area'],
    ['Cleveland County', 'We serve part of Cleveland County. Contact us to confirm your address.', 'Cleveland County, OK: Partly in our service area'],
    ['74801', '74801 isn’t in our service area. If you’re close by, contact us to ask.', 'ZIP code 74801: Outside our service area'],
    ['74103', '74103 isn’t in our service area. If you’re close by, contact us to ask.', ''],
    ['11621 N Santa Fe Ave', 'Add a city or ZIP code so we can check.', ''],
  ]) {
    await field.fill(entry);
    await expect(result).toBeEmpty();
    await field.press('Enter');
    await expect(result).toHaveText(message);
    if (pinned) await expect(pin).toHaveAttribute('aria-label', pinned);
    else await expect(pin).toHaveCount(0);
  }
  // What a visitor types stays in the browser.
  expect(requests.filter(url => /74103|73072|Gray/i.test(url))).toEqual([]);
  await expect(page).toHaveURL(/\/service-areas$/);

  await field.fill('Norman');
  await main.getByRole('button', { name: 'Check', exact: true }).click();
  await result.getByRole('link', { name: 'View Norman' }).click();
  await expect(page).toHaveURL(/\/service-areas\/norman$/);
});

test('names the county when the map is clicked', async ({ page }) => {
  await page.goto('/service-areas');
  const map = page.getByRole('region', { name: 'Map of our Oklahoma County service area' });
  await map.scrollIntoViewIfNeeded();
  await expect(map).toHaveAttribute('data-ready', '');
  const card = map.locator('.service-area-card');
  // Each spot is a share of the map's width and height. The second click replaces the first label.
  for (const [x, y, text] of [[.2, .8, 'Grady CountyWe serve Blanchard and Tuttle here'], [.06, .2, 'Canadian CountyWe serve El Reno, Mustang, Oklahoma City, Piedmont, and Yukon here']] as const) {
    const box = (await map.boundingBox())!;
    await expect(async () => {
      await map.locator('canvas').click({ position: { x: box.width * x, y: box.height * y } });
      await expect(card).toHaveText(text, { timeout: 1000 });
    }).toPass();
  }
});

test('keeps the service area list and map side by side, then stacked on tablets and phones', async ({ page }) => {
  for (const width of [320, 390, 820, 1099, 1100, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/service-areas');
    await expect.poll(() => page.locator('.service-areas-page').evaluate((main, stacked) => {
      const copy = main.querySelector('.service-areas-copy')!.getBoundingClientRect();
      const map = main.querySelector('.service-area-map')!.getBoundingClientRect();
      const links = [...main.querySelectorAll('.service-area-list a')].map(link => link.getBoundingClientRect());
      return links.length === 21 && links.every(link => link.height >= 44 && link.right <= copy.right + 1) &&
        map.height >= 240 &&
        // On desktop the towns sit in three tight columns.
        (innerWidth < 1440 || new Set(links.map(link => link.left)).size === 3 && links.every(link => link.height < 46)) &&
        // Beside the map, the search box fills its column and ends level with the map.
        (stacked || Math.abs(main.querySelector('.coverage-check')!.getBoundingClientRect().right - copy.right) <= 1 &&
          Math.abs(main.querySelector('.coverage-check')!.getBoundingClientRect().bottom - map.bottom) <= 1) && (stacked ? map.top >= copy.bottom : map.left >= copy.right && Math.abs(map.top - copy.top) < 1);
    }, width < 1100)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    const map = page.locator('.service-area-map');
    await map.scrollIntoViewIfNeeded();
    await expect(map).toHaveAttribute('data-ready', '');
  }
});

test('mobile menu stays in sync during rapid taps and after scrolling', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Uses the mobile touchscreen.');
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const header = page.getByRole('banner');
  const toggle = header.locator('.menu-toggle');
  const menu = header.locator('#mobile-navigation');
  const call = header.getByRole('link', { name: 'Call Now', exact: true });
  await expect(call).toBeInViewport();
  await expect(call).toHaveAttribute('href', businessPhoneHref);
  await expect(toggle).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(toggle).toHaveCSS('border-top-width', '0px');
  await expect(menu).toHaveCSS('transition-property', 'opacity, transform, visibility');
  const bounds = (await toggle.boundingBox())!;
  const tap = () => page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  const logo = (await header.locator('.wordmark').boundingBox())!;
  expect(logo.x + logo.width).toBeLessThan(bounds.x);

  await tap();
  await tap();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.clock.fastForward(300);
  await tap();
  await tap();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveAttribute('inert', '');
  await expect(menu).toBeHidden();
  await page.clock.fastForward(300);
  await tap();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toHaveCSS('opacity', '1');
  await expect(menu).not.toHaveAttribute('inert', '');
  const menuWidth = (await menu.boundingBox())!.width;
  for (const link of await menu.locator(':scope > a').all()) {
    expect((await link.boundingBox())!.width).toBeCloseTo(menuWidth);
  }
  const activeLabel = menu.locator('[aria-current="page"] > span');
  expect(await activeLabel.evaluate(label => {
    const underline = getComputedStyle(label, '::after');
    return underline.transform === 'matrix(1, 0, 0, 1, 0, 0)' &&
      Math.abs(parseFloat(underline.width) - label.getBoundingClientRect().width) < 1 &&
      label.getBoundingClientRect().width < label.parentElement!.getBoundingClientRect().width;
  })).toBe(true);
  await menu.getByRole('button', { name: 'Services', exact: true }).tap();
  const kitchen = (await menu.getByRole('link', { name: 'Kitchens' }).boundingBox())!;
  await page.touchscreen.tap(kitchen.x + kitchen.width - 8, kitchen.y + kitchen.height / 2);
  await expect(page).toHaveURL(/\/services\/kitchen$/);
  await expect(menu).toBeHidden();
  await page.getByRole('link', { name: 'See Our Work' }).tap();
  await expect(page).toHaveURL(/#featured-work$/);
  await expect(toggle).toBeInViewport();
  await expect(call).toBeInViewport();
  await expect(header.locator('.sticky-estimate')).toBeHidden();
  await expect.poll(() => page.locator('#featured-work').evaluate(section =>
    section.getBoundingClientRect().top >= document.querySelector('.site-header')!.getBoundingClientRect().bottom
  )).toBe(true);
  await page.clock.fastForward(300);
  await toggle.tap();
  await menu.getByRole('link', { name: 'Contact Us' }).tap();
  await expect(page).toHaveURL(/\/contact$/);
});

test('submits header, service, and footer quotes with their entry points', async ({ page, isMobile }) => {
  await page.goto('/services/kitchen');
  const quote = dialog(page);
  const submit = submitQuote(quote);
  const done = quote.getByRole('button', { name: 'Done' });
  const header = page.getByRole('banner').getByRole('link', { name: quoteButton });
  if (isMobile) {
    await expect(header).toHaveCount(0);
  } else {
    await header.click();
    await expect(project(quote)).toHaveValue('kitchen');
    await fillRequest(quote);
    expect(await submitToPreview(page, submit)).toMatchObject({ source: 'header', formId: 'estimate-modal-form', category: 'kitchen' });
    await done.click();
  }

  await page.goto('/');
  const service = page.getByRole('link', { name: /Get a FREE quote for bathroom remodeling/i });
  await service.click();
  await expect(project(quote)).toHaveValue('bathroom');
  await quote.getByRole('button', { name: 'Close quote request' }).click();
  await expect(service).toBeFocused();

  await page.goto('/services/bathroom');
  await page.getByRole('link', { name: /Get a FREE quote for Tub-to-Shower Conversion/i }).click();
  await expect(project(quote)).toHaveValue('bathroom');
  await expect(description(quote)).toHaveCount(0);
  if (isMobile) await fillRequest(quote, { category: 'bathroom' });
  expect(await submitToPreview(page, submit)).toMatchObject({
    source: 'services', formId: 'estimate-modal-form', category: 'bathroom', description: '',
  });
  await done.click();

  await page.goto('/services/basement-remodeling');
  const formId = isMobile ? 'bottom-estimate-form' : 'hero-estimate-form';
  const hero = page.locator('#' + formId);
  await expect(project(hero)).toHaveValue('basement');
  await hero.getByLabel('Full Name').focus();
  expect(await submitToPreview(page, submitQuote(hero))).toMatchObject({
    source: isMobile ? 'inline' : 'services', formId, category: 'basement', description: '',
  });

  const footer = page.getByRole('contentinfo').getByRole('link', { name: quoteButton });
  await footer.click();
  await fillRequest(quote, { category: 'basement' });
  expect(await submitToPreview(page, submit)).toMatchObject({ source: 'footer', formId: 'estimate-modal-form', category: 'basement' });
  await done.click();
  await expect(footer).toBeFocused();
});

test('opens service details, switches FAQ answers, and operates the completed-work gallery by keyboard', async ({ page }) => {
  await page.goto('/services/bathroom');
  await page.getByRole('link', { name: 'See Our Work' }).click();
  await expect(page).toHaveURL(/#featured-work$/);
  const gallery = page.getByRole('region', { name: 'Bathroom Remodeling Project Ideas for You' }).getByRole('group', { name: 'Bathroom remodeling projects' });
  await expect(gallery.locator('figcaption')).toHaveCount(0);
  const activePhoto = gallery.locator('button[tabindex="0"]');
  await expect(activePhoto).toHaveAccessibleName(/Completed bathroom/);
  await activePhoto.press('ArrowRight');
  await expect(activePhoto).toHaveAccessibleName(/Bathroom Remodeling.*Completed bathroom/);
  await expect(activePhoto).toBeFocused();
  await activePhoto.press('Enter');
  const image = gallery.getByRole('dialog', { name: 'Bathroom Remodeling' });
  await expect(image).toBeVisible();
  await expect(image.getByRole('img')).toHaveAccessibleName(/completed bathroom/i);
  await expect.poll(() => image.getByRole('img').evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => image.getByRole('img').evaluate((element: HTMLImageElement) =>
    element.getBoundingClientRect().width <= element.naturalWidth + 1)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(image).toBeHidden();
  await expect(activePhoto).toBeFocused();

  const faq = page.getByRole('region', { name: 'Planning Your Bathroom Remodel? Start Here' });
  const [first, second] = await faq.getByRole('button').all();
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await first.press('Enter');
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  const answer = page.locator('#' + await first.getAttribute('aria-controls'));
  await expect(answer).not.toHaveAttribute('inert');
  await second.click();
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await expect(answer).toHaveAttribute('inert');
  await second.click();
  await expect(second).toHaveAttribute('aria-expanded', 'false');
});

test('makes the process steps usable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'See Our Work' }).click();
  await expect(page).toHaveURL(/#why-choose-us$/);
  const inspiration = page.getByRole('group', { name: 'Remodeling inspiration' });
  // Playwright's Firefox crashes here if this polls the images with evaluateAll().
  await expect.poll(() => inspiration.evaluate(group =>
    new Set(Array.from(group.querySelectorAll('figure img'), image => image.getAttribute('src'))).size)).toBe(19);
  await expect(inspiration.locator('figcaption').first()).toHaveText('Kitchen Remodeling');
  await expect(inspiration.locator('figcaption').nth(1)).toHaveText('Bathroom Remodeling');
  await expect(inspiration.locator('figcaption').nth(2)).toHaveText('Basement Remodeling');
  const returning = page.getByRole('group', { name: 'Real Homes, Real Remodeling Results' })
    .getByRole('group', { name: 'Completed remodeling projects' });
  await expect.poll(() => returning.evaluate(group =>
    new Set(Array.from(group.querySelectorAll('figure img'), image => image.getAttribute('src'))).size)).toBe(19);
  await expect(returning).toHaveClass(/media-carousel--services/);
  const process = page.getByRole('region', { name: 'Our Home Remodeling Process' });
  const first = process.getByRole('button', { name: /Step 1/ });
  const third = process.getByRole('button', { name: /Step 3/ });
  await expect(first).toHaveAttribute('aria-current', 'step');
  await third.click();
  await expect(third).toHaveAttribute('aria-current', 'step');
  await expect(first).not.toHaveAttribute('aria-current', 'step');
});

// Reviews are commented out on the site until the review data is updated. Restore with them.
test.skip('makes production reviews usable', async ({ page }) => {
  await page.goto('/');
  const reviews = page.getByRole('region', { name: 'Remodeling Reviews from Homeowners Like You' });
  const items = reviews.getByRole('listitem');
  const more = reviews.getByRole('button', { name: 'Load More' });
  const batchSize = await page.evaluate(() => innerWidth <= 540 ? 3 : innerWidth <= 940 ? 6 : 8);
  await expect(items).toHaveCount(batchSize);
  for (const [platform, href] of [
    ['Google', 'https://www.google.com/'],
    ['Facebook', 'https://www.facebook.com/people/Frame-Finish-Home-Remodeling/61596722698211/'],
    ['Yelp', 'https://www.yelp.com/'],
  ]) {
    const action = reviews.getByRole('link', { name: `Review on ${platform}` });
    await expect(action).toHaveAttribute('href', href);
    await expect(action).toHaveAttribute('target', '_blank');
  }
  await more.click();
  await expect(items).toHaveCount(batchSize * 2);
  await expect(items.nth(batchSize)).toBeFocused();
});

// Reviews are commented out on the site until the review data is updated. Restore with them.
test.skip('links the animated hero review badge to the production reviews', async ({ page }) => {
  await page.goto('/');
  const badge = page.getByRole('link', { name: 'Read 46 customer reviews, rated 4.9 out of 5' });
  await expect(badge).toHaveCSS('transition-property', /background-color.*transform|transform.*background-color/);
  await badge.click();
  await expect(page).toHaveURL(/#customer-reviews$/);
  await expect(page.getByRole('region', { name: 'Remodeling Reviews from Homeowners Like You' })).toBeInViewport();
});

test.describe('with JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });

  test('uses the prerendered quote link and provides a contact email fallback', async ({ page, isMobile }) => {
    await page.goto('/');
    await expect.poll(() => page.locator('#home-hero').evaluate(hero => {
      const heading = hero.querySelector('h1')!;
      const subheader = hero.querySelector('.hero-subheader')!;
      const range = document.createRange();
      range.selectNodeContents(heading);
      const visibleRight = Math.max(...Array.from(range.getClientRects(), rect => rect.right));
      return subheader.getBoundingClientRect().right <= visibleRight + 1;
    })).toBe(true);
    const entryPoint = isMobile ? page.locator('.hero-cta-buttons') : page.getByRole('banner');
    await entryPoint.getByRole('link', { name: quoteButton }).click();
    await expect(page).toHaveURL(/\/contact#estimate-contact$/);
    await expect(page.getByText(/To send a message with JavaScript disabled, please email us/)).toBeVisible();
    await expect(page.getByRole('button', { name: quoteButton })).toBeDisabled();
    await expect(page.getByRole('contentinfo').locator('a[href^="mailto:"]')).toBeVisible();
  });
});


test('keeps policy authorization and shows informational notices outside the sticky form', async ({ page }) => {
  for (const path of ['/privacy', '/terms']) {
    await page.goto(path);
    await expect(page.getByRole('main')).toContainText('By submitting any form on this website, you authorize Frame & Finish Remodeling to contact you by email or phone about your inquiry.');
    await expect(page.getByRole('main').locator('a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:support@framefinishremodeling.com');
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Privacy Policy' })).toBeVisible();
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Terms and Conditions' })).toBeVisible();
  }
  await page.goto('/');
  await page.locator('.hero-cta-buttons').getByRole('link', { name: quoteButton }).click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.locator('form').filter({ hasText: 'By submitting this form' })).toHaveCount(0);
  await expect(page.locator('form a[href="/privacy"]')).toHaveCount(0);
  await expect(page.locator('#hero-estimate-form .form-contact-notice, #bottom-estimate-form .form-contact-notice, #estimate-modal-form .form-contact-notice')).toHaveCount(3);
  await expect(page.locator('#sticky-estimate-form .form-contact-notice')).toHaveCount(0);
  await page.goto('/contact');
  await expect(page.locator('#contact-form .form-contact-notice')).toHaveText('We’ll use the information you provide to contact you by phone or email about your inquiry.');
});


test('links footer Explore to the homepage sections and supporting pages in order', async ({ page }) => {
  const labels = ['Our Services', 'Why Choose Us', 'Our Process'];
  const anchors = ['services', 'why-choose-us', 'process'];
  const pages = [['About Us', '/about'], ['Contact Us', '/contact']];
  const explore = page.getByRole('contentinfo').locator('.footer-explore');
  await page.goto('/services/kitchen');
  await expect(explore.getByRole('link')).toHaveText([...labels, ...pages.map(([label]) => label)]);

  for (let index = 0; index < labels.length; index++) {
    await explore.getByRole('link', { name: labels[index], exact: true }).click();
    await expect(page).toHaveURL(new RegExp('/#' + anchors[index] + '$'));
    const section = page.locator('#' + anchors[index]);
    await expect(section).toBeInViewport();
    await expect.poll(() => section.evaluate(element => {
      const sticky = document.querySelector('.sticky-estimate:not([hidden])');
      const bottom = sticky?.getBoundingClientRect().bottom ?? document.querySelector('.site-header')!.getBoundingClientRect().bottom;
      return element.getBoundingClientRect().top >= bottom - 1;
    })).toBe(true);
    await page.goto('/services/kitchen');
  }

  for (const [label, path] of pages) {
    await explore.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('main').getByRole('heading', { name: label, level: 1 })).toBeVisible();
    await page.goto('/services/kitchen');
  }
});


test('uses the Oklahoma County homepage title and provides project-specific timeline FAQs', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Home Remodeling in Oklahoma County, OK | Frame and Finish Home Remodeling');
  await expect(page.locator('#hero-title')).toHaveText('Home Remodeling Experts in Oklahoma County, OK');
  for (const [service, name, question, costQuestion] of [
    ['kitchen', 'Kitchen', 'How long does a kitchen remodel take?', 'How much does a kitchen remodel cost?'],
    ['bathroom', 'Bathroom', 'How long does a bathroom remodel take?', 'How much does a bathroom remodel cost?'],
    ['basement-remodeling', 'Basement', 'How long does basement remodeling take?', 'How much does basement remodeling cost?'],
  ]) {
    await page.goto('/services/' + service);
    const faq = page.getByRole('region', { name: `Planning Your ${name} Remodel? Start Here` });
    await expect(faq.getByRole('button')).toHaveCount(4);
    await expect(faq.getByRole('button', { name: costQuestion, exact: true })).toBeVisible();
    const button = faq.getByRole('button', { name: question, exact: true });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const panel = page.locator('#' + await button.getAttribute('aria-controls'));
    await expect(panel).not.toHaveAttribute('inert', '');
    await expect(panel).toContainText('We confirm your project timeline after reviewing the scope.');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(panel).toHaveAttribute('inert', '');
  }
});


test('opens About before Contact in navigation and links its story to services and contact', async ({ page, isMobile }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const header = page.getByRole('banner');
  if (isMobile) await header.getByRole('button', { name: 'Open menu' }).click();
  const nav = header.getByRole('navigation', { name: isMobile ? 'Mobile navigation' : 'Main navigation' });
  await expect(nav.locator(':scope > a, :scope > [data-dropdown] > button')).toHaveText(['Home', 'Services', 'Service Areas', 'About Us', 'Contact Us']);
  await nav.getByRole('link', { name: 'About Us', exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page).toHaveTitle('About Us | Frame & Finish Home Remodeling');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About Us');
  if (isMobile) await header.getByRole('button', { name: 'Open menu' }).click();
  await expect(nav.getByRole('link', { name: 'About Us', exact: true })).toHaveAttribute('aria-current', 'page');
  if (isMobile) await header.getByRole('button', { name: 'Close menu' }).click();
  const main = page.getByRole('main');
  await expect(main.locator('.hero')).toHaveCount(0);
  await expect(main.getByRole('heading', { level: 2 })).toHaveText(['Our Story', 'Our Mission']);
  await expect(main).toContainText("Since then, we've helped homeowners throughout Oklahoma County, OK, and surrounding communities");
  await expect(main.locator('.about-copy strong')).toHaveText(['2012', 'Oklahoma County, OK', 'kitchen remodeling', 'bathroom remodeling', 'basement remodeling', 'Better Homes, Better Living']);
  await expect(main).toContainText("Our story began in 2012, with a commitment to quality craftsmanship and personalized service.");
  await expect(main).not.toContainText('—');
  await expect(main.getByRole('img')).toHaveAccessibleName('Completed kitchen with white cabinetry, a dark island, and pendant lighting');
  for (const [label, service] of [['kitchen remodeling', 'kitchen'], ['bathroom remodeling', 'bathroom'], ['basement remodeling', 'basement-remodeling']]) {
    await main.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp('/services/' + service + '$'));
    await page.waitForLoadState('networkidle');
    await page.goto('/about');
  }
  const connect = main.getByRole('link', { name: 'Connect With Us' });
  await connect.hover();
  await expect(connect).toHaveCSS('box-shadow', 'rgba(255, 96, 38, 0.5) 0px 0px 22px 0px');
  await connect.click();
  await expect(page).toHaveURL(/\/contact$/);
});


test('redirects former flooring and basement finishing pages and shows basement examples without comparison claims', async ({ page, request }) => {
  for (const path of ['/services/flooring', '/services/flooring/', '/services/basement-finishing', '/services/basement-finishing/']) {
    const response = await request.get(path + '?source=legacy', { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe('/services/basement-remodeling?source=legacy');
  }
  await page.goto('/services/basement-remodeling');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Basement Remodeling in Oklahoma County, OK');
  await expect(page).toHaveTitle(/Basement Remodeling in Oklahoma County, OK/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /basement remodeling in Oklahoma County, OK/);
  const ideas = page.getByRole('region', { name: 'Basement Remodeling Project Ideas for You' });
  await page.getByRole('link', { name: 'See Our Work' }).click();
  await expect(page).toHaveURL(/#featured-work$/);
  await expect(ideas).toBeInViewport();
  await expect(ideas.locator('figcaption')).toHaveCount(0);
  const photo = ideas.locator('button[tabindex="0"]');
  await photo.focus();
  await photo.press('ArrowRight');
  await photo.press('Enter');
  await expect(ideas.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  for (const img of await ideas.locator('figure img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await expect(img).toHaveAttribute('src', /project-basement-/);
  }
});

test('clears an obsolete flooring draft without losing contact details', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('frame-finish.form-draft', JSON.stringify({
    version: 1, fields: { category: { value: 'flooring', revision: '1' }, name: { value: 'Saved Homeowner', revision: '1' }, email: { value: 'saved@example.invalid', revision: '1' } },
  })));
  await page.goto('/');
  const hero = page.locator('#hero-estimate-form');
  await expect(project(hero)).toHaveValue('');
  await expect(hero.getByLabel('Full Name')).toHaveValue('Saved Homeowner');
  await expect(hero.getByLabel('Email Address')).toHaveValue('saved@example.invalid');
  await expect(project(hero).locator('option[value="flooring"]')).toHaveCount(0);
  await expect(project(hero).locator('option[value="basement"]')).toHaveText('Basement Remodeling');
});


test('limits Contact to contact details and omits placeholder-generation labels', async ({ page }) => {
  for (const width of [320, 390, 780, 1100, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/contact');
    const details = page.locator('.contact-details');
    await expect(details.getByRole('heading', { level: 2 })).toHaveText(['Contact Information', 'Business Hours']);
    await expect(page.getByRole('main').locator('a[href^="/service-areas"]')).toHaveCount(0);
    await expect(page.locator('.footer-service-areas')).toHaveCount(0);
    await expect.poll(() => page.locator('.contact-page').evaluate(main => {
      const bounds = main.getBoundingClientRect();
      const gutter = document.querySelector('.site-footer > .shell')!.getBoundingClientRect().left;
      const details = main.querySelector('.contact-details')!.getBoundingClientRect();
      const panel = main.querySelector('.contact-panel')!.getBoundingClientRect();
      const form = main.querySelector('form')!.getBoundingClientRect();
      const panelStyle = getComputedStyle(main.querySelector('.contact-panel')!);
      const formFills = Math.abs(form.width - panel.width + parseFloat(panelStyle.paddingLeft) + parseFloat(panelStyle.paddingRight)) < 1;
      const stacked = getComputedStyle(main).gridTemplateColumns.split(' ').length === 1;
      return Math.abs(bounds.left - gutter) < 1 && Math.abs(bounds.right - innerWidth + gutter) < 1 && formFills &&
        (stacked ? panel.top >= details.bottom && Math.abs(panel.width - bounds.width) < 1 :
          panel.left >= details.right && Math.abs(panel.right - bounds.right) < 1);
    })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  }
  for (const path of ['/', '/services/basement-remodeling']) {
    await page.goto(path);
    await expect(page.getByRole('main')).not.toContainText(/AI-generated|AI generated|examples for inspiration/i);
  }
});
