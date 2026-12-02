import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BeachBackground } from '@/components/layout/BeachBackground';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EloTierBadge } from '@/components/ui/EloTierBadge';
import { EloChange } from '@/components/ui/EloChange';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { EloChart } from '@/components/arena/EloChart';
import { formatDateTime } from '@/lib/utils';
import { calculateStreak } from '@/lib/elo';
import type { Participant, EloHistory, Match, MatchParticipant } from '@/types/database';

interface MatchHistoryItem extends MatchParticipant {
  matches: Match | null;
}

export default function PlayerProfilePage() {
  const { arenaId = '', participantId = '' } = useParams<{
    arenaId: string;
    participantId: string;
  }>();

  const [participant, setParticipant] = useState<Participant | null>(null);
  const [arenaName, setArenaName] = useState('');
  const [eloHistory, setEloHistory] = useState<EloHistory[]>([]);
  const [matchHistory, setMatchHistory] = useState<MatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const r = await fetch(`/api/arenas/${arenaId}/participants/${participantId}`);
        if (!r.ok) throw new Error();
        const d = await r.json();
        if (!active) return;
        setParticipant(d.participant);
        setArenaName(d.arena_name || 'Arena');
        setEloHistory(d.elo_history || []);
        setMatchHistory(d.match_history || []);
      } catch {
        // leave null
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [arenaId, participantId]);

  if (loading) {
    return (
      <>
        <BeachBackground />
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <LoadingSpinner text="Loading player stats..." />
        </div>
      </>
    );
  }

  if (!participant) {
    return (
      <>
        <BeachBackground />
        <Header />
        <div className="flex items-center justify-center min-h-[60vh] px-4">
          <div className="surface-card p-8 text-center max-w-md space-y-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Player not found
            </h2>
            <Link to={`/arena/${arenaId}`} className="btn-primary text-sm">
              Back to Arena
            </Link>
          </div>
        </div>
      </>
    );
  }

  const total = participant.wins + participant.losses + participant.ties;
  const winRate = total > 0 ? Math.round((participant.wins / total) * 100) : 0;
  const completedMatches = matchHistory.filter((m) => m.matches?.status === 'completed');
  const recentResults = completedMatches.slice(0, 20).map((m) =>
    m.elo_change > 0 ? ('win' as const) : m.elo_change < 0 ? ('loss' as const) : ('tie' as const)
  );
  const streak = calculateStreak(recentResults);

  return (
    <>
      <BeachBackground />
      <Header />
      <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <Link
          to={`/arena/${arenaId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {arenaName}
        </Link>

        <div className="surface-card p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {participant.name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <EloTierBadge elo={participant.current_elo} showFlavor />
                {streak.type && streak.count > 1 && (
                  <span
                    className={`text-xs font-mono font-semibold ${
                      streak.type === 'W'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : streak.type === 'L'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-500'
                    }`}
                  >
                    · {streak.count}
                    {streak.type} Streak
                  </span>
                )}
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white">
                <AnimatedCounter value={participant.current_elo} />
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Current ELO</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mt-6 pt-6 border-t border-slate-200 dark:border-navy-700">
            {[
              { label: 'Games', value: total },
              { label: 'Wins', value: participant.wins },
              { label: 'Losses', value: participant.losses },
              { label: 'Ties', value: participant.ties },
              { label: 'Win Rate', value: `${winRate}%` },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {stat.value}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
            ELO Progression
          </h2>
          <EloChart eloHistory={eloHistory} />
        </div>

        <div className="surface-card p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
            Match History
          </h2>
          {completedMatches.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
              No completed matches yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-navy-700">
              {completedMatches.map((m) => {
                const badgeChar = m.elo_change > 0 ? 'W' : m.elo_change < 0 ? 'L' : 'T';
                const badgeColor =
                  m.elo_change > 0
                    ? 'bg-emerald-600'
                    : m.elo_change < 0
                      ? 'bg-rose-600'
                      : 'bg-slate-400';

                return (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-mono font-bold shrink-0 ${badgeColor}`}
                      >
                        {badgeChar}
                      </div>
                      <div>
                        <div className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          Score: {m.matches?.score_team1 ?? 0} - {m.matches?.score_team2 ?? 0}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {m.matches?.match_date ? formatDateTime(m.matches.match_date) : ''}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <EloChange change={m.elo_change} size="md" />
                      <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {m.elo_before} → {m.elo_after}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
