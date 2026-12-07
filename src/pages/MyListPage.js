import React from 'react';
import { useMyList } from '../context/ListContext';
import { findMovie } from '../data/movies';
import MovieGrid from '../components/movie/MovieGrid';
import EmptyState from '../components/common/EmptyState';
export default function MyListPage() { const {saved}=useMyList(), items=saved.map(findMovie).filter(Boolean); return <main className="page-shell"><div className="page-heading"><div className="eyebrow">Your Bingeo Collection</div><h1>Saved For Later</h1><p>Your personal shelf of stories to return to.</p></div>{items.length?<MovieGrid items={items}/>:<EmptyState title="Your List Is Taking Shape" text="Save a film or series and it will be waiting here."/>}</main>; }
