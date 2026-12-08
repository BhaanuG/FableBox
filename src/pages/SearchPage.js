import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { catalog } from '../data/movies';
import SearchBar from '../components/common/SearchBar';
import MovieGrid from '../components/movie/MovieGrid';
import EmptyState from '../components/common/EmptyState';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const searchParam = params.get('q') || '';
  const [query, setQuery] = useState(searchParam);
  useEffect(() => setQuery(searchParam), [searchParam]);
  const normalized = query.trim().toLocaleLowerCase();
  const results = useMemo(() => normalized ? catalog.filter(item =>
    `${item.title} ${item.description} ${item.genres.join(' ')} ${item.cast.join(' ')} ${item.director || ''} ${item.language} ${item.releaseYear}`.toLocaleLowerCase().includes(normalized)
  ) : [], [normalized]);
  const update = value => { setQuery(value); setParams(value.trim() ? { q: value } : {}); };
  const people = useMemo(() => normalized ? [...new Set(catalog.flatMap(item => [...item.cast, item.director].filter(Boolean)).filter(name => name.toLocaleLowerCase().includes(normalized)))].slice(0, 8) : [], [normalized]);

  return <main className="page-shell search-page search-experience">
    <header className="search-intro"><div className="eyebrow">Search The Collection</div><h1>Who Or What Are You In The Mood For?</h1><p>Search films, series, performers, genres and languages.</p></header>
    <div className="large-search"><SearchBar value={query} onChange={update} placeholder="Try an actor, a genre or a title"/></div>
    {normalized ? <>
      {people.length > 0 && <section className="search-people"><div className="eyebrow">People In The Collection</div><div>{people.map(person => <Link key={person} to={`/Search?q=${encodeURIComponent(person)}`}>{person}</Link>)}</div></section>}
      <div className="catalog-results-heading"><p aria-live="polite">{results.length} {results.length === 1 ? 'Story' : 'Stories'} matching “{query.trim()}”</p></div>
      {results.length ? <MovieGrid items={results}/> : <EmptyState title="No Stories Found" text="Search another performer, genre, language or title." search/>}
    </> : <section className="search-start"><div><div className="eyebrow">A Few Places To Begin</div><p>Explore a genre or language across the whole collection.</p></div><div className="search-shortcuts">{['Drama','Sci-Fi','Comedy','Thriller','Korean','Japanese','Hindi','Documentary'].map(term=><button key={term} onClick={()=>update(term)}>{term}</button>)}</div></section>}
  </main>;
}
