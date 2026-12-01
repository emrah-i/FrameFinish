import { createEffect, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { site } from '../shared/content';
import { communityRoutes, findCommunityRoute } from '../shared/service-areas';
import { findServiceRoute, serviceRoutes } from '../shared/service-routes';
import { EstimateTrigger } from './estimate/Estimate';
import { StickyEstimate } from './estimate/StickyEstimate';
import { Icon } from './Icon';
import { useLocalPreviewReviews } from './LocalPreviewReviews';

const navigationBeforeDropdowns = [{ label: 'Home', href: '/' }];

const navigationAfterDropdowns = [
  { label: 'About Us', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
];

const footerNavigation = [
  { label: 'Our Services', href: '/#services' },
  { label: 'Why Choose Us', href: '/#why-choose-us' },
  { label: 'Our Process', href: '/#process' },
  { label: 'Reviews', href: '/#customer-reviews', preview: true },
];

const socialLinks = [
  { name: 'Facebook', icon: 'facebook', href: 'https://www.facebook.com/' },
  { name: 'Instagram', icon: 'instagram', href: 'https://www.instagram.com/' },
  { name: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/' },
] as const;

const primaryArea = site.serviceAreas[0];
const companyPhone = site.phone || (site.phonePlaceholder ? '740-555-0142' : '');
const companyPhoneHref = site.phone && !site.phonePlaceholder ? `tel:${site.phone.replace(/[^+\d]/g, '')}` : undefined;

export function ServiceAreaList() {
  return <ul role="list"><For each={communityRoutes}>{community =>
    <li><a href={community.href}>{community.label}</a></li>
  }</For></ul>;
}

function Wordmark() {
  return <a class="wordmark" href="/" aria-label={site.businessName + ' home'}>
    <img src="/images/frame-finish-logo-white-cropped.png" width={1941} height={810} alt="" />
  </a>;
}

function CompanyPhone(props: { class?: string; linkPlaceholder?: boolean }) {
  const href = (props.class === 'header-phone' || props.linkPlaceholder) && companyPhone ? `tel:${companyPhone.replace(/[^+\d]/g, '')}` : companyPhoneHref;
  return <Show when={href} fallback={<Show when={site.phonePlaceholder}>
    <span class={props.class}><Icon name="phone" /><span>{companyPhone}</span></span>
  </Show>}>
    <a class={props.class} href={href}><Icon name="phone" /><span>{companyPhone}</span></a>
  </Show>;
}

function HeaderLocation() {
  return <Show when={primaryArea}>
    <span class="header-location"><Icon name="pin" /><span>{site.address || primaryArea.shortName || primaryArea.name}</span></span>
  </Show>;
}

function HeaderHours() {
  return <span class="header-hours">
    <Icon name="clock" size={16} />
    <span>
      <span>{`Mon-Sat ${site.businessHours['Monday-Saturday']}`}</span>{' '}
      <span>{site.businessHoursTimeZoneShort}</span>
    </span>
  </span>;
}

export function ContactLinks(props: { details?: boolean }) {
  return <div class="contact-links">
    {/* Business phone is paused until a permanent number is available.
    <CompanyPhone linkPlaceholder={!props.details} />
    */}
    <Show when={site.email}>
      <Show when={props.details} fallback={<a href={`mailto:${site.email}`}><Icon name="mail" /><span>{site.email}</span></a>}>
        <span><Icon name="mail" />{site.email}</span>
      </Show>
    </Show>
    <span><Icon name="pin" />{site.address || 'Oklahoma County, OK'}</span>
  </div>;
}

type NavigationItem = { href: string; label: string };
type DropdownId = 'services' | 'service-areas';

function HeaderLinks(props: { path: string; variant: 'desktop' | 'mobile'; visible?: boolean; onNavigate?: () => void }) {
  const [openDropdown, setOpenDropdown] = createSignal<DropdownId>();
  const dropdowns: Partial<Record<DropdownId, HTMLDivElement>> = {};
  const triggers: Partial<Record<DropdownId, HTMLButtonElement>> = {};
  const panels: Partial<Record<DropdownId, HTMLDivElement>> = {};
  const lastDropdownActivation: Record<DropdownId, number> = { services: -Infinity, 'service-areas': -Infinity };

  createEffect(() => {
    if (props.variant === 'mobile' && !props.visible) {
      setOpenDropdown();
      lastDropdownActivation.services = -Infinity;
      lastDropdownActivation['service-areas'] = -Infinity;
    }
  });

  onMount(() => {
    function closeOutside(event: PointerEvent | FocusEvent) {
      const open = openDropdown();
      const dropdown = open && dropdowns[open];
      if (!open || !dropdown || !(event.target instanceof Node) || dropdown.contains(event.target)) return;
      if (dropdown.closest('nav')?.contains(event.target)) return;
      lastDropdownActivation[open] = -Infinity;
      setOpenDropdown();
    }
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    onCleanup(() => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    });
  });

  function toggleDropdown(id: DropdownId) {
    const now = performance.now();
    if (now - lastDropdownActivation[id] < 300) return;
    lastDropdownActivation[id] = now;
    setOpenDropdown(open => open === id ? undefined : id);
  }

  function NavLink(link: NavigationItem) {
    return <a class="navigation-link" href={link.href} aria-current={props.path === link.href ? 'page' : undefined}
      onClick={props.onNavigate}><span>{link.label}</span></a>;
  }

  function Dropdown(dropdownProps: { id: DropdownId; label: string; items: NavigationItem[]; current: boolean }) {
    const panelId = `${props.variant}-${dropdownProps.id}-menu`;
    const isOpen = () => openDropdown() === dropdownProps.id;
    return <div ref={element => { dropdowns[dropdownProps.id] = element; }} class="nav-dropdown" data-dropdown={dropdownProps.id} onKeyDown={event => {
      if (event.key !== 'Escape' || !isOpen()) return;
      event.stopPropagation();
      lastDropdownActivation[dropdownProps.id] = -Infinity;
      setOpenDropdown();
      triggers[dropdownProps.id]?.focus({ preventScroll: true });
    }}>
      <button ref={element => { triggers[dropdownProps.id] = element; }} class="navigation-link nav-dropdown-toggle" type="button"
        aria-expanded={isOpen()} aria-controls={panelId} data-current={dropdownProps.current ? '' : undefined}
        onClick={() => toggleDropdown(dropdownProps.id)} onKeyDown={event => {
          if (event.key !== 'ArrowDown') return;
          event.preventDefault();
          setOpenDropdown(dropdownProps.id);
          queueMicrotask(() => panels[dropdownProps.id]?.querySelector<HTMLAnchorElement>('a')?.focus());
        }}>
        <span class="nav-dropdown-label">{dropdownProps.label}</span><span class="services-chevron"><Icon name="chevron-right" size={12} /></span>
      </button>
      <div ref={element => { panels[dropdownProps.id] = element; }} id={panelId} class="nav-dropdown-panel" hidden={!isOpen()}>
        <For each={dropdownProps.items}>{item =>
          <a href={item.href} aria-current={props.path === item.href ? 'page' : undefined}
            onClick={() => { setOpenDropdown(); props.onNavigate?.(); }}>{item.label}</a>
        }</For>
      </div>
    </div>;
  }

  return <>
    <For each={navigationBeforeDropdowns}>{item => <NavLink {...item} />}</For>
    <Dropdown id="services" label="Services"
      items={serviceRoutes.map(service => ({ label: service.navLabel, href: service.href }))}
      current={serviceRoutes.some(service => service.href === props.path)} />
    <Dropdown id="service-areas" label="Service Areas"
      items={communityRoutes.map(community => ({ label: community.label, href: community.href }))}
      current={communityRoutes.some(community => community.href === props.path)} />
    <For each={navigationAfterDropdowns}>{item => <NavLink {...item} />}</For>
  </>;
}

export function Header(props: { path: string }) {
  const [menu, setMenu] = createSignal(false);
  const [pastHero, setPastHero] = createSignal(false);
  const category = () => findServiceRoute(props.path)?.id;
  const hasQuoteHero = () => props.path === '/' || !!category() || !!findCommunityRoute(props.path);
  let header!: HTMLElement;
  let contactStrip!: HTMLDivElement;
  let navRow!: HTMLDivElement;
  let menuButton!: HTMLButtonElement;
  let lastMenuActivation = -Infinity;

  function toggleMenu() {
    const now = performance.now();
    if (now - lastMenuActivation < 300) return;
    lastMenuActivation = now;
    setMenu(open => !open);
  }

  onMount(() => {
    const desktop = window.matchMedia('(min-width: 1100px)');
    let lastFocusedLink: HTMLAnchorElement | undefined;
    let lastFocusWasSticky = false;
    const trackFocus = (event: FocusEvent) => {
      lastFocusedLink = event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>('.mobile-nav a') ?? undefined
        : undefined;
      lastFocusWasSticky = event.target instanceof Element && !!event.target.closest('.sticky-estimate');
    };
    const resetMobileMenu = () => {
      if (!desktop.matches) {
        if (lastFocusWasSticky) {
          lastFocusWasSticky = false;
          header.querySelector<HTMLElement>('.wordmark')?.focus({ preventScroll: true });
        }
        return;
      }
      if (!menu()) return;
      // The breakpoint can hide the focused link before this listener runs.
      const focused = lastFocusedLink;
      setMenu(false);
      if (focused) {
        const dropdown = serviceRoutes.some(service => service.href === focused.pathname)
          ? 'services'
          : communityRoutes.some(community => community.href === focused.pathname) ? 'service-areas' : undefined;
        const target = dropdown
          ? header.querySelector<HTMLButtonElement>(`.desktop-nav [data-dropdown="${dropdown}"] > button`)
          : Array.from(header.querySelectorAll<HTMLAnchorElement>('.desktop-nav > a')).find(link => link.href === focused.href);
        target?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('focusin', trackFocus);
    desktop.addEventListener('change', resetMobileMenu);
    onCleanup(() => {
      document.removeEventListener('focusin', trackFocus);
      desktop.removeEventListener('change', resetMobileMenu);
    });
  });

  onMount(() => {
    if (!hasQuoteHero()) return;
    const hero = document.querySelector<HTMLElement>('main .quote-form-hero');
    if (!hero) return;
    let frame: number | undefined;
    const update = () => {
      frame = undefined;
      const expandedBottom = navRow.getBoundingClientRect().bottom + (pastHero() ? contactStrip.offsetHeight : 0);
      const next = contactStrip.offsetHeight > 0 && hero.getBoundingClientRect().bottom <= expandedBottom + 72;
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && focused.closest('.sticky-estimate') && !focused.getClientRects().length) {
        const fallback = Array.from(header.querySelectorAll<HTMLElement>('.wordmark, .menu-toggle'))
          .find(target => target.getClientRects().length);
        fallback?.focus({ preventScroll: true });
      }
      if (next === pastHero()) return;
      setPastHero(next);
      if (next && focused?.closest('.header-estimate')) {
        const stickyActions = header.querySelectorAll<HTMLElement>('.sticky-estimate-form button[type="submit"], .sticky-estimate-compact a');
        const target = menu() ? menuButton : Array.from(stickyActions).find(action => action.getClientRects().length) ?? menuButton;
        target?.focus({ preventScroll: true });
      } else if (!next && focused?.closest('.sticky-estimate')) {
        header.querySelector<HTMLElement>('.header-estimate')?.focus({ preventScroll: true });
      }
    };
    const scheduleUpdate = () => { frame ??= requestAnimationFrame(update); };
    const resize = new ResizeObserver(scheduleUpdate);
    resize.observe(hero);
    resize.observe(contactStrip);
    resize.observe(navRow);
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('pageshow', scheduleUpdate);
    update();
    onCleanup(() => {
      resize.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('pageshow', scheduleUpdate);
      if (frame !== undefined) cancelAnimationFrame(frame);
    });
  });

  return <header ref={header} class="site-header" data-past-hero={pastHero() ? '' : undefined} onKeyDown={event => {
    if (event.key === 'Escape' && menu()) { setMenu(false); menuButton.focus({ preventScroll: true }); }
  }}>
    <div ref={contactStrip} class="contact-strip">
      <div class="shell contact-strip-inner">
        <HeaderLocation />
        <HeaderHours />
        {/* Business phone is paused until a permanent number is available.
        <CompanyPhone class="header-phone" />
        */}
      </div>
    </div>
    <div ref={navRow} class="shell header-inner">
      <Wordmark />
      <nav aria-label="Main navigation" class="desktop-nav">
        <HeaderLinks path={props.path} variant="desktop" />
      </nav>
      {/* Call Now is paused until a permanent number is available.
      <a class="mobile-call-action button rounded" href={companyPhoneHref ?? '/contact'}><Icon name="phone" size={16} />Call Now</a>
      */}
      <div class="header-actions">
        <EstimateTrigger source="header" class="button button-primary header-estimate" prefill={() => {
          const serviceCategory = category();
          return serviceCategory ? { category: serviceCategory } : {};
        }} onOpen={() => setMenu(false)} />
        <Show when={pastHero()}>
          <div class="header-contact">
            {/* Business phone is paused until a permanent number is available.
            <span class="header-contact-phone">
              <CompanyPhone class="header-phone" />
              <Show when={companyPhone}><span class="header-hours-divider" aria-hidden="true">/</span></Show>
            </span>
            */}
            <HeaderHours />
          </div>
        </Show>
        <button ref={menuButton} class="menu-toggle rounded" type="button" aria-label={menu() ? 'Close menu' : 'Open menu'} aria-expanded={menu()} aria-controls="mobile-navigation" onClick={toggleMenu}><Icon name={menu() ? 'close' : 'menu'} /></button>
      </div>
    </div>
    <nav id="mobile-navigation" class="mobile-nav shell" aria-label="Mobile navigation" data-open={menu() ? '' : undefined} inert={!menu()}>
      <HeaderLinks path={props.path} variant="mobile" visible={menu()} onNavigate={() => setMenu(false)} />
    </nav>
    <Show when={hasQuoteHero()}><StickyEstimate visible={pastHero()} category={category()} /></Show>
  </header>;
}

export function Footer() {
  const previewReviews = useLocalPreviewReviews();
  let bottom!: HTMLDivElement;

  onMount(() => {
    const groups = Array.from(bottom.children) as HTMLElement[];
    const updateRows = () => {
      const centers = groups.map(group => group.offsetTop + group.offsetHeight / 2);
      groups.forEach((group, index) => group.toggleAttribute('data-solo-row',
        centers.every((center, other) => other === index || Math.abs(center - centers[index]) > 1)));
    };
    let frame: number | undefined;
    const resize = new ResizeObserver(() => {
      frame ??= requestAnimationFrame(() => {
        frame = undefined;
        updateRows();
      });
    });
    resize.observe(bottom);
    groups.forEach(group => resize.observe(group));
    updateRows();
    onCleanup(() => {
      resize.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    });
  });
  return <footer class="site-footer">
    <div class="shell" data-reveal-group="" data-reveal-children="">
      <div class="footer-main">
        <div class="footer-brand"><Wordmark /><p>Better Homes, Better Living</p><EstimateTrigger source="footer" class="button button-primary" /></div>
        <div class="footer-contact"><h2>Get in Touch</h2><ContactLinks /></div>
        <div class="footer-explore"><h2>Explore</h2><ul><For each={footerNavigation.filter(item => !item.preview || previewReviews())}>{item => <li><a href={item.href}>{item.label}</a></li>}</For></ul></div>
        <div class="footer-remodeling"><h2>Remodeling</h2><ul><For each={serviceRoutes}>{item => <li><a href={item.href}>{item.navLabel}</a></li>}</For></ul></div>
      </div>
      <div ref={bottom} class="footer-bottom">
        <span>© {new Date().getUTCFullYear()} {site.legalName || site.businessName}</span>
        <div><a href="/privacy">Privacy Policy</a><a href="/terms">Terms and Conditions</a></div>
        <div class="footer-social">
          <For each={socialLinks}>{link => <a href={link.href} target="_blank" rel="noopener" aria-label={link.name}><Icon name={link.icon} /></a>}</For>
        </div>
      </div>
    </div>
  </footer>;
}
