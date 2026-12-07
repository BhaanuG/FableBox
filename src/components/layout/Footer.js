import React from 'react';
import { Link } from 'react-router-dom';
export default function Footer() { return <footer className="footer"><div className="footer-brand"><span className="brand-mark">N</span><span>NOIR</span></div><p>Stories worth staying in for.</p><div className="footer-links"><Link to="/movies">Films</Link><Link to="/series">Series</Link><Link to="/my-list">My list</Link><a href="mailto:hello@noir.example">Contact</a></div><small>© 2024 NOIR. A local concept experience.</small></footer>; }
