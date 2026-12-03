import { useEffect, useRef, useState, useCallback } from 'react'
import { useTheme } from '../../lib/theme'
import './Navbar.css'

const desktopLinks = [
  { id: 'work', label: 'Work', anchor: '#work' },
  { id: 'styles', label: 'Styles', anchor: '#styles' },
  { id: 'artist', label: 'Artist', anchor: '#artist' },
  { id: 'process', label: 'Process', anchor: '#process' },
  { id: 'faq', label: 'FAQ', anchor: '#faq' },
]

const mobileLinks = [
  { id: 'top', label: 'Home', icon: 'home' },
  { id: 'work', label: 'Work', icon: 'work' },
  { id: 'styles', label: 'Styles', icon: 'styles' },
  { id: 'artist', label: 'Artist', icon: 'artist' },
  { id: 'faq', label: 'FAQ', icon: 'faq' },
  { id: 'booking', label: 'Booking', icon: 'booking' },
]

function Icon({ name }) {
  const paths = {
    home: (
      <>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
      </>
    ),
    work: (
      <>
        <path d="M20 13.5H4v6h16z" />
        <path d="M8 13.5v-4a4 4 0 0 1 8 0v4" />
      </>
    ),
    styles: (
      <>
        <circle cx="12" cy="10" r="3" />
        <path d="M10 13l-3 7M14 13l3 7" />
      </>
    ),
    artist: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c.8-3.4 3.6-5 7-5s6.2 1.6 7 5" />
      </>
    ),
    faq: (
      <>
        <circle cx="12" cy="12" r="2.5" />
        <path d="M9.1 9.2a3.5 3.5 0 0 1 5.8 2.3c0 1.2-.9 2-2 2h-.5" />
        <path d="M11.8 16.5h.4" />
      </>
    ),
    booking: (
      <>
        <rect x="6" y="4" width="12" height="16" rx="2" />
        <path d="M9 4V2m6 2V2M8 11h8M8 15h5" />
      </>
    ),
  }

  return (
    <svg className="mob__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

function ThemeIcon({ theme, className }) {
  if (theme === 'dark') {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    )
  }

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />
    </svg>
  )
}

function Navbar() {
  const { theme, toggle } = useTheme()
  const dockerRef = useRef(null)
  const [active, setActive] = useState('top')
  const reduced = useRef(false)
  const lastPassed = useRef('top')

  useEffect(() => {
    // check if user prefers reduced motion
    if (typeof window !== 'undefined' && window.matchMedia) {
      reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }
  }, [])

  useEffect(() => {
    const ids = ['top']
    for (let i = 0; i < desktopLinks.length; i++) {
      ids.push(desktopLinks[i].id)
    }
    ids.push('booking')

    const visible = new Map()
    const observed = new Set()

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visible.set(entry.target.id, entry.intersectionRatio)
          } else {
            visible.delete(entry.target.id)
          }
        }

        let best = null
        let bestRatio = 0

        for (const [id, ratio] of visible) {
          if (ratio > bestRatio) {
            bestRatio = ratio
            best = id
          }
        }

        if (best) {
          lastPassed.current = best
        }

        if (best) {
          setActive(best)
        } else {
          setActive(lastPassed.current)
        }
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    )

    function syncObserved() {
      for (const id of ids) {
        if (observed.has(id)) continue
        const el = document.getElementById(id)
        if (el) {
          observed.add(id)
          observer.observe(el)
        }
      }
    }

    syncObserved()

    // watch for new sections getting added later
    const mutations = new MutationObserver(syncObserved)
    mutations.observe(document.body, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      mutations.disconnect()
    }
  }, [])

  const handleDockMove = useCallback((e) => {
    if (reduced.current) return
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none)').matches) return

    const dock = dockerRef.current
    if (!dock) return

    const links = dock.querySelectorAll('.dock__link, .dock__cta, .dock__theme')
    const rect = dock.getBoundingClientRect()
    const cursorX = e.clientX

    for (const link of links) {
      const linkRect = link.getBoundingClientRect()
      const linkCenter = linkRect.left + linkRect.width / 2
      const distance = Math.abs(linkCenter - cursorX)
      const maxDist = rect.width * 0.6
      let t = 1 - distance / maxDist
      if (t < 0) t = 0

      const scale = 1 + t * 0.16
      link.style.setProperty('--s', scale.toFixed(3))
    }
  }, [])

  const handleDockLeave = useCallback(() => {
    const dock = dockerRef.current
    if (!dock) return

    const links = dock.querySelectorAll('.dock__link, .dock__cta, .dock__theme')
    links.forEach((link) => {
      link.style.setProperty('--s', '1')
    })
  }, [])

  return (
    <>
      <nav className="dock" aria-label="Primary" ref={dockerRef}>
        <div className="dock__inner" onMouseMove={handleDockMove} onMouseLeave={handleDockLeave}>
          <a className="dock__brand" href="#top">Inkheaven</a>
          <span className="dock__divider" aria-hidden="true" />

          <ul className="dock__list">
            {desktopLinks.map((link) => {
              const isActive = active === link.id

              return (
                <li key={link.id} className="dock__item">
                  <a
                    className={isActive ? 'dock__link is-active' : 'dock__link'}
                    href={link.anchor}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    {link.label}
                  </a>
                </li>
              )
            })}
          </ul>

          <span className="dock__divider" aria-hidden="true" />

          <button
            type="button"
            className="dock__theme"
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={theme === 'light'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            <ThemeIcon theme={theme} />
          </button>

          <a className="dock__cta" href="#booking">Book</a>
        </div>
      </nav>

      <nav className="mob" aria-label="Primary mobile">
        <div className="mob__inner">
          {mobileLinks.map((link) => {
            const isActive = active === link.id

            return (
              <a
                key={link.id}
                className={isActive ? 'mob__link is-active' : 'mob__link'}
                href={'#' + link.id}
                aria-label={link.label}
                aria-current={isActive ? 'true' : undefined}
              >
                <Icon name={link.icon} />
                <span className="mob__label">{link.label}</span>
              </a>
            )
          })}

          <button
            type="button"
            className="mob__link mob__theme"
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={theme === 'light'}
          >
            <ThemeIcon theme={theme} className="mob__icon" />
            <span className="mob__label">Theme</span>
          </button>
        </div>
      </nav>
    </>
  )
}

export default Navbar
