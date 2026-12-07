import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { findMovie, catalog } from '../data/movies';
import MovieDetails from '../components/movie/MovieDetails';
import MovieCarousel from '../components/movie/MovieCarousel';
import EmptyState from '../components/common/EmptyState';
export default function DetailsPage() { const {id}=useParams(), item=findMovie(id); if(!item)return <main className="page-shell"><EmptyState title="We Couldn't Find That Title"/><Link className="button button-outline" to="/Movies">Explore Movies</Link></main>; const similar=catalog.filter(candidate=>candidate.id!==item.id&&candidate.type===item.type&&candidate.genres.some(genre=>item.genres.includes(genre))).sort((a,b)=>Number(b.genres.filter(genre=>item.genres.includes(genre)).length)-Number(a.genres.filter(genre=>item.genres.includes(genre)).length)||Number(b.rating)-Number(a.rating)).slice(0,8); return <><MovieDetails item={item}/>{similar.length>0&&<div className="home-content related-stories"><MovieCarousel title="If This One Stayed With You" items={similar} artwork="backdrop"/></div>}</>; }
