import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="relative mt-20 no-print border-t border-slate-200/70 dark:border-navy-700/70 bg-sand-100/80 dark:bg-navy-900/85 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-900 dark:text-white">Ball Don&apos;t Lie</span>
          <span aria-hidden="true">·</span>
          <span>Your court. Your rules. Your rankings.</span>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Home
          </Link>
          <Link
            to="/create"
            className="hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Create an Arena
          </Link>
        </div>
      </div>
    </footer>
  );
}
