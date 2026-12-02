import { useEffect } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { CopyButton } from '@/components/ui/CopyButton';
import { QRCodeGenerator } from '@/components/extras/QRCodeGenerator';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { fireArenaCreatedConfetti } from '@/lib/confetti';
import { getBaseUrl } from '@/lib/utils';

export function StepSuccess({
  arena,
  arenaName,
}: {
  arena: {
    arena_id: string;
    admin_token: string;
    public_url: string;
    admin_url: string;
  };
  arenaName: string;
}) {
  const navigate = useNavigate();
  const base = getBaseUrl();
  const pubUrl = `${base}${arena.public_url}`;
  const admUrl = `${base}${arena.admin_url}`;

  useEffect(() => {
    fireArenaCreatedConfetti();
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      className="surface-card p-6 sm:p-8 space-y-6"
    >
      <div className="text-center space-y-2">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Your arena is live
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Share the public scoreboard with players and bookmark your private admin link.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-start">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Public Spectator Link
            </label>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-navy-900/70 border border-slate-200 dark:border-navy-700">
              <code className="flex-1 text-xs font-mono break-all text-ocean-700 dark:text-sunset-300">
                {pubUrl}
              </code>
              <CopyButton text={pubUrl} />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Private Admin Link
            </label>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-navy-900/70 border border-slate-200 dark:border-navy-700">
              <code className="flex-1 text-xs font-mono break-all text-ocean-700 dark:text-sunset-300">
                {admUrl}
              </code>
              <CopyButton text={admUrl} />
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                Save your admin link
              </p>
              <p className="text-amber-800 dark:text-amber-300 mt-0.5">
                This URL is the only key to log matches, edit players, and manage seasons. No accounts or passwords required.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center p-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-white/70 dark:bg-navy-900/50">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Public QR Code
          </span>
          <QRCodeGenerator url={pubUrl} arenaName={arenaName} />
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => navigate(arena.public_url)}
          className="btn-secondary"
        >
          View Public Leaderboard
        </button>
        <button
          type="button"
          onClick={() => navigate(arena.admin_url)}
          className="btn-primary"
        >
          Open Admin Console
          <ExternalLink className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}
