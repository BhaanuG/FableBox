import ContentRail from '../components/movie/ContentRail'
import GenreStrip from '../components/sections/GenreStrip'
import HeroSection from '../components/sections/HeroSection'
import RecommendationGrid from '../components/sections/RecommendationGrid'
import SpotlightSection from '../components/sections/SpotlightSection'
import { continueWatching, rankedTitles, titles } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function HomePage() {
  useDocumentTitle('Bingeo')

  return (
    <>
      <HeroSection />
      <div className="home-content">
        <ContentRail title="Continue Watching" subtitle="Pick Up Where You Left Off" items={continueWatching} variant="continue" showViewAll={false} />
        <ContentRail title="Recently Added" subtitle="New Titles In The Bingeo Collection" items={rankedTitles} variant="ranked" ranked viewAllPath="/Discover" />
        <GenreStrip />
        <SpotlightSection />
        <ContentRail title="Telugu Movie Collection" subtitle="More Films To Explore" items={titles.slice(0, 6)} variant="poster" />
        <RecommendationGrid />
      </div>
    </>
  )
}
