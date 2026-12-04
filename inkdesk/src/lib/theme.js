import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'inkdesk-theme';

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'dark';
  }

  if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }

  return 'dark';
}

function getSavedTheme() {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === 'light' || value === 'dark') {
      return value;
    }
    return null;
  } catch (error) {
    return null;
  }
}

function applyTheme(theme) {
  const root = document.documentElement;

  if (theme === null) {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', theme);
  }
}

// theme hook for inkdesk
export function useTheme() {
  const [preference, setPreference] = useState(getSavedTheme());
  const [theme, setTheme] = useState(() => {
    const saved = getSavedTheme();
    if (saved) {
      return saved;
    }
    return getSystemTheme();
  });

  useEffect(() => {
    applyTheme(preference);

    if (!preference) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, preference);
    } catch (error) {
      // ignore storage error
    }
  }, [preference]);

  useEffect(() => {
    if (preference) {
      return;
    }

    const query = window.matchMedia?.('(prefers-color-scheme: light)');
    if (!query) {
      return;
    }

    function handleChange(event) {
      if (event.matches) {
        setTheme('light');
      } else {
        setTheme('dark');
      }
    }

    query.addEventListener?.('change', handleChange);

    return () => {
      query.removeEventListener?.('change', handleChange);
    };
  }, [preference]);

  const toggle = useCallback(() => {
    let next = 'light';
    if (theme === 'light') {
      next = 'dark';
    }

    setTheme(next);
    setPreference(next);
  }, [theme]);

  return { theme, toggle };
}
