import assert from 'node:assert/strict';

const url = new URL(process.env.FRAME_FINISH_TEST_URL || 'http://127.0.0.1:8787');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname), 'Use a local Worker for this synthetic test.');
const get = (path) => fetch(new URL(path, url));
const servicePages = [
  ['/services/kitchen', 'Kitchen Remodeling'],
  ['/services/bathroom', 'Bathroom Remodeling'],
  ['/services/basement-remodeling', 'Basement Remodeling'],
];
const communities = [
  'Oklahoma City', 'Bethany', 'Blanchard', 'Choctaw', 'Del City', 'Edmond', 'El Reno', 'Forest Park',
  'Goldsby', 'Harrah', 'Midwest City', 'Moore', 'Mustang', 'Newcastle', 'Nichols Hills',
  'Norman', 'Piedmont', 'The Village', 'Tuttle', 'Warr Acres', 'Yukon',
].map(city => ({ city, path: `/service-areas/${city.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}` }));
const titleBrand = 'Frame &amp; Finish Home Remodeling';
const pageTitlePrefixes = {
  '/': '',
  '/about': 'About Us',
  '/contact': 'Contact Us',
  '/service-areas': 'Service Areas',
  '/privacy': 'Privacy Policy',
  '/terms': 'Terms and Conditions',
  '/services/kitchen': 'Kitchen Remodeling in Oklahoma County, OK',
  '/services/bathroom': 'Bathroom Remodeling in Oklahoma County, OK',
  '/services/basement-remodeling': 'Basement Remodeling in Oklahoma County, OK',
  ...Object.fromEntries(communities.map(({ city, path }) => [path, `Home Remodeling in ${city}, OK`])),
};

function assertPageTitles(html, title, path) {
  assert.ok(html.includes(`<title>${title}</title>`), `Unexpected page title on ${path}`);
  assert.ok(html.includes(`<meta property="og:title" content="${title}" />`), `Unexpected social title on ${path}`);
}

const serviceDescriptions = new Set();
for (const [path, prefix] of Object.entries(pageTitlePrefixes)) {
  const response = await get(path);
  assert.equal(response.status, 200);
  const html = await response.text();
  assertPageTitles(html, prefix ? `${prefix} | ${titleBrand}` : 'Home Remodeling in Oklahoma County, OK | Frame and Finish Home Remodeling', path);
  assert.doesNotMatch(html, /<!--[^>]*Font Awesome/i);
  if (path === '/terms') {
    assert.match(html, /Fonticons, Inc\./);
    assert.ok(html.includes('href="https://fontawesome.com/"'));
    assert.ok(html.includes('href="https://creativecommons.org/licenses/by/4.0/"'));
  }
  assert.match(html, /<h1[^>]*>/);
  assert.match(html, /class="header-location"[^>]*>[\s\S]*?11621 N Santa Fe Ave, Oklahoma City</);
  assert.match(html, /class="header-hours"[^>]*>[\s\S]*?Mon-Sat 9 AM-6 PM<\/span>\s*<span[^>]*>CST/);
  assert.doesNotMatch(html, /Pittsburgh|Pennsylvania|placeholder="17101"/);
  const phoneLinks = [...html.matchAll(/href="(tel:[^"]*)"/g)].map(([, href]) => href);
  assert.deepEqual(phoneLinks, Array(path === '/contact' ? 4 : 3).fill('tel:+14052762823'), `Unexpected business phone links on ${path}`);
  assert.doesNotMatch(html, /740-555-0142|\(614\) 555-0142/);
  assert.doesNotMatch(html, /\(placeholder\)/);
  assert.equal(response.headers.has('Set-Cookie'), false);
  for (const field of html.match(/<input\b[^>]*\btype="tel"[^>]*>/g) ?? []) {
    assert.ok(field.includes('placeholder="(405) 555-0142"'), `Expected a local phone placeholder on ${path}`);
  }
  const servicePage = servicePages.find(([servicePath]) => servicePath === path);
  const community = communities.find(item => item.path === path);
  if (path === '/' || servicePage || community) {
    assert.equal((html.match(/id="sticky-estimate-form"/g) ?? []).length, 1);
    assert.match(html, /class="sticky-estimate" hidden/);
    const heroActions = html.match(/class="hero-cta-buttons">([\s\S]*?)<\/div>/)?.[1] ?? '';
    assert.match(heroActions, /quote-action[\s\S]*(?:See Our Work|Explore Basement Ideas)/);
    assert.match(html, /(?:See Our Work|Explore Basement Ideas)[\s\S]*?data-icon="chevron-right"[\s\S]*?<\/a><\/div>[\s\S]*?class="hero-trust-points"/);
  } else {
    assert.doesNotMatch(html, /id="sticky-estimate-form"/);
  }
  if (path === '/') {
    assert.ok(html.includes('"telephone":"(405) 276-2823"'));
    assert.match(html, /<h1[^>]*>Home Remodeling Experts<br\s*\/?>\s*in <span[^>]*class="hero-city">Oklahoma County<\/span>[\s\S]*?, OK[\s\S]*?<\/h1>/);
    assert.match(html, /<h2[^>]*id="services-title"[^>]*>Kitchens, Bathrooms, and Basements <span[^>]*class="pencil-underline">Done Right<\/span>/);
    assert.match(html, /<meta name="description" content="[^"]*Oklahoma County, OK/);
    assert.ok(html.includes('Planning a kitchen, bathroom, or basement update? Tell us about your project and get a free quote.'));
    assert.match(html, /href="#why-choose-us">[\s\S]*?See Our Work[\s\S]*?data-icon="chevron-right"[\s\S]*?<\/a>/);
    assert.match(html, /<section\b[^>]*\bid="why-choose-us"/);
    for (const formId of ['hero-estimate-form', 'estimate-modal-form', 'bottom-estimate-form']) {
      assert.equal((html.match(new RegExp(`id="${formId}"`, 'g')) ?? []).length, 1);
    }
  }
  if (path === '/contact') {
    assert.match(html, /<p>Central Standard Time<\/p>[\s\S]*?<dt>Monday-Saturday<\/dt><dd>9 AM-6 PM<\/dd>/);
  }
  if (community) {
    assert.match(html, new RegExp(`Home remodeling in ${community.city}, OK`));
    assert.match(html, new RegExp(`<span[^>]*class="hero-city">${community.city}<\\/span>`));
    assert.match(html, new RegExp(`<meta name="description" content="[^"]*${community.city}, OK`));
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(new URL(canonical).pathname, path);
    assert.match(html, /href="\/service-areas"[^>]*data-current/);
  }
  if (path === '/service-areas') {
    for (const item of communities) assert.ok(html.includes(`href="${item.path}"`), `Missing ${item.city} from ${path}`);
  }
  if (servicePage) {
    assert.equal((html.match(/id="hero-estimate-form"/g) ?? []).length, 1);
    const title = `${servicePage[1]} in Oklahoma County, OK`;
    const category = path.endsWith('/basement-remodeling') ? 'basement' : path.split('/').at(-1);
    const heading = html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1] ?? '';
    assert.equal(heading.replace(/<[^>]+>/g, ''), title);
    assert.match(heading, /<span[^>]*class="hero-city">Oklahoma County<\/span>/);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(new URL(canonical).pathname, path);
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.match(description ?? '', /Oklahoma County, OK\b/);
    serviceDescriptions.add(description);
    assert.match(html, new RegExp(`href="${path}" aria-current="page"`));
    assert.match(html, /href="#featured-work">[\s\S]*?(?:See Our Work|Explore Basement Ideas)[\s\S]*?data-icon="chevron-right"[\s\S]*?<\/a>/);
    let position = -1;
    for (const marker of ['id="service-project-title"', 'id="featured-work"', 'id="service-faq-title"', 'id="featured-gallery-title"', 'id="bottom-estimate-form"', '<footer']) {
      const next = html.indexOf(marker);
      assert.ok(next > position, `Expected ${marker} in order on ${path}`);
      position = next;
    }
    const included = html.slice(html.indexOf('id="service-project-title"'), html.indexOf('id="featured-work"'));
    const cards = [...included.matchAll(/<li\b[^>]*class="service-card rounded">([\s\S]*?)<\/li>/g)];
    assert.equal(cards.length, 6);
    for (const [, card] of cards) {
      assert.equal((card.match(/quote-action/g) ?? []).length, 1);
      assert.doesNotMatch(card, /Learn More/);
    }
    const featured = html.slice(html.indexOf('id="featured-work"'), html.indexOf('id="service-faq-title"'));
    const estimateGallery = html.slice(html.indexOf('id="estimate-section"'), html.indexOf('id="bottom-estimate-form"'));
    const imageSources = region => [...region.matchAll(new RegExp(`src="(\\/images\\/project-${category}-[^\"]+)"`, 'g'))].map(match => match[1]);
    const captions = region => [...region.matchAll(/<figcaption\b[^>]*>([^<]+)<\/figcaption>/g)].map(match => match[1]);
    const expectedCount = category === 'basement' ? 5 : 7;
    assert.equal(imageSources(featured).length, expectedCount * 2);
    assert.equal(imageSources(estimateGallery).length, expectedCount * 2);
    assert.deepEqual(captions(featured), []);
    assert.deepEqual(captions(estimateGallery), []);
    const serviceName = category[0].toUpperCase() + category.slice(1);
    const headingText = id => html.match(new RegExp(`<h2 id="${id}"[^>]*>(.*?)</h2>`))?.[1].replace(/<[^>]+>/g, '');
    assert.equal(headingText('service-project-title'), `What’s Included in Your ${serviceName} Remodel`);
    assert.equal(headingText('featured-work-title'), `${serviceName} Remodeling Project Ideas for You`);
    assert.equal(headingText('service-faq-title'), `Planning Your ${serviceName} Remodel? Start Here`);
    assert.doesNotMatch(featured, /Before|After|AI-generated|AI generated/);
    assert.equal([...html.matchAll(/aria-expanded="false" aria-controls="service-faq-answer-/g)].length, 4);
    assert.match(html, new RegExp(`<option[^>]*value="${category}" selected>`));
    const redirect = await fetch(new URL(`${path}/`, url), { redirect: 'manual' });
    assert.ok([301, 302, 307, 308].includes(redirect.status));
    assert.equal(new URL(redirect.headers.get('Location'), url).pathname, path);
  }
  assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, nofollow');
}
assert.equal(serviceDescriptions.size, servicePages.length);
for (const path of ['/missing-page', '/services/unknown']) {
  const response = await get(path);
  assert.equal(response.status, 404);
  assertPageTitles(await response.text(), `Page Not Found | ${titleBrand}`, path);
}
assert.equal((await get('/api/missing-endpoint')).status, 404);
assert.equal((await get('/api/health')).status, 200);

const request = {
  name: 'Synthetic Smoke Test',
  email: 'smoke@example.invalid',
  phone: '614-555-0142',
  zip: '43015',
  category: 'kitchen',
  description: 'Replace the kitchen cabinets and update the lighting.',
  key: crypto.randomUUID(),
  source: 'hero',
  disclosureVersion: 'intake-v2',
};
const send = (body, origin = url.origin) => fetch(new URL('/api/estimates', url), {
  method: 'POST',
  headers: { Origin: origin, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
assert.equal((await send(request, 'https://example.invalid')).status, 403);
const invalid = await send({ ...request, zip: '123' });
assert.equal(invalid.status, 400);
assert.ok((await invalid.json()).fields.zip);
for (const phone of ['', '614-555']) {
  const invalidPhone = await send({ ...request, phone });
  assert.equal(invalidPhone.status, 400);
  assert.ok((await invalidPhone.json()).fields.phone);
}
assert.equal((await send({ ...request, description: 'A'.repeat(17000) })).status, 413);
const bot = await send({ ...request, website: 'https://example.invalid' });
assert.equal(bot.status, 202);
assert.equal((await bot.json()).reference, undefined);

const responses = await Promise.all([send(request), send(request)]);
assert.deepEqual(responses.map(response => response.status), [202, 202]);
assert.ok(responses.every(response => response.headers.get('Cache-Control') === 'no-store'));
const receipts = await Promise.all(responses.map(response => response.json()));
assert.ok(receipts[0].reference && receipts[0].preview);
assert.equal(receipts[0].reference, receipts[1].reference);
const optedIn = { ...request, key: crypto.randomUUID(), disclosureVersion: 'intake-v3', formId: 'estimate-modal-form', marketingConsentVersion: 'marketing-email-v1', marketingConsentedAt: new Date().toISOString() };
const accepted = await send(optedIn);
assert.equal(accepted.status, 202);
const receipt = await accepted.json();
const retry = await send(optedIn);
assert.equal(retry.status, 202);
assert.equal((await retry.json()).reference, receipt.reference);
assert.equal((await send({ ...optedIn, source: 'inline' })).status, 400);
assert.equal((await send({ ...request, source: 'inline', formId: 'bottom-estimate-form' })).status, 202);
const contact = { ...optedIn, key: crypto.randomUUID(), source: 'contact', formId: 'contact-form', disclosureVersion: 'intake-v4', zip: '90210', category: '' };
for (const zip of ['', '90A10']) {
  const invalidZip = await send({ ...contact, zip });
  assert.equal(invalidZip.status, 400);
  assert.ok((await invalidZip.json()).fields.zip);
}
assert.equal((await send(contact)).status, 202);
console.log('Local Worker smoke checks passed. Preview accepts test requests without storing them or sending email.');
