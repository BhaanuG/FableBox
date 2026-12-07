import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, Menu, X, UserRound, ChevronDown } from 'lucide-react';
import SearchBar from '../common/SearchBar';
import { useAuth } from '../../context/AuthContext';
export default function Navbar() {
  const [open, setOpen] = useState(false), [searchOpen, setSearchOpen] = useState(false), [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const submit = event => { event.preventDefault(); navigate(`/search?q=${encodeURIComponent(query)}`); setSearchOpen(false); setOpen(false); };
  const links = [['Home','/'],['Films','/movies'],['Series','/series'],['My list','/my-list']];
  return <><header className="navbar"><Link to="/" className="brand" aria-label="Bingeo home"><span className="brand-mark">B</span><span>Bingeo</span></Link><nav className="desktop-links">{links.map(([label,to]) => <NavLink key={to} to={to} end={to==='/'} className={({isActive})=>isActive?'nav-link active':'nav-link'}>{label}</NavLink>)}</nav><div className="nav-actions">{searchOpen ? <form onSubmit={submit} className="nav-search"><SearchBar value={query} onChange={setQuery}/></form> : <button className="icon-button" aria-label="Open search" onClick={()=>setSearchOpen(true)}><Search size={19}/></button>}<button className="signin-link" onClick={()=>{signOut();navigate('/sign-in');}}>Sign out</button><button className="icon-button mobile-toggle" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">{open?<X size={21}/>:<Menu size={21}/>}</button></div></header>{open&&<nav className="mobile-navigation">{links.map(([label,to])=><NavLink onClick={()=>setOpen(false)} key={to} to={to} end={to==='/'}>{label}</NavLink>)}<form onSubmit={submit}><SearchBar value={query} onChange={setQuery}/></form><button className="mobile-profile" onClick={()=>{signOut();navigate('/sign-in');}}><UserRound size={16}/> Sign out</button></nav>}</>;
}
