import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const next = theme === 'dark' ? 'light' : 'dark';
  const Icon = theme === 'dark' ? Sun : Moon;

  function toggle() {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('nw_theme', next); } catch { /* armazenamento bloqueado */ }
    setTheme(next);
  }

  return (
    <button type="button" className="icon-btn" onClick={toggle}
      aria-label={next === 'light' ? 'Usar tema claro' : 'Usar tema noturno'}>
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}