import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { catalog } from '../data/movies';

const collections = [
  { title: 'Cinema In Korean', value: 'Korean', field: 'language', note: 'Films told in the Korean language', imageId: 'parasite' },
  { title: 'Unfamiliar Futures', value: 'Sci-Fi', field: 'genre', note: 'Worlds shaped by questions about what comes next', imageId: 'arrival' },
  { title: 'The Unsettling', value: 'Thriller', field: 'genre', note: 'Tension that stays with you after the credits', imageId: 'get-out' },
  { title: 'Quietly Human', value: 'Romance', field: 'genre', note: 'Intimate stories about connection and change', imageId: 'past-lives' },
];

export default function DiscoverPage() {
  const languageCount = new Set(catalog.map(item => item.language)).size;
  return <main className="page-shell discover-page">
    <header className="discover-intro">
      <div className="discover-title">
        <div className="eyebrow">A Guide To The Bingeo Collection</div>
        <h1>Discover</h1>
      </div>
      <p>Start with a theme, then follow the stories somewhere unexpected</p>
    </header>
    <section className="discover-language" aria-label="International film collection">
      <div>
      <div className="eyebrow">World Cinema</div>
        <h2>{languageCount} Languages, One Collection</h2>
      </div>
      <Link to="/Movies" className="text-link">Browse All Films <ArrowUpRight size={16}/></Link>
    </section>
    <div className="discover-collections">
      {collections.map((collection, index) => {
        const feature = catalog.find(item => item.id === collection.imageId);
        const count = catalog.filter(item => collection.field === 'language' ? item.language === collection.value : item.genres.includes(collection.value)).length;
        return <Link key={collection.title} to={`/Search?q=${encodeURIComponent(collection.value)}`} className={`discover-card discover-card-${index + 1}`}>
          <img src={feature.backdrop} alt="" loading="lazy" decoding="async"/>
          <div className="discover-card-copy">
            <div className="eyebrow">{collection.value} <span>·</span> {count} Titles</div>
            <h2>{collection.title}</h2>
            <p>{collection.note}</p>
          </div>
          <span className="discover-card-arrow"><ArrowUpRight size={18}/></span>
        </Link>;
      })}
    </div>
  </main>;
}
