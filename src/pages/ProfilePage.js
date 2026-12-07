import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, LogOut, Bookmark } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMyList } from '../context/ListContext';
import { findMovie } from '../data/movies';

export default function ProfilePage() {
  const { profile, signOut } = useAuth();
  const { saved } = useMyList();
  const navigate = useNavigate();
  const savedItems = saved.map(findMovie).filter(Boolean);
  const initials = (profile.name || 'Bingeo Member').split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const leave = () => { signOut(); navigate('/Sign-In', { replace: true }); };

  return <main className="page-shell profile-page">
    <header className="page-heading">
      <div className="eyebrow">Account</div>
      <h1>Your Profile</h1>
    </header>
    <section className="profile-overview">
      <div className="profile-mark" aria-hidden="true">{initials}</div>
      <div className="profile-identity">
        <h2>{profile.name || 'Bingeo Member'}</h2>
        {profile.email&&<p>{profile.email}</p>}
        <span>Local Preview</span>
      </div>
      <button className="profile-signout" onClick={leave}><LogOut size={16}/> Sign Out</button>
    </section>
    <section className="profile-library" aria-labelledby="profile-library-title">
      <div className="profile-library-heading">
        <div>
          <div className="eyebrow">Your Library</div>
          <h2 id="profile-library-title">Saved Titles</h2>
        </div>
        <Link to="/My-List" className="text-link">Open My List <ArrowUpRight size={16}/></Link>
      </div>
      {savedItems.length ? <div className="profile-saved-list">{savedItems.slice(0, 4).map((item, index) => <Link to={`/Movie/${item.id}`} key={item.id} className="profile-saved-item">
        <span>{String(index + 1).padStart(2, '0')}</span><img src={item.poster} alt="" loading="lazy"/><span>{item.title}</span><ArrowUpRight size={15}/>
      </Link>)}</div> : <div className="profile-empty"><Bookmark size={18}/><p>Your saved titles will appear here</p><Link to="/Movies">Browse Films</Link></div>}
    </section>
  </main>;
}
