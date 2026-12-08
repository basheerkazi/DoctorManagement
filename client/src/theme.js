// Light / dark theme. The choice is saved in this browser; with no saved choice the computer's own setting is used.
// index.html applies the theme before the page first draws, so there is no flash of the wrong colours.
import { useEffect, useState } from 'react'

const KEY = 'cd_theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')
const current = () => localStorage.getItem(KEY) || (media.matches ? 'dark' : 'light')
const apply = (t) => { document.documentElement.dataset.theme = t }

export function useTheme() {
  const [theme, setTheme] = useState(current)
  useEffect(() => {
    apply(theme)
    // Follow the computer's setting while the user has not picked one here
    const onChange = () => { if (!localStorage.getItem(KEY)) setTheme(current()) }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme])
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(KEY, next); setTheme(next)
  }
  return [theme, toggle]
}
