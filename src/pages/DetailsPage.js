import React from 'react';
import { useParams, Link, useLocation, Navigate } from 'react-router-dom';
import { catalog } from '../data/movies';
import { detailsPath, findMovieByRouteSegment } from '../utils/mediaRoutes';
import MovieDetails from '../components/movie/MovieDetails';
import MovieCarousel from '../components/movie/MovieCarousel';
import EmptyState from '../components/common/EmptyState';
export default function DetailsPage() { const {id}=useParams(), location=useLocation(), item=findMovieByRouteSegment(id); if(!item)return <main className="page-shell"><EmptyState title="We Couldn't Find That Title"/><Link className="button button-outline" to="/Movies">Explore Movies</Link></main>; const canonical=detailsPath(item); if(location.pathname!==canonical)return <Navigate to={canonical} replace/>; const similar=catalog.filter(candidate=>candidate.id!==item.id&&candidate.type===item.type&&candidate.genres.some(genre=>item.genres.includes(genre))).sort((a,b)=>Number(b.genres.filter(genre=>item.genres.includes(genre)).length)-Number(a.genres.filter(genre=>item.genres.includes(genre)).length)||Number(b.rating)-Number(a.rating)).slice(0,8); return <><MovieDetails item={item}/>{similar.length>0&&<div className="home-content related-stories"><MovieCarousel title="If This One Stayed With You" items={similar} artwork="backdrop"/></div>}</>; }
