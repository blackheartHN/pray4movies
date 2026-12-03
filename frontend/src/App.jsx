import { Route, Routes } from 'react-router-dom'
import './styles/global.css'
import HomePage from './pages/HomePage'
import MovieDetailPage from './pages/MovieDetailPage'
import SearchResultsPage from './pages/SearchResultsPage'
import WatchPage from './pages/WatchPage'
import CategoryPage from './pages/CategoryPage'
import CountryPage from './pages/CountryPage'
import MovieTypePage from './pages/MovieTypePage'
import AuthPage from './pages/AuthPage'
import AccountPage from './pages/AccountPage'
import ProtectedRoute from './components/ProtectedRoute'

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
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route
        path="/account"
        element={
          <ProtectedRoute>
            <AccountPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
