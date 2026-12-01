import siteConfig from '../content/site.json';
import collectedReviews from '../content/reviews.json';

export interface ServiceArea {
  name: string;
  shortName?: string;
  locations?: { city: string; state?: string }[];
  services: string[];
}

export interface Review {
  author: string;
  date: string;
  text: string;
  rating: number;
}

interface SiteReviews {
  rating: number;
  count: number;
  googleUrl: string;
  facebookUrl: string;
  yelpUrl: string;
  entries: Review[];
}

const reviewEntries: Review[] = collectedReviews.map(review => ({
  author: review.name,
  date: review.review_date,
  text: review.review,
  rating: review.rating,
}));
const reviewAverage = reviewEntries.reduce((total, review) => total + review.rating, 0) / reviewEntries.length;
const reviewRating = Math.floor(reviewAverage * 10) / 10;

export const site = {
  ...siteConfig,
  reviews: {
    ...siteConfig.reviews,
    rating: reviewRating,
    count: reviewEntries.length,
    entries: reviewEntries,
  } as SiteReviews,
  serviceAreas: siteConfig.serviceAreas as ServiceArea[],
};
export const preview = !site.url || site.coverageProvisional;
export const disclosureVersion = 'intake-v4';
export const disclosure = `By submitting this form, you authorize ${site.businessName} to contact you by phone or email regarding your quote request.`;
export const marketingConsentVersion = 'marketing-email-v1';
export const marketingConsentText = `I agree to receive marketing emails from ${site.businessName}`;

export interface PhotoAsset {
  id: string;
  alt: string;
  width: number;
  height: number;
}

export const photos = {
  kitchen: { id: 'project-kitchen-4', alt: 'Completed kitchen with white cabinetry, a dark island, and pendant lighting', width: 2571, height: 1928 },
  bathroom: { id: 'project-bathroom-4', alt: 'Completed bathroom with a dark tiled shower, freestanding tub, and skylights', width: 2571, height: 1928 },
  basement: { id: 'project-basement-1', alt: 'Completed basement family room with a sectional, media wall, and built-in shelves', width: 1890, height: 1260 },
};

export const projectPhotos = {
  kitchen: [
    photos.kitchen,
    { id: 'project-kitchen-1', alt: 'Completed white kitchen with a dark island and stainless steel appliances', width: 1152, height: 864 },
    { id: 'project-kitchen-2', alt: 'Completed kitchen with stone countertops, white cabinetry, and a contrasting island', width: 1446, height: 1806 },
    { id: 'project-kitchen-3', alt: 'Open completed kitchen with wood cabinetry, a large island, and recessed lighting', width: 2571, height: 1928 },
    { id: 'project-kitchen-5', alt: 'Completed kitchen with white cabinetry, black base cabinets, and a large island', width: 768, height: 960 },
    { id: 'project-kitchen-6', alt: 'Completed kitchen with a blue island, white cabinets, and pendant lights', width: 1440, height: 1800 },
    { id: 'project-kitchen-7', alt: 'Completed two-tone kitchen with a dark wood island and white cabinetry', width: 2571, height: 1928 },
  ],
  bathroom: [
    photos.bathroom,
    { id: 'project-bathroom-1', alt: 'Completed bathroom with a freestanding tub, long vanity, and glass shower', width: 1200, height: 1500 },
    { id: 'project-bathroom-2', alt: 'Completed bathroom with a glass shower, textured tile, and floating vanity', width: 1446, height: 1806 },
    { id: 'project-bathroom-3', alt: 'Completed bathroom with a double vanity and large walk-in shower', width: 2571, height: 1928 },
    { id: 'project-bathroom-5', alt: 'Completed bathroom with a freestanding tub, double vanity, and glass shower', width: 2571, height: 1928 },
    { id: 'project-bathroom-6', alt: 'Completed bathroom with a freestanding tub, tiled shower, and wood vanity', width: 1446, height: 1806 },
    { id: 'project-bathroom-7', alt: 'Completed bathroom with a black-framed shower and freestanding tub', width: 1446, height: 1806 },
  ],
  basement: [
    photos.basement,
    { id: 'project-basement-2', alt: 'Completed basement family room with built-in storage and a media area', width: 2058, height: 1372 },
    { id: 'project-basement-3', alt: 'Completed basement wet bar with blue cabinetry and a brick feature wall', width: 2050, height: 1366 },
    { id: 'project-basement-4', alt: 'Completed basement recreation room with a pool table and kitchenette', width: 1000, height: 668 },
    { id: 'project-basement-5', alt: 'Completed basement media room with built-in shelving and a sectional sofa', width: 1080, height: 1080 },
  ],
} satisfies Record<'kitchen' | 'bathroom' | 'basement', readonly PhotoAsset[]>;

export const allProjectPhotos = [
  { ...projectPhotos.kitchen[0], service: 'kitchen' },
  { ...projectPhotos.bathroom[0], service: 'bathroom' },
  { ...projectPhotos.basement[0], service: 'basement' },
  { ...projectPhotos.kitchen[1], service: 'kitchen' },
  { ...projectPhotos.bathroom[1], service: 'bathroom' },
  { ...projectPhotos.basement[1], service: 'basement' },
  { ...projectPhotos.kitchen[2], service: 'kitchen' },
  { ...projectPhotos.bathroom[2], service: 'bathroom' },
  { ...projectPhotos.basement[2], service: 'basement' },
  { ...projectPhotos.kitchen[3], service: 'kitchen' },
  { ...projectPhotos.bathroom[3], service: 'bathroom' },
  { ...projectPhotos.basement[3], service: 'basement' },
  { ...projectPhotos.kitchen[4], service: 'kitchen' },
  { ...projectPhotos.bathroom[4], service: 'bathroom' },
  { ...projectPhotos.basement[4], service: 'basement' },
  { ...projectPhotos.kitchen[5], service: 'kitchen' },
  { ...projectPhotos.bathroom[5], service: 'bathroom' },
  { ...projectPhotos.kitchen[6], service: 'kitchen' },
  { ...projectPhotos.bathroom[6], service: 'bathroom' },
] as const;

export const projectCategories = [
  { id: 'kitchen', name: 'Kitchen Remodeling', description: 'Rethink the layout, update cabinetry, or make room for the way you cook and gather.', photo: photos.kitchen },
  { id: 'bathroom', name: 'Bathroom Remodeling', description: 'Explore better storage, a new shower, or a more comfortable everyday layout.', photo: photos.bathroom },
  { id: 'basement', name: 'Basement Remodeling', description: 'Create space for a family room, home office, storage, or recreation in your basement.', photo: photos.basement },
  { id: 'interior', name: 'Interior Remodeling', description: 'Update several rooms or improve the way spaces connect throughout your home.', photo: photos.basement },
  { id: 'finishes', name: 'Interior Finish Upgrades', description: 'Explore cabinetry, flooring, or finish details as part of an interior remodeling project.', photo: photos.kitchen },
] as const;

const enabledServices = new Set(site.serviceAreas.flatMap(area => area.services));
export const displayedCategories = projectCategories.filter(category =>
  enabledServices.has(category.id),
);
