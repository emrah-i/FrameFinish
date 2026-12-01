import { site } from './content';
import { serviceRoutes } from './service-routes';

export const communityRoutes = site.serviceAreas.flatMap(area => (
  (area.locations?.length ? area.locations : [{ city: area.name, state: undefined }]).map(location => ({
    ...location,
    href: `/service-areas/${location.city.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
    label: location.state ? `${location.city}, ${location.state}` : location.city,
    services: serviceRoutes.filter(service => area.services.includes(service.id)),
  }))
)).sort((a, b) => {
  if (a.city === 'Oklahoma City') return -1;
  if (b.city === 'Oklahoma City') return 1;
  return a.city.localeCompare(b.city, 'en');
});

export type CommunityRoute = (typeof communityRoutes)[number];

export function findCommunityRoute(path: string) {
  return communityRoutes.find(community => community.href === path);
}
