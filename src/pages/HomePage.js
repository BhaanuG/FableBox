import React from 'react';
import { Link } from 'react-router-dom';
import { catalog, movies, series, findMovie } from '../data/movies';
import HeroBanner from '../components/movie/HeroBanner';
import MovieCarousel from '../components/movie/MovieCarousel';

const featuredId = 'dune-part-two';
const featuredGenres = ['Drama', 'Comedy', 'Thriller', 'Sci-Fi', 'Romance', 'Documentary'];

export default function HomePage() {
  const savedIds = JSON.parse(localStorage.getItem('bingeo-progress') || localStorage.getItem('noir-progress') || '["the-batman","arrival","interstellar"]');
  const topRated = [...movies]
    .filter(item => item.id !== featuredId)
    .sort((a, b) => Number(b.rating) - Number(a.rating))
    .slice(0, 8);
  const topRatedIds = new Set(topRated.map(item => item.id));
  const recent = movies
    .filter(item => item.id !== featuredId && !topRatedIds.has(item.id) && item.releaseYear >= 2022)
    .sort((a, b) => b.releaseYear - a.releaseYear)
    .slice(0, 6);
  const continueWatching = savedIds.map(findMovie).filter(Boolean).slice(0, 4);

  return <>
    <HeroBanner item={findMovie(featuredId)} showPoster />
    <main className="home-content">
      <MovieCarousel title="Top Rated" items={topRated} />
      <MovieCarousel title="Recent Releases" items={recent} artwork="backdrop" />
      <MovieCarousel title="Continue Watching" items={continueWatching} progress />
      <section className="genre-index" aria-labelledby="genre-index-title">
        <div className="genre-index-heading">
          <div className="eyebrow">Browse By Genre</div>
          <h2 id="genre-index-title">Choose A Starting Point</h2>
        </div>
        <div className="genre-index-list">
          {featuredGenres.map((genre, index) => {
            const count = catalog.filter(item => item.genres.includes(genre)).length;
            return <Link key={genre} to={`/Search?q=${encodeURIComponent(genre)}`} className="genre-index-link">
              <span className="genre-index-number">{String(index + 1).padStart(2, '0')}</span>
              <span>{genre}</span>
              <span className="genre-index-count">{count} Films</span>
            </Link>;
          })}
        </div>
      </section>
      <MovieCarousel title="Series" items={series} artwork="backdrop" />
    </main>
  </>;
}
