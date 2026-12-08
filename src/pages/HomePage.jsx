import ContentRail from '../components/movie/ContentRail'
import HeroSection from '../components/sections/HeroSection'
import SpotlightSection from '../components/sections/SpotlightSection'
import { movieTitles, seriesTitles } from '../data/catalog'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useBingeo } from '../context/BingeoContext'

const suspenseTitles = movieTitles.filter((item) => /crime|mystery|thriller/i.test(item.genre))
const speculativeTitles = movieTitles.filter((item) => /sci-fi|adventure|action/i.test(item.genre))
const storyTitles = movieTitles.filter((item) => !suspenseTitles.includes(item) && !speculativeTitles.includes(item))

export default function HomePage() {
  useDocumentTitle('Bingeo')
  const { myList } = useBingeo()
  const savedTitles = [...movieTitles, ...seriesTitles].filter((item) => myList.includes(item.id))
  const savedGenres = new Set(savedTitles.flatMap((item) => item.genre.toLowerCase().split(/\s+/)))
  const tailoredTitles = movieTitles.filter((item) => !myList.includes(item.id) && item.genre.toLowerCase().split(/\s+/).some((genre) => savedGenres.has(genre)))

  return (
    <>
      <HeroSection />
      <div className="home-content">
        {savedTitles.length > 0 && <ContentRail title="Your List" subtitle="Pick up where discovery left off" items={savedTitles} variant="poster" viewAllPath="/My-List" />}
        {tailoredTitles.length > 0 && <ContentRail title="Picked From Your Taste" subtitle="Stories that share a thread with your saved titles" items={tailoredTitles} variant="landscape" viewAllPath="/Movies" />}
        <ContentRail title="Mystery & Thriller" items={suspenseTitles} variant="poster" viewAllPath="/Movies" />
        <ContentRail title="Action & Other Worlds" items={speculativeTitles} variant="landscape" viewAllPath="/Movies" />
        <ContentRail title="Drama & Romance" items={storyTitles} variant="poster" viewAllPath="/Movies" />
        <SpotlightSection />
        <ContentRail title="More Series" items={seriesTitles.slice(1)} variant="landscape" viewAllPath="/Series" />
      </div>
    </>
  )
}
