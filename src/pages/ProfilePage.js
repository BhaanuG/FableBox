import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, LogOut, Bookmark, CircleHelp, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMyList } from '../context/ListContext';
import { findMovie } from '../data/movies';
import { detailsPath } from '../utils/mediaRoutes';

export default function ProfilePage() {
  const { profile, signOut } = useAuth();
  const { saved } = useMyList();
  const navigate = useNavigate();
  const [playbackQuality, setPlaybackQuality] = useState(() => localStorage.getItem('bingeo-quality') || 'Auto');
  const [autoplay, setAutoplay] = useState(() => localStorage.getItem('bingeo-autoplay') !== 'false');
  const savedItems = saved.map(findMovie).filter(Boolean);
  const initials = (profile.name || 'Bingeo Member').split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const leave = () => { signOut(); navigate('/Sign-In', { replace: true }); };
  const changeQuality = value => { setPlaybackQuality(value); localStorage.setItem('bingeo-quality', value); };
  const changeAutoplay = value => { setAutoplay(value); localStorage.setItem('bingeo-autoplay', String(value)); };

  return <main className="page-shell profile-page">
    <header className="catalog-intro"><div><div className="eyebrow">Bingeo Account</div><h1>Your Profile</h1></div><p>Your preferences and saved collection, kept on this device.</p></header>
    <section className="profile-overview"><div className="profile-mark" aria-hidden="true">{initials}</div><div className="profile-identity"><h2>{profile.name || 'Bingeo Member'}</h2>{profile.email && <p>{profile.email}</p>}<span>Local Preview · Details are stored in this browser</span></div><button className="profile-signout" onClick={leave}><LogOut size={16}/> Sign Out</button></section>
    <section className="profile-settings" aria-labelledby="profile-settings-title"><header><SlidersHorizontal size={18}/><div><div className="eyebrow">This Device</div><h2 id="profile-settings-title">Viewing Preferences</h2></div></header><label><span><strong>Preferred quality</strong><small>Saved here; it cannot affect playback until a video source is connected.</small></span><select value={playbackQuality} onChange={event => changeQuality(event.target.value)}><option>Auto</option><option>1080p</option><option>720p</option><option>480p</option></select></label><label><span><strong>Autoplay next episode</strong><small>Saved locally; episode playback is not connected.</small></span><input type="checkbox" checked={autoplay} onChange={event => changeAutoplay(event.target.checked)}/></label></section>
    <section className="profile-library" aria-labelledby="profile-library-title"><div className="profile-library-heading"><div><div className="eyebrow">Your Library · {savedItems.length} Titles</div><h2 id="profile-library-title">Saved For Later</h2></div><Link to="/My-List" className="text-link">Open My List <ArrowUpRight size={16}/></Link></div>
      {savedItems.length ? <div className="profile-saved-list">{savedItems.slice(0, 5).map((item, index) => <Link to={detailsPath(item)} key={item.id} className="profile-saved-item"><span>{String(index + 1).padStart(2, '0')}</span><img src={item.poster} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }}/><span>{item.title}<small>{item.releaseYear} · {item.type === 'series' ? 'Series' : 'Film'}</small></span><ArrowUpRight size={15}/></Link>)}</div> : <div className="profile-empty"><Bookmark size={18}/><p>Your saved titles will appear here</p><Link to="/Movies">Browse Films</Link></div>}
    </section>
    <footer className="profile-local-note"><CircleHelp size={16}/><p>This preview keeps preferences in your browser. Account and playback services are not connected.</p></footer>
  </main>;
}
