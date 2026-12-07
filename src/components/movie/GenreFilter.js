import React from 'react';
export default function GenreFilter({genres, value, onChange, label='Genre'}) { return <label className="select-filter"><span>{label}</span><select value={value} onChange={event=>onChange(event.target.value)}><option value="All">All {label.toLowerCase()}s</option>{genres.map(genre=><option key={genre}>{genre}</option>)}</select></label>; }
