import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MovieCard from './MovieCard';
export default function MovieCarousel({ title, items, progress = false, viewAll }) {
 const rail = useRef(null); const scroll = direction => rail.current?.scrollBy({left:direction*rail.current.clientWidth*.85,behavior:'smooth'});
 return <section className="shelf"><div className="shelf-heading"><div><h2>{title}</h2>{viewAll&&<span>{viewAll}</span>}</div><div className="rail-controls"><button onClick={()=>scroll(-1)} aria-label="Scroll left"><ChevronLeft size={19}/></button><button onClick={()=>scroll(1)} aria-label="Scroll right"><ChevronRight size={19}/></button></div></div><div className="movie-rail" ref={rail}>{items.map((item,index)=><MovieCard key={item.id} item={item} progress={progress? [68,34,83,51][index%4]:undefined}/>)}</div></section>;
}
