import { Route, Routes } from 'react-router-dom'
import './styles/global.css'
import HomePage from './pages/HomePage'
import MovieDetailPage from './pages/MovieDetailPage'
import SearchResultsPage from './pages/SearchResultsPage'
import WatchPage from './pages/WatchPage'
import CategoryPage from './pages/CategoryPage'
import CountryPage from './pages/CountryPage'
import MovieTypePage from './pages/MovieTypePage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/search" element={<SearchResultsPage />} />
      <Route path="/category/:categorySlug" element={<CategoryPage />} />
      <Route path="/country/:countrySlug" element={<CountryPage />} />
      <Route path="/movies/:type" element={<MovieTypePage />} />
      <Route path="/movie/:movieSlug" element={<MovieDetailPage />} />
      <Route path="/watch/:movieSlug" element={<WatchPage />} />
    </Routes>
  )
}

export default App
