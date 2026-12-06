import type { Tables } from '~/api/supabase/database.types';

export type Site = Pick<Tables<'sites'>, 'id' | 'name' | 'lat' | 'lng'>;

export type Origin = { name: string; lat: number; lng: number };
export type StatusFilter =
  'all' | 'not_surveyed' | 'resurvey_due' | 'up_to_date';
export type SortOrder = 'nearest' | 'name';
export type FilterOption<T extends string> = { value: T; label: string };

export const STATUS_OPTIONS: FilterOption<StatusFilter>[] = [
  { value: 'all', label: 'All trails' },
  { value: 'not_surveyed', label: 'Not surveyed' },
  { value: 'resurvey_due', label: 'Resurvey due' },
  { value: 'up_to_date', label: 'Up to date' },
];

export const SORT_OPTIONS: FilterOption<SortOrder>[] = [
  { value: 'nearest', label: 'Nearest' },
  { value: 'name', label: 'Name' },
];

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export function searchSites(sites: Site[], query: string): Site[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return sites;
  return sites.filter(site => site.name.toLowerCase().includes(needle));
}

type Filters = {
  query: string;
  status: StatusFilter;
  sort: SortOrder;
  origin: Origin | null;
  surveyedIds: Set<string>;
};

export function filterSites(sites: Site[], filters: Filters): Site[] {
  const { query, status, sort, origin, surveyedIds } = filters;

  const matches = searchSites(sites, query).filter(site => {
    const surveyed = surveyedIds.has(site.id);
    if (status === 'not_surveyed') return !surveyed;
    if (status === 'resurvey_due' || status === 'up_to_date') return surveyed;
    return true;
  });

  if (sort === 'name')
    return [...matches].sort((a, b) => a.name.localeCompare(b.name));
  if (!origin) return matches;
  return [...matches].sort(
    (a, b) =>
      distanceKm(origin.lat, origin.lng, a.lat, a.lng) -
      distanceKm(origin.lat, origin.lng, b.lat, b.lng),
  );
}
