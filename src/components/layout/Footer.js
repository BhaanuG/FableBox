import React from 'react';
import { Link } from 'react-router-dom';
export default function Footer() { return <footer className="footer"><div className="footer-brand"><span className="brand-mark">B</span><span>Bingeo</span></div><p>Stories worth staying in for.</p><div className="footer-links"><Link to="/Movies">Movies</Link><Link to="/Series">Series</Link><Link to="/My-List">My List</Link><a href="mailto:hello@bingeo.example">Contact</a></div><small>© 2024 Bingeo. A local concept experience.</small></footer>; }
