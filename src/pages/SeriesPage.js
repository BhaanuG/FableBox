import React, { useMemo, useState } from 'react';
import { series, findMovie } from '../data/movies';
import MovieGrid from '../components/movie/MovieGrid';
import GenreFilter from '../components/movie/GenreFilter';
import EmptyState from '../components/common/EmptyState';
import SearchBar from '../components/common/SearchBar';

export default function SeriesPage() {
  const [genre, setGenre] = useState('All');
  const [language, setLanguage] = useState('All');
  const [query, setQuery] = useState('');
  const genres = [...new Set(series.flatMap(item => item.genres))].sort();
  const languages = [...new Set(series.map(item => item.language))].sort();
  const items = useMemo(() => series.filter(item =>
    (genre === 'All' || item.genres.includes(genre)) &&
    (language === 'All' || item.language === language) &&
    `${item.title} ${item.description} ${item.cast.join(' ')} ${item.director || ''} ${item.genres.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())
  ), [genre, language, query]);

  return <>
    <main className="page-shell series-shell catalog-page">
      <header className="series-feature-intro" style={{ '--series-image': `url(${findMovie('severance').backdrop})` }}><div><div className="eyebrow">The Bingeo Series Collection</div><h1>Stories In Chapters</h1><p>Character-led worlds with room to deepen, shift and surprise over time.</p></div><figure><img src={findMovie('severance').poster} alt="Severance poster" width="500" height="750" loading="eager" onError={event => { event.currentTarget.hidden = true; }}/></figure></header>
      <section className="catalog-controls catalog-controls-series" aria-label="Filter series"><SearchBar value={query} onChange={setQuery} placeholder="Search titles, cast, director or genre"/><div className="catalog-selects"><GenreFilter label="Genre" genres={genres} value={genre} onChange={setGenre}/><GenreFilter label="Language" genres={languages} value={language} onChange={setLanguage}/></div></section>
      <div className="catalog-results-heading"><p aria-live="polite">{items.length} Series{genre !== 'All' ? ` · ${genre}` : ''}{language !== 'All' ? ` · ${language}` : ''}</p></div>
      {items.length ? <MovieGrid items={items}/> : <EmptyState title="No Series Match Yet" text="Try another search or genre." search/>}
    </main>
  </>;
}
