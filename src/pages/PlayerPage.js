import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { findMovie } from '../data/movies';
import VideoPlayer from '../components/player/VideoPlayer';
import EmptyState from '../components/common/EmptyState';
export default function PlayerPage() { const {id}=useParams(),item=findMovie(id); return item?<VideoPlayer item={item}/>:<main className="page-shell"><EmptyState title="This Title Isn't Available"/><Link to="/Movies" className="button button-outline">Back To Movies</Link></main>; }
