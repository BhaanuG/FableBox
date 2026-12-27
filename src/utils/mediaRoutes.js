import { getOfflineDownload, offlineKey, openOfflineMedia } from "./offlineDownloads.js";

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
  return `/${item.type === 'Series' ? 'Series' : 'Movie'}/${item.id}-${titleToSlug(item.title)}`
}

export function mediaOverviewPath(item) {
  return `/${item.type === 'Series' ? 'Series' : 'Movie'}/Over-View/${item.id}-${titleToSlug(item.title)}`
}

export function mediaWatchPath(item, code) {
  const title = titleToSlug(item.title)
  const episode = item.episode || (item.type === 'Series' ? item.episodes?.[0] : null)
  return item.type === 'Series' && episode
    ? `/Series/Play/${title}/S${episode.season}-E${episode.number}/${titleToSlug(episode.title)}/${code}`
    : item.type === 'Movie' ? `/Movie/Play/${title}/${code}` : `/Play/${title}/${code}`
}

export function continueWatchingTitles(titles, progress) {
  return titles
    .filter((item) => progress[item.id]?.percent > 0 || (item.type === 'Series' && progress[item.id]?.episodeKey))
    .sort((a, b) => (progress[b.id]?.updatedAt || 0) - (progress[a.id]?.updatedAt || 0))
    .map((item) => {
      const episode = item.episodes?.find((entry) => `${entry.season}:${entry.number}` === progress[item.id].episodeKey)
      return episode ? { ...item, episode } : item
    })
}

export async function startWatch(item, navigate, from, showToast, ownerId) {
  const returnPath = mediaOverviewPath(item);
  if (item.localPlaybackSource && ownerId && item.ownerId === ownerId) {
    navigate(mediaWatchPath(item, "offline"), { state: { from: returnPath, offline: item } });
    return;
  }
  const episode = item.episode || (item.type === "Series" ? item.episodes?.[0] : null);
  try {
    const saved = await getOfflineDownload(offlineKey(item.id, episode, ownerId), ownerId);
    if (saved?.status === "ready") {
      const localPlaybackSource = await openOfflineMedia(saved, ownerId);
      const offlineItem = { ...item, ownerId, episode, localPlaybackSource };
      navigate(mediaWatchPath(offlineItem, "offline"), { state: { from: returnPath, offline: { ...saved, ...offlineItem } } });
      return;
    }
  } catch { /* Fall through to online playback if the device copy is unavailable. */ }
  try {
    const response = await fetch('/api/watch-tickets', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, ...(item.episode ? { episode: { season: item.episode.season, number: item.episode.number } } : {}) }),
    })
    if (!response.ok) throw new Error('Could not start playback.')
    const playback = await response.json()
    navigate(mediaWatchPath({ ...item, episode: playback.episode || item.episode }, playback.code), { state: { from: returnPath, playback: playback.videoSrc ? playback : undefined } })
  } catch {
    showToast('Could not start playback. Try again.')
  }
}
