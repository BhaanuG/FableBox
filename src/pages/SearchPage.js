import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { catalog } from '../data/movies';
import SearchBar from '../components/common/SearchBar';
import MovieGrid from '../components/movie/MovieGrid';
import EmptyState from '../components/common/EmptyState';
export default function SearchPage() { const [params,setParams]=useSearchParams(),[query,setQuery]=useState(params.get('q')||''); const results=useMemo(()=>query?catalog.filter(item=>`${item.title} ${item.description} ${item.genres.join(' ')} ${item.cast.join(' ')}`.toLowerCase().includes(query.toLowerCase())):[],[query]); const update=value=>{setQuery(value);setParams(value?{q:value.toLowerCase()}:{})}; return <main className="page-shell search-page"><div className="page-heading"><div className="eyebrow">Find your next story</div><h1>What are you in the mood for?</h1></div><div className="large-search"><SearchBar value={query} onChange={update} placeholder="Search titles, cast, genres..."/></div>{query?<><div className="result-count">{results.length} results for “{query}”</div>{results.length?<MovieGrid items={results}/>:<EmptyState title="No stories found" text="Try a different title, person or genre." search/>}</>:<EmptyState title="A good story is close" text="Search films, series, people or genres." search/>}</main>; }
