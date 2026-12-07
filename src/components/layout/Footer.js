import React from 'react';
import { Link } from 'react-router-dom';
export default function Footer() { return <footer className="footer"><div className="footer-brand"><span className="brand-mark">B</span><span>Bingeo</span></div><p>Stories worth staying in for.</p><div className="footer-links"><Link to="/movies">Films</Link><Link to="/series">Series</Link><Link to="/my-list">My list</Link><a href="mailto:hello@bingeo.example">Contact</a></div><small>© 2024 Bingeo. A local concept experience.</small></footer>; }
