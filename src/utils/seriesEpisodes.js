export function normalizeSeriesEpisodes(episodes = []) {
  const unique = new Map();
  for (const episode of Array.isArray(episodes) ? episodes : []) {
    const season = Number(episode?.season);
    const number = Number(episode?.number);
    if (!Number.isInteger(season) || season < 1 || !Number.isInteger(number) || number < 1) continue;
    const key = `${season}:${number}`;
    if (!unique.has(key)) unique.set(key, { ...episode, season, number });
  }
  return [...unique.values()].sort((a, b) => a.season - b.season || a.number - b.number);
}
