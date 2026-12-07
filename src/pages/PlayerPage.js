import React from 'react';
import { useParams, Link, useLocation, Navigate } from 'react-router-dom';
import { findMovieByRouteSegment, watchPath } from '../utils/mediaRoutes';
import VideoPlayer from '../components/player/VideoPlayer';
import EmptyState from '../components/common/EmptyState';
export default function PlayerPage() { const {id}=useParams(),location=useLocation(),item=findMovieByRouteSegment(id); if(!item)return <main className="page-shell"><EmptyState title="This Title Isn't Available"/><Link to="/Movies" className="button button-outline">Back To Movies</Link></main>; const canonical=watchPath(item); return location.pathname!==canonical?<Navigate to={canonical} replace/>:<VideoPlayer item={item}/>; }
