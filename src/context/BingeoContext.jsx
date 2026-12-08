import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { allTitles } from '../data/catalog'

const BingeoContext = createContext(null)
const LIST_KEY = 'bingeo-my-list'

function readSavedTitles() {
  try {
    const saved = JSON.parse(localStorage.getItem(LIST_KEY) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

export function BingeoProvider({ children }) {
  const [detail, setDetail] = useState(null)
  const [playing, setPlaying] = useState(null)
  const [myList, setMyList] = useState(readSavedTitles)
  const [query, setQuery] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(LIST_KEY, JSON.stringify(myList))
    } catch {}
  }, [myList])

  const searchResults = useMemo(
    () => allTitles.filter((item) => `${item.title} ${item.genre} ${item.meta}`.toLowerCase().includes(query.trim().toLowerCase())),
    [query],
  )

  useEffect(() => {
    document.body.style.overflow = playing || detail ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [playing, detail])

  const toggleList = (id) => {
    setMyList((current) => current.includes(id) ? current.filter((itemId) => itemId !== id) : [...current, id])
  }

  const playTitle = (item) => {
    setDetail(null)
    setPlaying(item)
  }

  return (
    <BingeoContext.Provider value={{
      detail, setDetail, playing, setPlaying, myList, toggleList,
      query, setQuery, searchResults, playTitle,
    }}>
      {children}
    </BingeoContext.Provider>
  )
}

export function useBingeo() {
  const context = useContext(BingeoContext)
  if (!context) throw new Error('useBingeo must be used inside BingeoProvider')
  return context
}
