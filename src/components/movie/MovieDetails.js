import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Plus, Play, Star } from 'lucide-react';
import { useMyList } from '../../context/ListContext';
import { watchPath } from '../../utils/mediaRoutes';

export default function MovieDetails({ item }) {
  const list = useMyList();
  const navigate = useNavigate();
  const saved = list.has(item.id);
  const kind = item.type === 'series' ? 'Series' : 'Film';

  return <>
    <section className="details-hero">
      <figure className={`details-still${item.backdropIsPoster ? ' details-still-poster' : ''}`}><img src={item.backdrop} alt={`${item.title} ${item.backdropIsPoster ? 'poster artwork' : 'scene'}`} loading="eager" decoding="async" onError={event => { event.currentTarget.hidden = true; event.currentTarget.closest('figure')?.setAttribute('hidden',''); }}/></figure>
      <div className="details-content">
        <figure className="details-art"><img src={item.poster} alt={`${item.title} poster`} className="details-poster" width="500" height="750" loading="eager" decoding="async" onError={event => { const image = event.currentTarget; if(item.backdrop && !image.dataset.fallbackTried) { image.dataset.fallbackTried = 'true'; image.src = item.backdrop; } else { image.hidden = true; image.closest('figure')?.setAttribute('hidden',''); } }}/></figure>
        <div className="details-copy">
          <h1>{item.title}</h1>
          <div className="details-meta"><span>{item.releaseYear}</span><span>{item.duration}</span><span>{item.language}</span><span className="details-rating"><Star size={14} fill="currentColor"/> {item.rating} <small>Collection rating</small></span></div>
          <p className="details-description">{item.description}</p>
          <div className="details-genres">{item.genres.map(genre => <button key={genre} onClick={() => navigate(`/Search?q=${encodeURIComponent(genre)}`)}>{genre}</button>)}</div>
          <div className="hero-actions"><Link className="button button-light" to={watchPath(item)}><Play size={16} fill="currentColor"/> Play Now</Link><button className="button button-outline" aria-pressed={saved} onClick={() => list.toggle(item.id)}>{saved ? <Check size={17}/> : <Plus size={17}/>} {saved ? 'In My List' : 'Add To My List'}</button></div>
          <section className="details-information" aria-label="Film information"><div><span>Directed By</span><p><button className="credit-search" onClick={() => navigate(`/Search?q=${encodeURIComponent(item.director)}`)}>{item.director}</button></p></div><div><span>Featuring</span><p>{item.cast.map((person, index) => <React.Fragment key={person}><button className="credit-search" onClick={() => navigate(`/Search?q=${encodeURIComponent(person)}`)}>{person}</button>{index < item.cast.length - 1 ? ' · ' : ''}</React.Fragment>)}</p></div>{item.type === 'series' && <div><span>Series Information</span><p>Season and episode records have not been added to this local catalogue.</p></div>}</section>
        </div>
      </div>
    </section>
  </>;
}
