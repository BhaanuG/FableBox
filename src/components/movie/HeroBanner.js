import React from 'react';
import { Link } from 'react-router-dom';
import { Play, ArrowUpRight, Star } from 'lucide-react';
import { detailsPath, watchPath } from '../../utils/mediaRoutes';

export default function HeroBanner({ item, showPoster = false }) {
  const kind = item.type === 'series' ? 'Series' : 'Film';
  return <section className={`hero${showPoster ? ' hero-feature-poster' : ''}`} style={{ '--hero-image': `url(${item.backdrop})` }} aria-labelledby="spotlight-title">
    <div className="hero-backdrop-grain" aria-hidden="true"/>
    <div className="hero-content">
      <div className="spotlight-kicker"><span>BINGEO SPOTLIGHT</span><span>01 / {kind.toUpperCase()}</span></div>
      <h1 id="spotlight-title" className="hero-title-art">{item.title}</h1>
      <div className="spotlight-meta"><span>{item.releaseYear}</span><span>{item.duration}</span><span>{item.genres.slice(0, 2).join(' / ')}</span><span className="spotlight-rating"><Star size={13} fill="currentColor"/> {item.rating}</span></div>
      <p className="hero-description">{item.description}</p>
      <div className="hero-actions"><Link className="button button-light" to={watchPath(item)}><Play size={15} fill="currentColor"/> Watch Film</Link><Link className="spotlight-details" to={detailsPath(item)}>Film Details <ArrowUpRight size={15}/></Link></div>
    </div>
    {showPoster && <figure className="hero-poster"><img src={item.poster} alt={`${item.title} theatrical poster`} width="500" height="750" loading="eager" decoding="async" onError={event => { const image = event.currentTarget; if(item.backdrop && !image.dataset.fallbackTried) { image.dataset.fallbackTried = 'true'; image.src = item.backdrop; } else { image.hidden = true; image.closest('figure')?.setAttribute('hidden',''); } }}/></figure>}
    <div className="spotlight-index" aria-hidden="true"><span>01</span><i/><span>SPOTLIGHT</span></div>
  </section>;
}
