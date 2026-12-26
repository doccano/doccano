import { useEffect, useState } from 'react'

const themeKey = 'doccano.theme'
const colorScheme = '(prefers-color-scheme: dark)'
export const themeOptions = ['system', 'dark', 'light'] as const
type Theme = (typeof themeOptions)[number]

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(themeKey)
    if (saved === 'system' || saved === 'dark' || saved === 'light') return saved

    const legacy = localStorage.getItem('dark')
    if (legacy === 'true') return 'dark'
    if (legacy === 'false') return 'light'
  } catch {
    // Device preference is available when storage is blocked.
  }
  return 'system'
}

export function useThemePreference() {
  const [theme, setTheme] = useState(readTheme)
  const [systemDark, setSystemDark] = useState(() => matchMedia(colorScheme).matches)
  const isDark = theme === 'dark' || (theme === 'system' && systemDark)

  useEffect(() => {
    const media = matchMedia(colorScheme)
    function syncSystem() {
      setSystemDark(media.matches)
    }
    function syncStorage(event: StorageEvent) {
      if (
        event.storageArea === localStorage &&
        (event.key === themeKey || event.key === 'dark' || event.key === null)
      ) {
        setTheme(readTheme())
      }
    }
    syncSystem()
    media.addEventListener('change', syncSystem)
    window.addEventListener('storage', syncStorage)
    return () => {
      media.removeEventListener('change', syncSystem)
      window.removeEventListener('storage', syncStorage)
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  function selectTheme(value: string) {
    if (value !== 'system' && value !== 'dark' && value !== 'light') return
    setTheme(value)
    try {
      localStorage.setItem(themeKey, value)
    } catch {
      // The current page can still switch themes without storage.
    }
  }

  return { theme, isDark, selectTheme }
}
