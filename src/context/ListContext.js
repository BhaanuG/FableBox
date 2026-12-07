import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
const ListContext = createContext(null);
export function ListProvider({ children }) {
  const [saved, setSaved] = useState(() => { try { return JSON.parse(localStorage.getItem('noir-my-list') || '[]'); } catch { return []; } });
  useEffect(() => localStorage.setItem('noir-my-list', JSON.stringify(saved)), [saved]);
  const value = useMemo(() => ({ saved, has: id => saved.includes(id), toggle: id => setSaved(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]) }), [saved]);
  return <ListContext.Provider value={value}>{children}</ListContext.Provider>;
}
export const useMyList = () => useContext(ListContext);
