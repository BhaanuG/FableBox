import { allTitles, heroTitle } from '../data/catalog'

const mediaCatalog = [heroTitle, ...allTitles]

export function titleToSlug(title) {
  return title
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join('-')
}

export function getMediaBySlug(slug) {
  return mediaCatalog.find((item) => titleToSlug(item.title).toLowerCase() === slug.toLowerCase())
}

export function mediaDetailsPath(item) {
  return `/Movie/${titleToSlug(item.title)}`
}

export function mediaWatchPath(item) {
  return `/Watch/${titleToSlug(item.title)}`
}
