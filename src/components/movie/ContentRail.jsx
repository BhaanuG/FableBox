import ChevronRight from 'lucide-react/icons/chevron-right'
import { Link } from 'react-router-dom'
import MovieCard from './MovieCard'

export default function ContentRail({ title, subtitle, items, variant = 'landscape', ranked = false, viewAllPath = '/Movies', showViewAll = true }) {
  return (
    <section className={`content-rail ${variant}`}>
      <div className="rail-heading">
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        {showViewAll && <Link className="view-all" to={viewAllPath}>View All <ChevronRight size={15} /></Link>}
      </div>
      <div className="rail-track">
        {items.map((item, index) => <MovieCard key={item.id} item={item} rank={ranked ? index + 1 : undefined} />)}
      </div>
    </section>
  )
}
