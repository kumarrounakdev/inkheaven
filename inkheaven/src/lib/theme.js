import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'inkheaven-theme'

function systemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark'
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function storedTheme() {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function applyTheme(theme) {
  const root = document.documentElement
  if (theme === null) {
    root.removeAttribute('data-theme')
  } else {
    root.setAttribute('data-theme', theme)
  }
}

/**
 * Theme state shared by the desktop dock and mobile nav.
 *
 * With no explicit choice, `data-theme` is left unset so CSS follows the
 * system preference on first paint (no flash). Choosing a theme writes the
 * attribute and persists it; "system" is represented by clearing both.
 */
export function useTheme() {
  const [preference, setPreference] = useState(storedTheme)
  const [theme, setTheme] = useState(() => storedTheme() || systemTheme())

  useEffect(() => {
    applyTheme(preference)
    if (!preference) return
    try {
      window.localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      // Private browsing / storage disabled — the toggle still works in-session.
    }
  }, [preference])

  useEffect(() => {
    if (preference) return
    const query = window.matchMedia?.('(prefers-color-scheme: light)')
    if (!query) return
    const onChange = (event) => setTheme(event.matches ? 'light' : 'dark')
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [preference])

  const toggle = useCallback(() => {
    const next = (theme === 'dark' ? 'light' : 'dark')
    setTheme(next)
    setPreference(next)
  }, [theme])

  return { theme, toggle }
}
