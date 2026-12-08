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
  const languageCounts = [...new Set(catalog.map(item => item.language))].map(language => ({ language, count: catalog.filter(item => item.language === language).length })).sort((a,b) => a.language.localeCompare(b.language));
  const genreCounts = [...new Set(catalog.flatMap(item => item.genres))].map(genre => ({ genre, count: catalog.filter(item => item.genres.includes(genre)).length })).sort((a,b) => b.count-a.count || a.genre.localeCompare(b.genre));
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
      <h2>{languageCounts.length} Languages, One Collection</h2>
      </div>
      <Link to="/Movies" className="text-link">Browse All Films <ArrowUpRight size={16}/></Link>
    </section>
    <div className="discover-collections">
      {collections.map((collection, index) => {
        const feature = catalog.find(item => item.id === collection.imageId);
        const count = catalog.filter(item => collection.field === 'language' ? item.language === collection.value : item.genres.includes(collection.value)).length;
        return <Link key={collection.title} to={`/Search?q=${encodeURIComponent(collection.value)}`} className={`discover-card discover-card-${index + 1}`}>
          <img src={feature.backdrop} alt="" loading="lazy" decoding="async" onError={event => { const image=event.currentTarget; if(!image.dataset.fallbackTried){image.dataset.fallbackTried='true';image.src=feature.poster;}else image.hidden=true; }}/>
          <div className="discover-card-copy">
            <div className="eyebrow">{collection.value} <span>·</span> {count} Titles</div>
            <h2>{collection.title}</h2>
            <p>{collection.note}</p>
          </div>
          <span className="discover-card-arrow"><ArrowUpRight size={18}/></span>
        </Link>;
      })}
    </div>
    <section className="discover-index" aria-label="Browse by language and genre">
      <div className="discover-index-column"><header><div className="eyebrow">A Wider View</div><h2>Browse By Language</h2><p>Choose the language you want to hear today.</p></header><ol>{languageCounts.map(({language,count})=><li key={language}><Link to={`/Search?q=${encodeURIComponent(language)}`}><span>{language}</span><small>{String(count).padStart(2,'0')}</small><ArrowUpRight size={15}/></Link></li>)}</ol></div>
      <div className="discover-index-column"><header><div className="eyebrow">Start With A Feeling</div><h2>Browse By Genre</h2><p>Follow a familiar mood into a different kind of story.</p></header><ol>{genreCounts.map(({genre,count})=><li key={genre}><Link to={`/Search?q=${encodeURIComponent(genre)}`}><span>{genre}</span><small>{String(count).padStart(2,'0')}</small><ArrowUpRight size={15}/></Link></li>)}</ol></div>
    </section>
  </main>;
}
