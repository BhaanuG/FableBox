import React, { useMemo, useState } from 'react';
import { series, findMovie } from '../data/movies';
import HeroBanner from '../components/movie/HeroBanner';
import MovieGrid from '../components/movie/MovieGrid';
import GenreFilter from '../components/movie/GenreFilter';
import EmptyState from '../components/common/EmptyState';
export default function SeriesPage() { const [genre,setGenre]=useState('All'); const genres=[...new Set(series.flatMap(item=>item.genres))].sort(); const items=useMemo(()=>series.filter(item=>genre==='All'||item.genres.includes(genre)),[genre]); return <><HeroBanner item={findMovie('severance')}/><main className="page-shell series-shell"><div className="page-heading"><div className="eyebrow">THE BINGEO COLLECTION</div><h1>Stories in chapters.</h1><p>Worlds that reward a little more of your time.</p></div><div className="catalog-toolbar"><GenreFilter genres={genres} value={genre} onChange={setGenre}/></div><div className="result-count">{items.length} SERIES</div>{items.length?<MovieGrid items={items}/>:<EmptyState title="No series in this collection"/>}</main></>; }
