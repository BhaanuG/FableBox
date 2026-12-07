import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
const ListContext = createContext(null);
export function ListProvider({ children }) {
  const [saved, setSaved] = useState(() => { try { return JSON.parse(localStorage.getItem('bingeo-my-list') || localStorage.getItem('noir-my-list') || '[]'); } catch { return []; } });
  useEffect(() => { try { localStorage.setItem('bingeo-my-list', JSON.stringify(saved)); } catch {} }, [saved]);
  const value = useMemo(() => ({ saved, has: id => saved.includes(id), toggle: id => setSaved(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]) }), [saved]);
  return <ListContext.Provider value={value}>{children}</ListContext.Provider>;
}
export const useMyList = () => useContext(ListContext);
