import React from 'react';
import { Link } from 'react-router-dom';
export default function Footer() {
  return <footer className="footer">
    <div className="footer-identity">
      <Link to="/Home" className="footer-brand"><span className="brand-mark">B</span><span>Bingeo</span></Link>
      <p>A Considered Guide To Film And Series</p>
    </div>
    <nav className="footer-links" aria-label="Footer Navigation">
      <Link to="/Discover">Discover</Link><Link to="/Movies">Movies</Link><Link to="/Series">Series</Link><Link to="/My-List">My List</Link>
    </nav>
    <small>© {new Date().getFullYear()} Bingeo</small>
  </footer>;
}
