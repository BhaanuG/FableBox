import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Check, Play } from 'lucide-react';
import { useMyList } from '../../context/ListContext';
export default function MovieCard({ item, progress }) {
  const list = useMyList(); const saved = list.has(item.id);
  return <motion.article className="movie-card" whileHover={{ y:-5 }} transition={{duration:.2}}><Link className="poster-link" to={`/Movie/${item.id}`}><img className="poster-image" src={item.poster} alt={`${item.title} Poster`} loading="lazy"/><span className="poster-overlay"><span className="poster-play"><Play size={17} fill="currentColor"/></span></span></Link><button className={`save-button ${saved?'saved':''}`} aria-label={saved?'Remove From My List':'Add To My List'} onClick={()=>list.toggle(item.id)}>{saved?<Check size={15}/>:<Plus size={15}/>}</button>{progress!==undefined&&<div className="progress-track"><span style={{width:`${progress}%`}}/></div>}<Link to={`/Movie/${item.id}`} className="card-copy"><div className="card-title">{item.title}</div><div className="card-meta">{item.releaseYear}<span>·</span>{item.genres[0]}<span className="rating-mini">★ {item.rating}</span></div></Link></motion.article>;
}
