import { useState } from 'react'
import Search from 'lucide-react/icons/search'
import { NavLink, useNavigate } from 'react-router-dom'
import Brand from '../common/Brand'
import { useAuth } from '../../context/AuthContext'

const navigation = [
  ['Home', '/Home'],
  ['Movies', '/Movies'],
  ['Series', '/Series'],
  ['My List', '/My-List'],
  ['Downloads', '/Downloads'],
]

export default function Header() {
  const [profileOpen, setProfileOpen] = useState(false)
  const { signOut } = useAuth()
  const navigate = useNavigate()

  return (
    <header className="side-rail">
      <div className="rail-brand"><Brand /></div>
      <nav className="desktop-nav" aria-label="Primary">
        {navigation.map(([label, path]) => (
          <NavLink key={path} to={path} end={path === '/'}>{label}</NavLink>
        ))}
      </nav>
      <div className="rail-actions">
        <button className="icon-btn search-trigger" onClick={() => navigate('/Search')} aria-label="Search"><Search size={18} /><span>Search</span></button>
        <button className="profile" onClick={() => setProfileOpen((open) => !open)}><span>Ak</span></button>
        {profileOpen && (
          <div className="profile-menu">
            <b>My Bingeo</b><span>Personal Collection</span><hr />
            <button onClick={() => navigate('/My-List')}>My Watchlist</button>
            <button className="signout-button" onClick={signOut}>Sign Out</button>
          </div>
        )}
      </div>
    </header>
  )
}
