import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, Menu, X, UserRound } from 'lucide-react';
import SearchBar from '../common/SearchBar';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const [open,setOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false),[query,setQuery]=useState('');
  const navigate=useNavigate();
  const {signOut}=useAuth();
  const submit=event=>{event.preventDefault();navigate(`/Search?q=${encodeURIComponent(query.toLowerCase())}`);setSearchOpen(false);setOpen(false);};
  const links=[['Home','/Home'],['Discover','/Discover'],['Movies','/Movies'],['Series','/Series'],['My List','/My-List']];
  const signOutAction=()=>{signOut();navigate('/Sign-In');};
  return <>
    <header className="navbar">
      <Link to="/Home" className="brand" aria-label="Bingeo Home"><span className="brand-mark">B</span><span>Bingeo</span></Link>
      <nav className="desktop-links">{links.map(([label,to])=><NavLink key={to} to={to} end={to==='/Home'} className={({isActive})=>isActive?'nav-link active':'nav-link'}>{label}</NavLink>)}</nav>
      <div className="nav-actions">
        {searchOpen?<form onSubmit={submit} className="nav-search"><SearchBar value={query} onChange={setQuery}/></form>:<button className="icon-button" aria-label="Open Search" onClick={()=>setSearchOpen(true)}><Search size={19}/></button>}
        <Link className="profile-link" to="/Profile" aria-label="Profile"><UserRound size={18}/></Link>
        <button className="icon-button mobile-toggle" onClick={()=>setOpen(!open)} aria-label="Toggle Navigation">{open?<X size={21}/>:<Menu size={21}/>}</button>
      </div>
    </header>
    {open&&<nav className="mobile-navigation">{links.map(([label,to])=><NavLink onClick={()=>setOpen(false)} key={to} to={to} end={to==='/Home'}>{label}</NavLink>)}<NavLink onClick={()=>setOpen(false)} to="/Profile">Profile</NavLink><form onSubmit={submit}><SearchBar value={query} onChange={setQuery}/></form><button className="mobile-profile" onClick={signOutAction}>Sign Out</button></nav>}
  </>;
}
