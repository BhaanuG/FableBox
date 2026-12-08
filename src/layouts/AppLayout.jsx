import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import DetailModal from '../components/movie/DetailModal'
import Footer from '../components/navigation/Footer'
import Header from '../components/navigation/Header'
import MobileNav from '../components/navigation/MobileNav'
import VideoPlayer from '../components/player/VideoPlayer'

export default function AppLayout() {
  const location = useLocation()
  return (
    <div className="app">
      <Header />
      <main key={location.pathname} className="route-view"><Outlet /></main>
      <MobileNav /><Footer />
      <DetailModal /><VideoPlayer />
      <ScrollRestoration />
    </div>
  )
}
