import { Route, Routes } from 'react-router-dom'
import './styles/global.css'
import HomePage from './pages/HomePage'
import MovieDetailPage from './pages/MovieDetailPage'
import SearchResultsPage from './pages/SearchResultsPage'
import WatchPage from './pages/WatchPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/search" element={<SearchResultsPage />} />
      <Route path="/movie/:movieSlug" element={<MovieDetailPage />} />
      <Route path="/watch/:movieSlug" element={<WatchPage />} />
    </Routes>
  )
}

export default App
