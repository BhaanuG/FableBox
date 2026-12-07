import React, { useMemo, useState } from 'react';
import { series, findMovie } from '../data/movies';
import MovieGrid from '../components/movie/MovieGrid';
import GenreFilter from '../components/movie/GenreFilter';
import EmptyState from '../components/common/EmptyState';
import SearchBar from '../components/common/SearchBar';

export default function SeriesPage() {
  const [genre, setGenre] = useState('All');
  const [query, setQuery] = useState('');
  const genres = [...new Set(series.flatMap(item => item.genres))].sort();
  const items = useMemo(() => series.filter(item =>
    (genre === 'All' || item.genres.includes(genre)) &&
    `${item.title} ${item.description} ${item.cast.join(' ')} ${item.genres.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())
  ), [genre, query]);

  return <>
    <main className="page-shell series-shell catalog-page">
      <header className="series-feature-intro" style={{ '--series-image': `url(${findMovie('severance').backdrop})` }}><div><div className="eyebrow">The Bingeo Series Collection</div><h1>Stories In Chapters</h1><p>Character-led worlds with room to deepen, shift and surprise over time.</p></div><figure><img src={findMovie('severance').poster} alt="Severance poster" width="500" height="750" loading="eager"/></figure></header>
      <section className="catalog-controls catalog-controls-series" aria-label="Filter series"><SearchBar value={query} onChange={setQuery} placeholder="Search titles, cast or genres"/><GenreFilter genres={genres} value={genre} onChange={setGenre}/></section>
      <div className="catalog-results-heading"><p aria-live="polite">{items.length} {items.length === 1 ? 'Series' : 'Series'}{genre !== 'All' ? ` · ${genre}` : ''}</p></div>
      {items.length ? <MovieGrid items={items}/> : <EmptyState title="No Series Match Yet" text="Try another search or genre." search/>}
    </main>
  </>;
}
