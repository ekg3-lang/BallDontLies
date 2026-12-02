import { Link } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { BeachBackground } from '@/components/layout/BeachBackground';

export default function NotFoundPage() {
  return (
    <>
      <BeachBackground />
      <Header />
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="surface-card p-8 text-center max-w-md space-y-4">
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Foul ball!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This arena or page doesn&apos;t exist. Double-check the URL or start a fresh one.
          </p>
          <div className="pt-2">
            <Link to="/" className="btn-primary">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
