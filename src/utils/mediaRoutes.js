export function titleToSlug(title) {
  return title
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join('-')
}

export function getMediaBySlug(slug, titles) {
  const id = Number(slug.match(/^(\d+)-/)?.[1]);
  return titles.find((item) => id ? item.id === id : titleToSlug(item.title).toLowerCase() === slug.toLowerCase())
}

export function mediaDetailsPath(item) {
  return `/Movie/${item.id}-${titleToSlug(item.title)}`
}

export function mediaWatchPath(item, episode) {
  const path = `/Play/${item.id}-${titleToSlug(item.title)}`
  return episode ? `${path}?season=${episode.season}&episode=${episode.number}` : path
}
