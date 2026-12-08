import ChevronLeft from 'lucide-react/icons/chevron-left'
import ChevronRight from 'lucide-react/icons/chevron-right'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import MovieCard from './MovieCard'

export default function ContentRail({ title, subtitle, items, variant = 'landscape', viewAllPath = '/Movies', showViewAll = true }) {
  const trackRef = useRef(null)
  const scrollTrack = (direction) => trackRef.current?.scrollBy({ left: direction * trackRef.current.clientWidth * 0.78, behavior: 'smooth' })

  return (
    <section className={`content-rail ${variant}`}>
      <div className="rail-heading">
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <div className="rail-heading-actions">
          {showViewAll && <Link className="view-all" to={viewAllPath}>View All <ChevronRight size={15} /></Link>}
          {items.length > 3 && <div className="rail-controls" aria-label={`${title} controls`}>
            <button onClick={() => scrollTrack(-1)} aria-label={`Scroll ${title} left`}><ChevronLeft size={18} /></button>
            <button onClick={() => scrollTrack(1)} aria-label={`Scroll ${title} right`}><ChevronRight size={18} /></button>
          </div>}
        </div>
      </div>
      <div className="rail-track" ref={trackRef}>
        {items.map((item) => <MovieCard key={item.id} item={item} />)}
      </div>
    </section>
  )
}
