import { useEffect } from 'react'
import { useSettingsStore } from '../stores/settings-store'

/**
 * Hook that applies the theme to the document root.
 *
 * - 'system': follows OS preference via matchMedia
 * - 'light': forces light mode
 * - 'dark': forces dark mode
 */
export function useTheme(): void {
  const theme = useSettingsStore((state) => state.theme)

  useEffect(() => {
    const root = document.documentElement

    const applyTheme = (isDark: boolean) => {
      if (isDark) {
        root.classList.add('dark')
        root.classList.remove('light')
      } else {
        root.classList.add('light')
        root.classList.remove('dark')
      }
    }

    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      applyTheme(mediaQuery.matches)

      const handler = (e: MediaQueryListEvent) => applyTheme(e.matches)
      mediaQuery.addEventListener('change', handler)
      return () => mediaQuery.removeEventListener('change', handler)
    } else {
      applyTheme(theme === 'dark')
    }
  }, [theme])
}
