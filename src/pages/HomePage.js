import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { catalog, movies, series, findMovie } from '../data/movies';
import { useMyList } from '../context/ListContext';
import HeroBanner from '../components/movie/HeroBanner';
import MovieCarousel from '../components/movie/MovieCarousel';
import { detailsPath } from '../utils/mediaRoutes';

const featuredId = 'dune-part-two';
const featuredGenres = ['Drama', 'Thriller', 'Sci-Fi', 'Comedy'];

export default function HomePage() {
  const { saved } = useMyList();
  const recent = useMemo(() => [...movies]
    .filter(item => item.id !== featuredId && item.releaseYear >= 2022)
    .sort((a, b) => b.releaseYear - a.releaseYear)
    .slice(0, 6), []);
  const topRated = useMemo(() => [...movies]
    .filter(item => item.id !== featuredId)
    .sort((a, b) => Number(b.rating) - Number(a.rating))
    .slice(0, 6), []);
  const savedItems = saved.map(findMovie).filter(Boolean).slice(0, 4);

  return <>
    <HeroBanner item={findMovie(featuredId)} showPoster />
    <main className="home-content home-editorial">
      {savedItems.length > 0 && <MovieCarousel title="Your Saved Titles" items={savedItems} />}
      <section className="home-discovery-strip" aria-label="Browse the Bingeo collection">
        <div className="home-discovery-heading"><div className="eyebrow">Find Your Next Watch</div><h2>Choose A Way In</h2></div>
        <div className="home-discovery-links">
          {featuredGenres.map((genre, index) => {
            const count = catalog.filter(item => item.genres.includes(genre)).length;
            return <Link key={genre} to={`/Search?q=${encodeURIComponent(genre)}`}><span>{String(index + 1).padStart(2, '0')}</span><strong>{genre}</strong><small>{count} stories</small><ArrowUpRight size={16}/></Link>;
          })}
          <Link className="home-discovery-all" to="/Discover"><span>Explore</span><strong>All Collections</strong><small>Genre, language & more</small><ArrowRight size={16}/></Link>
        </div>
      </section>
      <section className="home-recent-feature" aria-labelledby="recent-heading">
        <div className="home-recent-heading"><div><div className="eyebrow">Released In Recent Years</div><h2 id="recent-heading">Recent Releases</h2></div><Link to="/Movies" className="text-link">Browse Every Film <ArrowUpRight size={15}/></Link></div>
        <div className="home-recent-list">{recent.slice(0, 4).map((item, index) => <Link key={item.id} to={detailsPath(item)}><span>{String(index + 1).padStart(2, '0')}</span><img src={item.poster} alt="" loading="lazy" decoding="async" onError={event => { event.currentTarget.hidden = true; }}/><span className="home-recent-copy"><strong>{item.title}</strong><small>{item.releaseYear} · {item.genres.slice(0, 2).join(' / ')}</small><p>{item.description}</p></span><span className="home-recent-rating">★ {item.rating}</span><ArrowUpRight size={16}/></Link>)}</div>
      </section>
      <section className="home-bottom-line"><div><div className="eyebrow">Series, With Room To Breathe</div><h2>Come back for the next chapter.</h2><p>{series.length} series selected for the Bingeo collection.</p></div><Link to="/Series" className="button button-outline">Explore Series <ArrowRight size={16}/></Link></section>
      <section className="home-ratings" aria-labelledby="home-ratings-heading"><div className="home-ratings-head"><div><div className="eyebrow">Highest Rated In The Collection</div><h2 id="home-ratings-heading">A Place To Begin</h2></div><Link to="/Movies" className="text-link">All Films <ArrowUpRight size={15}/></Link></div><ol>{topRated.slice(0,5).map((item,index)=><li key={item.id}><span className="home-rank">{String(index+1).padStart(2,'0')}</span><Link to={detailsPath(item)}><strong>{item.title}</strong><span>{item.releaseYear} · {item.genres.slice(0,2).join(' / ')}</span><i>★ {item.rating}</i></Link></li>)}</ol></section>
    </main>
  </>;
}
