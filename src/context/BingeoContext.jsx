import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { allTitles } from '../data/catalog'

const BingeoContext = createContext(null)

export function BingeoProvider({ children }) {
  const [detail, setDetail] = useState(null)
  const [playing, setPlaying] = useState(null)
  const [myList, setMyList] = useState([2, 4, 9])
  const [query, setQuery] = useState('')

  const searchResults = useMemo(
    () => allTitles.filter((item) => `${item.title} ${item.genre}`.toLowerCase().includes(query.toLowerCase())),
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
