import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, Volume2, VolumeX } from 'lucide-react';
import { useTheme } from '@/stores/theme';
import { useSound } from '@/stores/sound';

export function Header() {
  const { isDark, toggle } = useTheme();
  const { enabled: soundEnabled, toggle: toggleSound } = useSound();
  const location = useLocation();

  return (
    <header className="sticky top-0 z-40 no-print border-b border-slate-200/70 dark:border-navy-700/80 bg-white/80 dark:bg-navy-900/85 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 hover:text-ocean-600 dark:hover:text-sunset-400 transition-colors"
        >
          Ball Don&apos;t Lie
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <Link
            to="/"
            className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors ${
              location.pathname === '/' ? 'text-ocean-600 dark:text-sunset-400 font-semibold' : ''
            }`}
          >
            Home
          </Link>
          <Link
            to="/create"
            className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors ${
              location.pathname === '/create'
                ? 'text-ocean-600 dark:text-sunset-400 font-semibold'
                : ''
            }`}
          >
            Create Arena
          </Link>
          <a
            href="/#how-it-works"
            className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            How It Works
          </a>
          <a
            href="/#modes"
            className="whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Rating Modes
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleSound}
            className="btn-ghost p-2 rounded-lg"
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound effects on' : 'Sound effects off'}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-ocean-600 dark:text-sunset-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>
          <button
            type="button"
            onClick={toggle}
            className="btn-ghost p-2 rounded-lg"
            aria-label={isDark ? 'Switch to light coastal mode' : 'Switch to twilight mode'}
            title={isDark ? 'Twilight Mode' : 'Coastal Day Mode'}
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-sunset-400" />
            ) : (
              <Moon className="w-4 h-4 text-ocean-600" />
            )}
          </button>
          <Link to="/create" className="btn-primary text-sm px-4 py-2">
            New Arena
          </Link>
        </div>
      </div>
    </header>
  );
}
