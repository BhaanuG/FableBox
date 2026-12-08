import ContentRail from '../components/movie/ContentRail'
import GenreStrip from '../components/sections/GenreStrip'
import HeroSection from '../components/sections/HeroSection'
import SpotlightSection from '../components/sections/SpotlightSection'
import { movieTitles, seriesTitles } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function HomePage() {
  useDocumentTitle('Bingeo')

  return (
    <>
      <HeroSection />
      <div className="home-content">
        <ContentRail title="Films For Every Mood" items={movieTitles} variant="poster" viewAllPath="/Movies" />
        <GenreStrip />
        <SpotlightSection />
        <ContentRail title="More Series" items={seriesTitles.slice(1)} variant="landscape" viewAllPath="/Series" />
      </div>
    </>
  )
}
