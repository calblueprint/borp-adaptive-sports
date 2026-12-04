// Answer choices for the survey, using accessca.org's own values so answers can
// be sent to the website as-is.
//
// Lists with ids come from GET https://accessca.org/wp-json/borp/v1/lookups
// (checked Dec 3, 2026). If BORP adds or renames an option on the website,
// update it here too. The website rejects ids it doesn't know.

export type Option = { readonly id: number; readonly label: string };

// Codes the website uses for yes/no style questions. 0 means "N/A or unknown".
export const YES_NO: readonly Option[] = [
  { id: 1, label: 'Yes' },
  { id: -1, label: 'No' },
  { id: 0, label: 'N/A or not sure' },
];

export const PARKING_ACCESS: readonly Option[] = [
  { id: 1, label: 'Yes' },
  { id: 2, label: 'Limited' },
  { id: 3, label: 'Partial' },
  { id: -1, label: 'No' },
  { id: 0, label: 'N/A or not sure' },
];

export const PICNIC_ACCESS: readonly Option[] = [
  { id: 1, label: 'Yes' },
  { id: 2, label: 'Limited' },
  { id: -1, label: 'No' },
  { id: 0, label: 'N/A or not sure' },
];

export const RESTROOM_ACCESS: readonly Option[] = [
  { id: 1, label: 'Yes' },
  { id: 2, label: 'Limited' },
  { id: -1, label: 'No' },
  { id: 0, label: 'N/A or not sure' },
];

export const REGIONS: readonly Option[] = [
  { id: 2, label: 'North Coast' },
  { id: 6, label: 'Shasta Cascade' },
  { id: 10, label: 'Sacramento Valley' },
  { id: 1, label: 'SF Bay Area' },
  { id: 9, label: 'South Bay' },
  { id: 3, label: 'Gold Country' },
  { id: 7, label: 'Monterey/Santa Cruz' },
  { id: 4, label: 'Central Valley' },
  { id: 12, label: 'Central Coast' },
  { id: 5, label: 'High Sierra' },
  { id: 13, label: 'Southern Coast' },
  { id: 11, label: 'Other' },
];

export const SITE_TYPES: readonly Option[] = [
  { id: 1, label: 'Trail' },
  { id: 2, label: 'Park' },
  { id: 3, label: 'Beach' },
  { id: 4, label: 'Historic Site' },
  { id: 5, label: 'Hostel' },
  { id: 6, label: 'Visitor Center' },
  { id: 7, label: 'Scenic Viewpoint' },
  { id: 8, label: 'Campground' },
  { id: 9, label: 'Lighthouse' },
  { id: 10, label: 'Museum' },
  { id: 11, label: 'Garden' },
];

export const ACTIVITIES: readonly Option[] = [
  { id: 1, label: 'Hiking' },
  { id: 2, label: 'Bicycling' },
  { id: 3, label: 'Swimming' },
  { id: 4, label: 'Camping' },
  { id: 5, label: 'Boating' },
  { id: 6, label: 'Fishing' },
  { id: 7, label: 'Picnic' },
  { id: 12, label: 'Wildlife viewing' },
  { id: 14, label: 'Family-friendly' },
  { id: 15, label: 'Docent-led tours' },
];

export const FACILITIES: readonly Option[] = [
  { id: 2, label: 'Accessible Restrooms' },
  { id: 5, label: 'Visitor center' },
  { id: 6, label: 'Playground' },
  { id: 7, label: 'Roll In Shower' },
  { id: 8, label: 'Fishing pier' },
  { id: 9, label: 'Picnic' },
  { id: 10, label: 'Food' },
  { id: 12, label: 'Benches' },
  { id: 13, label: 'Accessible Boat Launch' },
];

export const DOG_POLICIES: readonly Option[] = [
  { id: 1, label: 'On leash' },
  { id: 2, label: 'Off leash' },
  { id: 4, label: 'In restricted areas' },
  { id: 3, label: 'Not allowed, but service animals OK' },
  { id: 5, label: 'Not allowed, including service animals' },
];

export const PARKING_SURFACES: readonly Option[] = [
  { id: 1, label: 'Hard' },
  { id: 2, label: 'Firm' },
  { id: 3, label: 'Moderately firm' },
  { id: 4, label: 'Soft' },
  { id: 5, label: 'Very soft' },
];

export const RESTROOM_TYPES: readonly Option[] = [
  { id: 3, label: 'All-Gender' },
  { id: 7, label: 'Gender-specific' },
  { id: 5, label: 'Porta-potty' },
  { id: 6, label: 'Vault toilet' },
];

export const RESTROOM_FEATURES: readonly Option[] = [
  { id: 1, label: 'Entry door at least 32" wide' },
  { id: 2, label: 'Stall door at least 32" wide' },
  { id: 3, label: '5 ft x 5 ft turnaround space' },
  { id: 4, label: 'Grab bars' },
  { id: 5, label: 'Lateral transfer space' },
  { id: 6, label: 'Toilet height 17–19"' },
  { id: 7, label: 'Roll-under sink' },
  { id: 8, label: 'Closed-fist faucet' },
];

export const TRAIL_LENGTHS: readonly Option[] = [
  { id: 5, label: 'Less than 0.5 mile' },
  { id: 1, label: 'Under 1 mile' },
  { id: 2, label: '1–2 total miles' },
  { id: 3, label: '2–4 total miles' },
  { id: 4, label: 'Over 4 total miles' },
];

export const TRAIL_WIDTHS: readonly Option[] = [
  { id: 1, label: '4 ft and above' },
  { id: 2, label: '30 in to 4 ft' },
  { id: 3, label: 'Less than 30 in' },
];

export const TRAIL_GRADES: readonly Option[] = [
  { id: 10, label: 'Level' },
  { id: 20, label: 'Gentle' },
  { id: 30, label: 'Mostly gentle' },
  { id: 40, label: 'Steep' },
  { id: 50, label: 'Very steep' },
];

export const TRAIL_TERRAINS: readonly Option[] = [
  { id: 1, label: 'Hard' },
  { id: 2, label: 'Firm' },
  { id: 3, label: 'Moderately firm' },
  { id: 4, label: 'Soft' },
  { id: 5, label: 'Very soft' },
];
