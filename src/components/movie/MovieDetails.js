import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus, Play } from 'lucide-react';
import { useMyList } from '../../context/ListContext';

export default function MovieDetails({ item }) {
  const list = useMyList();
  const saved = list.has(item.id);
  const kind = item.type === 'series' ? 'Series' : 'Film';

  return <section className="details-hero" style={{'--hero-image':`url(${item.backdrop})`}}>
    <div className="details-content">
      <div className="details-copy">
        <div className="eyebrow">Bingeo Collection <span className="eyebrow-dot">·</span> {kind}</div>
        <h1>{item.title}</h1>
        <div className="details-meta">
          <span>{item.releaseYear}</span><span>{item.duration}</span><span>{item.language}</span><span className="details-rating">★ {item.rating}</span>
        </div>
        <p className="details-description">{item.description}</p>
        <div className="details-genres">{item.genres.map(genre=><span key={genre}>{genre}</span>)}</div>
        <div className="hero-actions">
          <Link className="button button-light" to={`/Watch/${item.id}`}><Play size={16} fill="currentColor"/> Play Now</Link>
          <button className="button button-outline" onClick={()=>list.toggle(item.id)}>{saved?<Check size={17}/>:<Plus size={17}/>} {saved?'In My List':'Add To My List'}</button>
        </div>
        <div className="cast-line"><span>Cast</span><p>{item.cast.join(' · ')}</p></div>
      </div>
      <figure className="details-art">
        <img src={item.poster} alt={`${item.title} Poster`} className="details-poster" width="500" height="750" loading="eager" decoding="async"/>
      </figure>
    </div>
  </section>;
}
