import React, { useMemo, useState } from 'react';
import { useMyList } from '../context/ListContext';
import { catalog, findMovie } from '../data/movies';
import MovieGrid from '../components/movie/MovieGrid';
import MovieCard from '../components/movie/MovieCard';
import EmptyState from '../components/common/EmptyState';

export default function MyListPage() {
  const { saved } = useMyList();
  const [sort, setSort] = useState('Recently Saved');
  const [type, setType] = useState('All');
  const savedItems = saved.map((id, index) => ({ item: findMovie(id), index })).filter(entry => entry.item);
  const items = useMemo(() => savedItems.filter(({ item }) => type === 'All' || item.type === type.toLocaleLowerCase())
    .sort((a, b) => sort === 'Title' ? a.item.title.localeCompare(b.item.title) : sort === 'Release Year' ? b.item.releaseYear - a.item.releaseYear : a.index - b.index)
    .map(entry => entry.item), [saved, sort, type]);

  return <main className="page-shell personal-library">
    <header className="catalog-intro"><div><div className="eyebrow">Your Bingeo Collection</div><h1>Keep These Close</h1></div><p>A personal shelf for something you want to watch, revisit or share.</p></header>
    {savedItems.length > 0 && <div className="library-toolbar"><p>{items.length} saved {items.length === 1 ? 'title' : 'titles'}</p><div><label className="select-filter"><span>Show</span><select value={type} onChange={event => setType(event.target.value)}><option value="All">Films & Series</option><option value="movie">Films</option><option value="series">Series</option></select></label><label className="select-filter"><span>Sort</span><select value={sort} onChange={event => setSort(event.target.value)}><option>Recently Saved</option><option>Title</option><option>Release Year</option></select></label></div></div>}
    {items.length ? <MovieGrid items={items}/> : savedItems.length ? <EmptyState title="No Titles In This View" text="Change the type filter to see more of your saved collection."/> : <EmptyState title="Your Shelf Is Waiting" text="Save a film or series to keep it close for later."/>}
  </main>;
}
