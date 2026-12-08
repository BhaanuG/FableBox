import Clock3 from 'lucide-react/icons/clock-3'
import LayoutGrid from 'lucide-react/icons/layout-grid'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Brand from '../components/common/Brand'
import MovieCard from '../components/movie/MovieCard'
import { useBingeo } from '../context/BingeoContext'
import { allTitles, continueWatching } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function LibraryPage() {
  useDocumentTitle('My List | Bingeo')

  const navigate = useNavigate()
  const { myList } = useBingeo()
  const [activeTab, setActiveTab] = useState('list')
  const listTitles = allTitles.filter((item) => myList.includes(item.id))
  const displayedTitles = activeTab === 'list' ? listTitles : continueWatching

  return (
    <div className="library-page">
      <div className="library-head"><span>Private Collection</span><h1>My List</h1><p>Telugu Movies And Series You Saved To Watch Later.</p></div>
      <div className="library-tabs">
        <button className={activeTab === 'list' ? 'active' : ''} onClick={() => setActiveTab('list')}><LayoutGrid size={17} /> My List <b>{listTitles.length}</b></button>
        <button className={activeTab === 'history' ? 'active' : ''} onClick={() => setActiveTab('history')}><Clock3 size={17} /> Watch History <b>{continueWatching.length}</b></button>
      </div>
      {displayedTitles.length
        ? <div className="browse-grid">{displayedTitles.map((item) => <MovieCard key={item.id} item={item} />)}</div>
        : <div className="empty-state"><Brand compact /><h2>Your List Is Waiting</h2><p>Add Films And Series To Build Your Personal Lineup.</p><button className="primary-btn" onClick={() => navigate('/Movies')}>Explore Movies</button></div>}
    </div>
  )
}
