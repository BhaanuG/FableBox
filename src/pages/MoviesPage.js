import React, { useMemo, useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { movies } from '../data/movies';
import SearchBar from '../components/common/SearchBar';
import EmptyState from '../components/common/EmptyState';
import MovieGrid from '../components/movie/MovieGrid';
import GenreFilter from '../components/movie/GenreFilter';
import MovieCard from '../components/movie/MovieCard';

export default function MoviesPage() {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const [language, setLanguage] = useState('All');
  const [sort, setSort] = useState('Featured');
  const [view, setView] = useState('poster');
  const genres = [...new Set(movies.flatMap(item => item.genres))].sort();
  const languages = [...new Set(movies.map(item => item.language))].sort();
  const filtered = useMemo(() => movies.filter(item =>
    (genre === 'All' || item.genres.includes(genre)) &&
    (language === 'All' || item.language === language) &&
    `${item.title} ${item.description} ${item.genres.join(' ')} ${item.cast.join(' ')} ${item.director || ''} ${item.language}`.toLowerCase().includes(query.trim().toLowerCase())
  ).sort((a, b) => sort === 'Top Rated' ? Number(b.rating) - Number(a.rating) : sort === 'Newest' ? b.releaseYear - a.releaseYear : sort === 'Oldest' ? a.releaseYear - b.releaseYear : a.title.localeCompare(b.title)), [genre, language, query, sort]);
  const reset = () => { setQuery(''); setGenre('All'); setLanguage('All'); setSort('Featured'); };

  return <main className="page-shell catalog-page">
    <header className="catalog-intro">
      <div><div className="eyebrow">The Bingeo Film Collection</div><h1>Films Worth Your Time</h1></div>
      <p>Search by title, performer, language or feeling. Narrow the collection until something finds you.</p>
    </header>
    <section className="catalog-controls" aria-label="Filter films">
      <SearchBar value={query} onChange={setQuery} placeholder="Search titles, cast, genres, languages"/>
      <div className="catalog-selects"><GenreFilter genres={genres} value={genre} onChange={setGenre}/><GenreFilter label="Language" genres={languages} value={language} onChange={setLanguage}/>
        <label className="select-filter"><span>Sort</span><select value={sort} onChange={event => setSort(event.target.value)}><option>Featured</option><option>Top Rated</option><option>Newest</option><option>Oldest</option></select></label>
      </div>
    </section>
    <div className="catalog-results-heading"><p aria-live="polite">{filtered.length} {filtered.length === 1 ? 'Film' : 'Films'}{genre !== 'All' ? ` · ${genre}` : ''}{language !== 'All' ? ` · ${language}` : ''}</p>
      <div className="catalog-view-toggle" role="group" aria-label="Artwork layout"><button className={view === 'poster' ? 'active' : ''} aria-label="Poster layout" aria-pressed={view === 'poster'} onClick={() => setView('poster')}><LayoutGrid size={17}/></button><button className={view === 'wide' ? 'active' : ''} aria-label="Wide artwork layout" aria-pressed={view === 'wide'} onClick={() => setView('wide')}><List size={18}/></button></div>
    </div>
    {filtered.length ? view === 'poster' ? <MovieGrid items={filtered}/> : <div className="catalog-wide-list">{filtered.map(item => <MovieCard key={item.id} item={item} artwork="backdrop"/>)}</div> : <EmptyState title="No Films Match Yet" text="Try a different search or clear one of the filters." actionLabel="Clear Filters" onAction={reset} search/>}
  </main>;
}
