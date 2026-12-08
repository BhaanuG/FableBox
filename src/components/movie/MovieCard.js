import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, Play } from 'lucide-react';
import { useMyList } from '../../context/ListContext';
import { detailsPath } from '../../utils/mediaRoutes';
export default function MovieCard({ item, progress, artwork = 'poster' }) {
  const list = useMyList(); const saved = list.has(item.id);
  const wideArtwork = artwork === 'backdrop';
  return <article className={`movie-card${wideArtwork ? ' movie-card-wide' : ''}`}>
    <Link className="poster-link" to={detailsPath(item)}>
      <img className="poster-image" src={wideArtwork ? item.backdrop : item.poster} onError={event => { const image = event.currentTarget; const fallback = wideArtwork ? item.poster : item.backdrop; if (fallback && !image.dataset.fallbackTried) { image.dataset.fallbackTried = 'true'; image.src = fallback; } else { image.hidden = true; image.closest('.poster-link')?.classList.add('artwork-missing'); } }} alt={`${item.title} ${wideArtwork ? 'Film Artwork' : 'Poster'}`} width={wideArtwork ? '640' : '300'} height={wideArtwork ? '360' : '450'} loading="lazy" decoding="async"/>
      <span className="poster-overlay"><span className="poster-play"><Play size={17} fill="currentColor"/></span></span>
    </Link>
    <button className={`save-button ${saved?'saved':''}`} aria-label={saved?'Remove From My List':'Add To My List'} onClick={()=>list.toggle(item.id)}>{saved?<Check size={15}/>:<Plus size={15}/>}</button>
    {progress!==undefined&&<div className="progress-track"><span style={{width:`${progress}%`}}/></div>}
    <Link to={detailsPath(item)} className="card-copy"><div className="card-title">{item.title}</div><div className="card-meta">{item.releaseYear}<span>·</span>{item.genres[0]}<span className="rating-mini">★ {item.rating}</span></div>{wideArtwork&&<p className="card-description">{item.description}</p>}</Link>
  </article>;
}
