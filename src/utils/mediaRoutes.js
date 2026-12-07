import { catalog } from '../data/movies';

export function titleSlug(title = '') {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
    .split('-')
    .map(part => part ? part[0].toLocaleUpperCase() + part.slice(1) : '')
    .join('-');
}

export function findMovieByRouteSegment(segment = '') {
  let decoded = segment;
  try { decoded = decodeURIComponent(segment); } catch {}
  const normalized = decoded.toLocaleLowerCase();
  return catalog.find(item => item.id.toLocaleLowerCase() === normalized || titleSlug(item.title).toLocaleLowerCase() === normalized);
}

export function detailsPath(item) {
  if (!item) return '/Movies';
  return `/${item.type === 'series' ? 'Series' : 'Movie'}/${titleSlug(item.title)}`;
}

export function watchPath(item) {
  if (!item) return '/Movies';
  return `/Watch/${titleSlug(item.title)}`;
}
