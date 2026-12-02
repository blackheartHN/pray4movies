import { useEffect, useRef, useState } from 'react'
import CategoryMovieCard from '../CategoryMovieCard'

function scrollMovies(track, direction) {
  if (!track) return
  const firstMovie = track.querySelector('.category-movie')
  if (!firstMovie) return
  const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0
  const step = firstMovie.getBoundingClientRect().width + gap
  const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - step / 2

  if (direction > 0 && atEnd) track.scrollTo({ left: 0, behavior: 'smooth' })
  else if (direction < 0 && track.scrollLeft <= step / 2) track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' })
  else track.scrollBy({ left: step * direction, behavior: 'smooth' })
}

function getMovieBadge(movie, badgeType) {
  if (badgeType === 'new') return 'MỚI'
  const length = movie.length || ''
  if (/\bfull\b/i.test(length)) return 'TRỌN BỘ'
  const episode = length.match(/(?:tập|episode|ep)\s*([\d]+)/i)
  if (episode) return `TẬP ${episode[1]}`
  return null
}

export default function MovieCarousel({ movies, badgeType, showSeriesStatus = false, landscape = false }) {
  const trackRef = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false, suppressClick: false })
  const autoPositionRef = useRef(0)

  function updateNavigation() {
    const track = trackRef.current
    if (!track) return
    const maxScroll = track.scrollWidth - track.clientWidth
    setCanScrollLeft(track.scrollLeft > 2)
    setCanScrollRight(track.scrollLeft < maxScroll - 2)
  }

  useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined
    updateNavigation()
    track.addEventListener('scroll', updateNavigation, { passive: true })
    window.addEventListener('resize', updateNavigation)
    const resizeObserver = new ResizeObserver(updateNavigation)
    resizeObserver.observe(track)
    return () => {
      track.removeEventListener('scroll', updateNavigation)
      window.removeEventListener('resize', updateNavigation)
      resizeObserver.disconnect()
    }
  }, [movies.length])

  useEffect(() => {
    const track = trackRef.current
    if (!landscape || !track) return undefined
    let frameId
    let previousTime = 0
    let direction = 1
    const pixelsPerSecond = 38
    autoPositionRef.current = track.scrollLeft

    function animate(time) {
      if (previousTime && !dragRef.current.active) {
        const maxScroll = track.scrollWidth - track.clientWidth
        if (maxScroll > 0) {
          const next = autoPositionRef.current + direction * ((time - previousTime) / 1000) * pixelsPerSecond
          if (next >= maxScroll) { autoPositionRef.current = maxScroll; direction = -1 }
          else if (next <= 0) { autoPositionRef.current = 0; direction = 1 }
          else autoPositionRef.current = next
          track.scrollLeft = autoPositionRef.current
        }
      }
      previousTime = time
      frameId = window.requestAnimationFrame(animate)
    }

    frameId = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frameId)
  }, [landscape, movies.length])

  function startDrag(event) {
    if (!landscape || event.button !== 0) return
    const track = trackRef.current
    if (!track) return
    dragRef.current = { active: true, startX: event.clientX, scrollLeft: track.scrollLeft, moved: false, suppressClick: false }
    autoPositionRef.current = track.scrollLeft
  }

  function moveDrag(event) {
    const drag = dragRef.current
    const track = trackRef.current
    if (!drag.active || !track) return
    const distance = event.clientX - drag.startX
    if (Math.abs(distance) > 8 && !drag.moved) {
      drag.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
      event.currentTarget.classList.add('is-dragging')
    }
    if (drag.moved) {
      event.preventDefault()
      track.scrollLeft = drag.scrollLeft - distance
      autoPositionRef.current = track.scrollLeft
    }
  }

  function stopDrag() {
    if (!dragRef.current.active) return
    const suppressClick = dragRef.current.moved
    dragRef.current.active = false
    dragRef.current.suppressClick = suppressClick
    trackRef.current?.classList.remove('is-dragging')
    if (trackRef.current) autoPositionRef.current = trackRef.current.scrollLeft
    if (suppressClick) window.setTimeout(() => { dragRef.current.suppressClick = false }, 250)
  }

  function preventDraggedClick(event) {
    if (!dragRef.current.suppressClick) return
    event.preventDefault()
    event.stopPropagation()
    dragRef.current.suppressClick = false
  }

  return (
    <div className={`latest-carousel${canScrollRight ? ' has-next' : ''}`}>
      <div
        className={landscape ? 'latest-movie-track latest-movie-track--landscape' : 'latest-movie-track'}
        ref={trackRef}
        onScroll={updateNavigation}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onClickCapture={preventDraggedClick}
        onDragStart={(event) => { if (landscape) event.preventDefault() }}
      >
        {movies.map((movie) => <CategoryMovieCard key={movie.id} movie={movie} badge={getMovieBadge(movie, badgeType)} showSeriesStatus={showSeriesStatus} landscape={landscape} />)}
      </div>
      <div className="latest-carousel-controls" aria-label="Điều hướng phim">
        {!landscape && canScrollLeft && <button className="latest-carousel-arrow latest-carousel-arrow--left" type="button" aria-label="Phim trước" onClick={() => scrollMovies(trackRef.current, -1)}><span aria-hidden="true">←</span></button>}
        {!landscape && canScrollRight && <button className="latest-carousel-arrow latest-carousel-arrow--right" type="button" aria-label="Phim tiếp theo" onClick={() => scrollMovies(trackRef.current, 1)}><span aria-hidden="true">→</span></button>}
      </div>
    </div>
  )
}
