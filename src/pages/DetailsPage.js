import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { findMovie, movies } from '../data/movies';
import MovieDetails from '../components/movie/MovieDetails';
import MovieCarousel from '../components/movie/MovieCarousel';
import EmptyState from '../components/common/EmptyState';
export default function DetailsPage() { const {id}=useParams(), item=findMovie(id); if(!item)return <main className="page-shell"><EmptyState title="We Couldn't Find That Title"/><Link className="button button-outline" to="/Movies">Explore Movies</Link></main>; const similar=movies.filter(candidate=>candidate.id!==item.id&&candidate.genres.some(genre=>item.genres.includes(genre))).slice(0,10); return <><MovieDetails item={item}/><div className="home-content"><MovieCarousel title="If This Stayed With You" items={similar}/></div></>; }
