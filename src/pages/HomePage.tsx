import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, ExternalLink, KeyRound, Trash2 } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BeachBackground } from '@/components/layout/BeachBackground';
import { getRecentArenas, removeRecentArena, formatDate } from '@/lib/utils';
import type { RecentArenaEntry } from '@/types/database';

const MODE_NAMES: Record<string, string> = {
  team_vs_team: 'Team vs. Team',
  individual_random_teams: 'Random Teams',
  individual_performance: 'Individual Performance',
};

export default function HomePage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [showInput, setShowInput] = useState(false);
  const [recentArenas, setRecentArenas] = useState<RecentArenaEntry[]>([]);

  useEffect(() => {
    setRecentArenas(getRecentArenas());
  }, []);

  const openArena = () => {
    const trimmed = code.trim();
    if (!trimmed) return;
    const adminMatch = trimmed.match(/\/arena\/([a-f0-9-]+)\/admin\/([a-f0-9-]+)/i);
    if (adminMatch) {
      navigate(`/arena/${adminMatch[1]}/admin/${adminMatch[2]}`);
      return;
    }
    const pubMatch = trimmed.match(/\/arena\/([a-f0-9-]+)/i);
    if (pubMatch) {
      navigate(`/arena/${pubMatch[1]}`);
      return;
    }
    navigate(`/arena/${trimmed}`);
  };

  const handleRemoveRecent = (id: string) => {
    removeRecentArena(id);
    setRecentArenas(getRecentArenas());
  };

  return (
    <>
      <BeachBackground />
      <Header />
      <main className="relative z-10">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-24 pb-16">
          <div className="max-w-3xl mx-auto text-center">
            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              Your court. Your rules.{' '}
              <span className="text-ocean-600 dark:text-sunset-400">Your rankings.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed"
            >
              Spin up a live ELO leaderboard, tournament bracket, or stat-weighted rating arena in seconds. Share one link with players and manage everything from your private admin URL — no accounts required.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.14 }}
              className="mt-8 flex flex-col sm:flex-row gap-3 justify-center items-center"
            >
              <button
                type="button"
                onClick={() => navigate('/create')}
                className="btn-primary text-base px-7 py-3.5 group"
              >
                Create an Arena
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>

              {!showInput ? (
                <button
                  type="button"
                  onClick={() => setShowInput(true)}
                  className="btn-secondary text-base px-7 py-3.5"
                >
                  Open Existing Arena
                </button>
              ) : (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && openArena()}
                    placeholder="Paste arena link or ID..."
                    className="input-field sm:w-72"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={openArena}
                    disabled={!code.trim()}
                    className="btn-primary px-5 py-2.5"
                  >
                    Go
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        </section>

        {/* Recent Arenas (if any) */}
        {recentArenas.length > 0 && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-12">
            <div className="surface-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Your Recent Arenas
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Saved in this browser
                </span>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-navy-700">
                {recentArenas.map((arena) => (
                  <div
                    key={arena.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">
                        {arena.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                        <span>{MODE_NAMES[arena.mode] || arena.mode}</span>
                        <span aria-hidden="true">·</span>
                        <span>Visited {formatDate(arena.visitedAt)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/arena/${arena.id}`}
                        className="btn-secondary text-xs px-3 py-2"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Spectator View
                      </Link>
                      {arena.adminToken && (
                        <Link
                          to={`/arena/${arena.id}/admin/${arena.adminToken}`}
                          className="btn-primary text-xs px-3 py-2"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Admin
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveRecent(arena.id)}
                        className="btn-ghost p-2 text-slate-400 hover:text-rose-600"
                        aria-label={`Remove ${arena.name} from recent list`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Asymmetric Rating Modes Bento */}
        <section id="modes" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Three rating engines built for real play
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2 max-w-2xl">
              Pick the scoring math that matches how your group competes, from casual pickup nights to weighted rubrics.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 surface-card p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="text-xs font-medium text-ocean-700 dark:text-sunset-400 mb-2">
                  Team &amp; Pickup Formats
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Team vs. Team &amp; Shuffled Pickup Teams
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed max-w-xl">
                  Run classic team rivalries or shuffle players into fresh teams every game. In Random Teams mode, our teammate-adjusted ELO rewards players who carry weaker lineups and calibrates provisional newcomers faster.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-navy-700 text-sm">
                <div>
                  <div className="font-mono tabular-nums font-bold text-lg text-slate-900 dark:text-white">
                    1000
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Starting ELO</div>
                </div>
                <div>
                  <div className="font-mono tabular-nums font-bold text-lg text-slate-900 dark:text-white">
                    1.5x K
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Provisional boost
                  </div>
                </div>
                <div>
                  <div className="font-mono tabular-nums font-bold text-lg text-slate-900 dark:text-white">
                    Live
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Win probability odds
                  </div>
                </div>
              </div>
            </div>

            <div className="surface-card p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <div className="text-xs font-medium text-ocean-700 dark:text-sunset-400 mb-2">
                  Custom Stat Formulas
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Individual Performance
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  No head-to-head needed. Define weighted factors — points, accuracy percentages, or multipliers — and rank everyone against the session average.
                </p>
              </div>
              <Link
                to="/create"
                className="text-sm font-semibold text-ocean-700 dark:text-sunset-400 hover:underline inline-flex items-center gap-1"
              >
                Configure custom factors
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="surface-card p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
              From setup to scoreboard in three steps
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-navy-700">
              <div className="pt-4 md:pt-0 md:pr-6">
                <div className="text-sm font-bold text-ocean-600 dark:text-sunset-400 mb-1.5">
                  01. Configure Your Arena
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Name your league, pick a rating mode, paste in players or teams, and select Free Play, Round Robin, or an Elimination bracket.
                </p>
              </div>
              <div className="pt-4 md:pt-0 md:px-6">
                <div className="text-sm font-bold text-ocean-600 dark:text-sunset-400 mb-1.5">
                  02. Log Scores or Stats
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Use your private admin URL to record match scores, preview ELO swings before submitting, shuffle random teams, or log weighted stats.
                </p>
              </div>
              <div className="pt-4 md:pt-0 md:pl-6">
                <div className="text-sm font-bold text-ocean-600 dark:text-sunset-400 mb-1.5">
                  03. Share Live Standings
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Share the public link or printable QR code. Every tab updates automatically with ELO history charts, streaks, and tier rankings.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
