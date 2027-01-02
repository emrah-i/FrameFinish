# Frame & Finish website: styling and design patterns

SolidJS + Vite + Tailwind 4, prerendered to static HTML and hydrated. See `README.md` for commands and launch setup.
Source of truth is the code; update this file when a pattern here changes.

## Visual language

- Charcoal and white with one accent (orange). Flat surfaces, small 4px corners, few borders, large tightly tracked headings, real project photos.
- Sections alternate background: photo hero → white (services) → warm white (why choose us) → white (process) → charcoal (coupon, in place of reviews for now) → white (estimate) → charcoal (footer).
- Cards contrast with their section: warm-white cards on white, white cards on charcoal.
- Resting cards are flat. Shadows belong to floating things (hero form, dialogs, dropdowns, sticky bar); glows are for button hover.

## Tokens

`@theme` and `:root` in `src/styles.css`; header/sticky-bar tokens in `src/components/navigation.css`.

| Token | Value | Use |
|---|---|---|
| `--color-charcoal` | `#171717` | Text, header, footer, reviews background |
| `--color-orange` | `#FB5D32` | Primary buttons, icons, underlines, step markers, input focus |
| `--color-warm-white` | `#f5f4f0` | Cards, form panels, dialogs, alternate sections |
| `--color-support` | `#737373` | Scrollbar (placeholders use the same hex literally) |
| `--google-star-gold` | `#FFC400` | Review stars only |
| `--radius` | `.25rem` | Corners, through the `rounded` class |
| `--animation-duration` | `125ms` | Hover transitions and reveal fades |
| `--page-gutter` | `clamp(20px, 4.5vw, 88px)`; 18px ≤620, 14px ≤400 | Side margins, through `.shell` |
| `--header-height` | 80px; 60px <1100 | Sticky offsets, hero height |
| `--contact-strip-height` | 36px; 0 <1100 | Same |
| `--estimate-bar-height` | computed; 0 <1100 | Scroll margins under the sticky form |
| `--quote-form-width` | `clamp(500px, 44.5vw, 640px)` | Hero and bottom form columns; keep both on this token so they match |

Recurring literals without tokens; reuse these rather than adding near-duplicates:
- Muted text: `#52504d` on light, `#626269` in reviews, `#f4f1ec` on the hero, `#e1ddd4` in the footer.
- Dividers: `#d7d3cc` on light, `#30343b` (`--header-divider-color`, scoped to the header), `#4a4641` in the footer.
- Errors: background `#fff0eb`; banner text `#7b1e10` with border `#b72b17`; tooltip text `#c7192b`.
- Light hover fill: `#e2ded5`. Dialog backdrop: `#181614ad`; image lightbox: `#171717d9`.
- Facebook `#1877f2`, Yelp `#d32323`, Google action `#202124`.

## Typography

- Self-hosted Instrument Sans variable font, weights 400–700. No second typeface.
- `h1`–`h3`: line-height 1.07, letter-spacing `-.045em`, weight 670–680. Sizes use `clamp()`. Small utility headings (footer, contact, reviewer names) reset letter-spacing.
- `h2`: `clamp(2.15rem, 4vw, 3.55rem)`, `min(2.15rem, 8.9vw)` at ≤400px so underlined phrases stay on one line; `h3`: `clamp(1.3rem, 2.1vw, 1.76rem)`. Body line-height 1.58.
- Limit prose with `ch` widths (41ch hero, 52ch cards, 65ch section intros and FAQs).
- Home and service heroes have an `.hero-eyebrow` (service text is `eyebrow` in `service-routes.ts`) and size it and the headline with container units (`cqi`), so headlines stay on two lines. On the home page, JS sets `--hero-subheader-width` from the rendered headline.
- Signature accent: a hand-drawn orange SVG-mask underline on a short phrase: `.hero-city`, `.pencil-underline`, or `.estimate-free-mark` (curved, for "FREE"). It paints behind the letters (`isolation` plus a negative `z-index`).
- Every `SectionHeading` title except the bottom form's ends in a natural two- to four-word phrase wrapped in `.pencil-underline` ("Our Home **Remodeling Process**"). Keep new headings short and word them so the underlined words work alone. Long phrases ("Real Homes, **Real Remodeling Results**", "**Your Bathroom Remodel**") need `class="section-head--fit"`, which sizes the heading from its column (`cqi`) to keep the phrase on one line. The bottom form uses "Get a **FREE** Kitchen Remodeling Quote" with `.estimate-free-mark`, sized to stay on one line from 700px up. Name the service for search, through `serviceNames` on service pages; use the place name only in "Why {place} Homeowners **Choose Us**".

## Layout

- Full-width section: outer `<section>` carries the background, inner `.section.shell` carries padding and width. `.section` is 76px block padding, 52px at ≤780px.
- Start sections with `<SectionHeading id title description? />` and point the section's `aria-labelledby` at that id. Headings are left aligned.
- Grids use `minmax(0, 1fr)` columns, 20px gaps for service cards, and `clamp()` gaps elsewhere.
- CSS is written desktop first with mostly `max-width` queries. Main breakpoints:
  - **1100px**: desktop nav, contact strip, hero form and sticky form appear. Below it: menu button and Call Now, no hero form, and the Service Areas page stacks. `Layout.tsx` also uses this value in `matchMedia`, so change both together.
  - **1023/1024**: estimate section stacks below 1024. **800**: service cards stack. **780**: contact, about and process stack.
  - **700/701**: hero and footer go to phone layout. **620**: phone gutters, dialogs near full width.
  - Reviews columns change at 940 and 540; `GoogleReviews.tsx` mirrors both in `matchMedia` for batch size.
- Container queries handle the footer and the list on the Service Areas page.

## CSS conventions

- Styling is semantic kebab-case classes in plain CSS, not utility markup. Tailwind supplies preflight, `@theme`, and a few utilities: `rounded`, `sr-only`, one `@apply gap-4`.
- Add `rounded` in markup for corners. `EstimateTrigger` adds it itself; plain `.button` elements need it.
- Global and shared styles go in `src/styles.css`. A component with substantial styles gets a sibling CSS file that it imports. `navigation.css` and `reveals.css` are imported in `entry-client.tsx`.
- Short rules stay on one line; longer ones expand. Group selectors with `:is()`. Prefer logical properties (`margin-inline`, `inset-block-start`) and `color-mix()` for shades.
- State lives in attributes: `aria-expanded`, `aria-current`, `[hidden]`, `[inert]`, `data-past-hero`, `data-open`, `data-reveal`. Style from those instead of adding state classes where possible.
- Component variants use a `variant` prop and `--modifier` classes (`media-carousel--services`). Component-level custom properties hold tunable values (`--step-size`, `--carousel-gap`).

## Components

- **Buttons**: `.button` + `.button-primary` (orange, white text) or `.button-secondary` (white). 48px minimum height, 220px default width, weight 700. Usually ends with a chevron-right `Icon`.
- **Quote CTA**: always use `<EstimateTrigger source class prefill?>`. It opens the dialog, and is a real link to `/contact#estimate-contact` when JS is off. It adds the `quote-action` glow. Use `<QuoteLabel />` for the wording.
- **Estimate form**: one `EstimateForm` serves the hero, sticky, modal, bottom and contact forms. Extend it instead of building another form. Fields share a saved draft.
- **Inputs**: borderless white on a warm-white panel, 44px minimum height, 2px orange focus outline. Labels sit above. Errors are temporary `FieldErrorTooltip`s plus `aria-invalid`.
- **Reviews are hidden for now**: `GoogleReviews`, `HeroGoogleRating` and the footer Reviews link are commented out in `Home.tsx`, `Service.tsx`, `HeroActions.tsx` and `Layout.tsx` until the review data is updated. Keep the code. When restoring them, also re-enable the skipped and commented-out review tests.
- **Coupon**: `ProjectCoupon` is the $500 offer as a ticket: orange stub, dashed perforation with notches, white body, on charcoal. The stub moves to the top at ≤700px. Its text comes from `src/lib/project-offer.ts`, and its button opens the same offer dialog as the footer.
- **Dialogs**: native `<dialog>` with `showModal()`, `.dialog-head` and `.dialog-close`; focus returns to the opener. Offer dialogs add a charcoal summary panel with an orange amount, hidden on small screens.
- **Photos**: `<Photo image sizes />` with a `PhotoAsset` from `src/shared/content.ts`. Files are WebP: `{id}-480`, `{id}-960` (if wide enough), `{id}`. Set `priority` only on above-the-fold images.
- **Carousels**: `LoopingMediaCarousel` (Embla auto-scroll plus lightbox). Photos in a row share `--photo-height` and keep their own shape through the image `width` and `height` attributes, so there is no letterboxing; only a photo wider than its column is cropped. Beside the bottom form they fill the form's height. Pauses off screen, on drag, in a hidden tab and for reduced motion.
- **Service Areas page** (`/service-areas`): list of main communities (hubs only, not every town) with a quiet `CoverageCheck` below it on the left; `ServiceAreaMap` on the right. The map takes about half the screen width, is always as tall as the column beside it so it ends level with the search box, and opens framed on the served area. The list keeps tight 44px rows in three columns, and the gaps between the columns and before the map are all equal. Below 1100px it stacks in that order with a full-width map, so a pin appears just below its answer. The map outlines every county that holds a listed community, fills only what is served, and names the county on click. A check drops a `.service-area-pin` (brand color, gray when not covered) on any ZIP code or town near the map. Service Areas is a plain nav link, and community pages mark it with `data-current`. The map (MapLibre with OpenFreeMap tiles) is a lazy chunk, takes its color from `--service-area-color`, and still draws the outlines if the tiles fail. `src/shared/coverage.ts` checks ZIP codes, cities and addresses in the browser; never send what visitors type anywhere. After changing `serviceAreas` in `site.json`, run `npm run areas:build`.
- **Icons**: solid Font Awesome through `<Icon name />`, `currentColor`, 18px default. A new Font Awesome icon must be added to both `Icon.tsx` and `solid-icons.dev.ts`, or the dev server breaks. Hero trust points use inline 24px stroke icons.
- **Text links**: orange 2px underline that grows from the left on hover and focus. Add new link groups to the shared selector lists in `styles.css`.

## Motion

- Restrained: 125ms ease-out hovers, opacity-only reveals, 150–180ms dialog and menu transitions. The process timeline (450ms) and section heading underlines (420ms, drawn from the left after a 500ms delay) are slower on purpose.
- Add `data-reveal-group=""` to a content block to fade it in once; add `data-reveal-children=""` to fade its direct children instead. Keep it off section backgrounds, which should stay steady.
- `data-reveal-on-open` fades dialogs and the sticky bar form.
- Everything must respect `prefers-reduced-motion`, in CSS and in any JS timers or scrolling.

## Accessibility and rendering

- Every page has one `<main id="main-content" tabindex="-1">`, which the skip link targets.
- Touch targets are generally 44px or larger. Focus outlines are 2px, charcoal on light and white on dark; new dark areas need the override.
- White on brand orange is about 3.1:1, which passes WCAG AA only for large text. Primary buttons default to 19px bold for that; the smaller overrides (service cards, footer offers) fall short, so avoid adding more.
- Lists with styling removed keep `role="list"`. Repeated CTAs get `sr-only` context ("for kitchen remodeling"). Decorative icons are `aria-hidden`.
- Components also render on the server: touch `window` and `document` only in `onMount`, effects or handlers. Content must read without JS.

## Copy and content

- Headings and most buttons use title case ("Our Home Remodeling Process", "See Our Work"); the quote label is "Get a FREE quote", with "FREE" capitalized.
- Voice is plain, second person and specific about planning; avoid price or timeline promises.
- Business details live in `src/content/site.json`, reviews in `src/content/reviews.json`, services and FAQs in `src/shared/service-routes.ts`, page titles and descriptions in `src/shared/pages.ts`. Do not hardcode them in components.
- Community pages reuse `Home` with a `location` prop.

## Checking visual changes

`tests/e2e/responsive.spec.ts` and `site.spec.ts` assert layout, breakpoints, underlines and focus behavior. Run `npm run check` and the relevant Playwright spec after a UI change.

## Known inconsistencies

- `--radius-tight` is used in `navigation.css` but never defined, so dropdown links have square corners.
