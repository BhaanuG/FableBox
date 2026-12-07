import React from 'react';
import { Search } from 'lucide-react';
export default function SearchBar({ value, onChange, placeholder = 'Titles, people, genres or languages' }) { return <label className="search-field"><Search size={18}/><input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} aria-label="Search titles, people, genres or languages"/></label>; }
