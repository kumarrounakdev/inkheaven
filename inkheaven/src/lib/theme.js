import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'inkheaven-theme'

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'dark'
  }

  const isLight = window.matchMedia('(prefers-color-scheme: light)').matches
  if (isLight) {
    return 'light'
  }

  return 'dark'
}

function getSavedTheme() {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    if (value === 'light' || value === 'dark') {
      return value
    }
    return null
  } catch (error) {
    return null
  }
}

function applyTheme(theme) {
  const root = document.documentElement

  if (theme === null) {
    // remove data-theme so css can use system theme
    root.removeAttribute('data-theme')
  } else {
    root.setAttribute('data-theme', theme)
  }
}

// hook for theme toggle
export function useTheme() {
  const [preference, setPreference] = useState(getSavedTheme())
  const [theme, setTheme] = useState(() => {
    const saved = getSavedTheme()
    if (saved) {
      return saved
    }
    return getSystemTheme()
  })

  useEffect(() => {
    applyTheme(preference)

    if (!preference) {
      return
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, preference)
    } catch (error) {
      // localStorage might not work in private mode
    }
  }, [preference])

  useEffect(() => {
    if (preference) {
      return
    }

    const query = window.matchMedia?.('(prefers-color-scheme: light)')
    if (!query) {
      return
    }

    function handleChange(event) {
      if (event.matches) {
        setTheme('light')
      } else {
        setTheme('dark')
      }
    }

    query.addEventListener?.('change', handleChange)

    return () => {
      query.removeEventListener?.('change', handleChange)
    }
  }, [preference])

  const toggle = useCallback(() => {
    let nextTheme = 'light'
    if (theme === 'light') {
      nextTheme = 'dark'
    }

    setTheme(nextTheme)
    setPreference(nextTheme)
  }, [theme])

  return { theme, toggle }
}
