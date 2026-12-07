import React from 'react';
import MovieCard from './MovieCard';
export default function MovieGrid({items}) { return <div className="movie-grid">{items.map(item=><MovieCard key={item.id} item={item}/>)}</div>; }
