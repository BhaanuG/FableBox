import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { catalog } from '../data/movies';
import SearchBar from '../components/common/SearchBar';
import MovieGrid from '../components/movie/MovieGrid';
import EmptyState from '../components/common/EmptyState';
export default function SearchPage() { const [params,setParams]=useSearchParams(),[query,setQuery]=useState(params.get('q')||''); const results=useMemo(()=>query?catalog.filter(item=>`${item.title} ${item.description} ${item.genres.join(' ')} ${item.cast.join(' ')} ${item.language}`.toLowerCase().includes(query.toLowerCase())):[],[query]); const update=value=>{setQuery(value);setParams(value?{q:value.toLowerCase()}:{})}; return <main className="page-shell search-page"><div className="page-heading"><div className="eyebrow">Search The Collection</div><h1>Find A Story</h1></div><div className="large-search"><SearchBar value={query} onChange={update} placeholder="Titles, Cast, Genres, Languages"/></div>{query?<><div className="result-count">{results.length} Results For “{query}”</div>{results.length?<MovieGrid items={results}/>:<EmptyState title="No Stories Found" text="Try a different title, person or genre." search/>}</>:<EmptyState title="Search The Catalog" text="Find films, series, people or genres." search/>}</main>; }
