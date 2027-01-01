import { site } from './content';
import { serviceAreaPath } from './coverage';
import { communityRoutes } from './service-areas';
import { serviceRoutes } from './service-routes';

const titleBrand = 'Frame & Finish Home Remodeling';
// Search engines cut descriptions at about 155 characters, so the phone number goes first.
const callForQuote = `Call ${site.phone} for a FREE quote`;

export const pages: Record<string, readonly [title: string, description: string]> = {
  '/': ['Home Remodeling in Oklahoma County, OK | Frame and Finish Home Remodeling', `${callForQuote} on kitchen, bathroom, or basement remodeling in Oklahoma County, OK. Tell the Frame & Finish team about your project.`],
  '/about': [`About Us | ${titleBrand}`, `Call ${site.phone} to reach Frame & Finish, serving Oklahoma County homeowners since 2012 with kitchen, bathroom, and basement remodeling.`],
  '/contact': [`Contact Us | ${titleBrand}`, `Call ${site.phone} or email ${site.email} to reach ${site.businessName} about your remodeling project.`],
  [serviceAreaPath]: [`Service Areas | ${titleBrand}`, `See where Frame & Finish remodels kitchens, bathrooms, and basements. Explore the Oklahoma County, OK, service area map or check your ZIP code.`],
  '/privacy': [`Privacy Policy | ${titleBrand}`, `How ${site.businessName} handles inquiries and website usage information.`],
  '/terms': [`Terms and Conditions | ${titleBrand}`, 'Terms for using the Frame & Finish website, requesting an estimate, and coordinating remodeling projects.'],
  '/404': [`Page Not Found | ${titleBrand}`, `Return to ${site.businessName}.`],
  ...Object.fromEntries(serviceRoutes.map(service => [service.href, [`${service.pageTitle} | ${titleBrand}`, `${callForQuote}. ${service.metaDescription}`] as const])),
  ...Object.fromEntries(communityRoutes.map(community => [community.href, [
    `Home Remodeling in ${community.label} | ${titleBrand}`,
    `${callForQuote} on kitchen, bathroom, or basement remodeling in ${community.label}. Tell the Frame & Finish team about your project.`,
  ] as const])),
};
