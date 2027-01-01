# Frame & Finish Remodeling

Residential remodeling referral site for BAIE Construction LLC. SolidJS, Vite, Tailwind 4, and build-time HTML use the EITAWARE project conventions. A Hono Worker serves static assets and the estimate API.

## Local preview

Set `googleRating` in `src/content/site.json` to the verified Google rating to show it beside hero quote buttons. With the setting left at `null`, loopback preview shows 4.9 and production omits the badge.

Use Node.js 22.13 or newer.

```sh
npm ci
npm run build:preview
npm run dev:worker
```

Open http://127.0.0.1:8787. The local preview includes sample reviews. Use synthetic data in the local form. Preview validates requests without storing or emailing them. For frontend editing, run `npm run dev` in a second terminal. Vite proxies the API to the local Worker. The production build uses `npm run build` and omits the sample reviews.

```sh
npm run check
npm test
npm run smoke:local
```

## Regression tests

After `npm ci`, install the Playwright browsers once and run the full local suite.

```sh
npx playwright install chromium firefox webkit
npm run test:all
```

The suite starts its own preview Worker on port 18787, runs the HTTP smoke checks, and tests the desktop browsers plus Android and iPhone profiles. The preview uses synthetic requests and a simulated Turnstile widget. Worker tests simulate the production provider responses. Use the launch setup below to verify the live providers.

To run a single browser test or inspect a recorded failure:

```sh
npm run test:e2e -- forms.spec.ts --project=webkit -g "contact message"
npx playwright show-trace test-results/name-of-failed-test/trace.zip
```

Playwright prints the trace and screenshot paths for each failure. The existing `npm test` command runs Vitest by itself.

## Launch setup

In Cloudflare Workers & Pages, open `frame-finish` and go to **Settings → Build**. Leave **Build command** blank and set **Deploy command** to `npm run deploy`. This script builds the static assets, runs the release checks, and deploys the `production` environment.

The release check warns when production verification is incomplete. Production pages are indexable; local and staging responses retain a `noindex` header.

1. Review the approved Oklahoma County service areas and service categories in `src/content/site.json`. Public business-phone output is paused until a permanent number is available. Review the Privacy and Terms copy against the final operating practices.
2. Create a managed Turnstile widget with pre-clearance off and add its public key to site content. Set its secret with `npx wrangler secret put TURNSTILE_SECRET_KEY --env production`.
3. Verify the sender domain in Resend and set the Worker secret with `npx wrangler secret put RESEND_API_KEY --env production`. Set the verified sender and the monitored business inbox in `src/server/email.ts`. Turn off open and click tracking on the sending domain. Resend sends the full submission to the business and a separate receipt to the homeowner. The app confirms the request after Resend accepts both messages. Retries reuse the same reference within Resend's 24-hour deduplication window. Use the business inbox for long-term records because Resend's dashboard history expires according to the plan.
4. To enable cookie-free page and performance metrics, add the hostname in Cloudflare Web Analytics and select manual setup. Set `FRAME_FINISH_ANALYTICS_TOKEN` to its public beacon token in the build environment and use `npm run deploy`. Local preview excludes the beacon. For search impressions and queries, verify the domain in Google Search Console and submit `/sitemap.xml` after launch.
5. Verify the canonical host, estimate messages, and analytics after deploying. Google reviews are deferred for this referral model.

## Service area map

The Service Areas page lists the main communities in `serviceAreas` in `src/content/site.json`. The map fills those communities and all of Oklahoma County, and outlines every county that holds one. Add a county in `scripts/build-service-areas.mjs` if a new community falls outside them. After changing either list, rebuild the outlines and the ZIP codes used by the address checker:

```sh
npm run areas:build
```

The script downloads public-domain US Census boundaries and writes `service-area-map.json` and `service-area-coverage.json` in `src/content`. Street tiles come from [OpenFreeMap](https://openfreemap.org), which is free, needs no key, and has no uptime guarantee. If it is down, the outlines still appear on a plain background. The checker runs in the browser and sends nothing to a server. It pins the checked ZIP code or town on the map, listed or not, using Census points saved in `service-area-map.json`. An address is pinned at its ZIP code, or its city if it has no ZIP code, because finding the exact building would need an outside lookup service.

## Photos and brand

The gallery photos are real, completed remodeling projects. They are stored in `public/images` as `project-kitchen-*`, `project-bathroom-*`, and `project-basement-*` WebP files, each with a full-size version plus 480 and 960 px versions where the original is large enough.

To replace or add photos, update the source list in `scripts/prepare-photos.mjs`, which expects one folder per project (such as `Kitchen 1/Kitchen 1.jpg` or `Bath 2/Bath 2.jpg`). Then run `npm run photos:prepare -- /path/to/approved-source-photos` with FFmpeg installed. Update the photo list, dimensions, and descriptions in `src/shared/content.ts` to match.

The header and footer use `public/images/frame-finish-logo-white.png`. The dark logo is `public/images/frame-finish-logo.png`.
