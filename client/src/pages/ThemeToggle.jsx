import { useTheme } from '../theme'
import Icon from './Icons'

// Switches between light and dark mode
export default function ThemeToggle({ className = '' }) {
  const [theme, toggle] = useTheme()
  const dark = theme === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <button type="button" className={'theme-toggle ' + className} onClick={toggle} title={label} aria-label={label}>
      <Icon name={dark ? 'sun' : 'moon'} size={18} />
    </button>
  )
}
