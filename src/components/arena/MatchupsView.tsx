import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { predictWinProbability, predictEloChanges } from '@/lib/elo';
import type { Arena, Participant, MatchWithDetails } from '@/types/database';

export function MatchupsView({
  matches,
  participants,
  arena,
  loading,
  isAdmin = false,
  onRecordScore,
}: {
  matches: MatchWithDetails[];
  participants: Participant[];
  arena: Arena;
  loading: boolean;
  isAdmin?: boolean;
  onRecordScore?: (match: MatchWithDetails) => void;
}) {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner text="Loading matchups..." />
      </div>
    );
  }

  const pMap = new Map(participants.map((p) => [p.id, p]));
  const scheduled = matches.filter((m) => {
    if (m.status !== 'scheduled') return false;
    const t1 = m.match_participants?.filter((mp) => mp.team_side === 'team1') || [];
    const t2 = m.match_participants?.filter((mp) => mp.team_side === 'team2') || [];
    return t1.length > 0 && t2.length > 0;
  });

  if (scheduled.length === 0) {
    return (
      <div className="surface-card p-10 text-center">
        <p className="text-base font-semibold text-slate-900 dark:text-white">
          No upcoming matchups on deck
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Scheduled Round Robin, Elimination, or queued matches will show win odds and ELO stakes here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {scheduled.map((match) => {
        const t1 = match.match_participants?.filter((mp) => mp.team_side === 'team1') || [];
        const t2 = match.match_participants?.filter((mp) => mp.team_side === 'team2') || [];
        const t1Names = t1.map(
          (mp) => mp.participants?.name || pMap.get(mp.participant_id)?.name || 'TBD'
        );
        const t2Names = t2.map(
          (mp) => mp.participants?.name || pMap.get(mp.participant_id)?.name || 'TBD'
        );
        const elo1 =
          t1.length > 0
            ? t1.reduce((s, mp) => s + (pMap.get(mp.participant_id)?.current_elo || 1000), 0) /
              t1.length
            : 1000;
        const elo2 =
          t2.length > 0
            ? t2.reduce((s, mp) => s + (pMap.get(mp.participant_id)?.current_elo || 1000), 0) /
              t2.length
            : 1000;
        const pred = predictWinProbability(elo1, elo2);
        const ep = predictEloChanges(elo1, elo2, arena.k_factor, match.match_weight);

        return (
          <div key={match.id} className="surface-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <div className="text-center sm:text-left">
                  <div className="text-lg font-bold text-slate-900 dark:text-white">
                    {t1Names.join(' & ')}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-ocean-700 dark:text-sunset-400 font-semibold mt-0.5">
                    {Math.round(elo1)} ELO
                  </div>
                </div>
                <div className="text-xs font-bold tracking-wider text-slate-400 px-2">VS</div>
                <div className="text-center sm:text-right">
                  <div className="text-lg font-bold text-slate-900 dark:text-white">
                    {t2Names.join(' & ')}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-ocean-700 dark:text-sunset-400 font-semibold mt-0.5">
                    {Math.round(elo2)} ELO
                  </div>
                </div>
              </div>

              {isAdmin && onRecordScore && (
                <button
                  type="button"
                  onClick={() => onRecordScore(match)}
                  className="btn-primary text-xs px-4 py-2 shrink-0"
                >
                  Record Score
                </button>
              )}
            </div>

            <div className="mt-4">
              <div className="flex justify-between text-xs font-mono tabular-nums font-semibold mb-1.5">
                <span className="text-ocean-700 dark:text-sunset-400">
                  {pred.team1Probability}%
                </span>
                <span className="font-sans text-slate-500 dark:text-slate-400 font-medium">
                  Win Probability
                </span>
                <span className="text-ocean-700 dark:text-sunset-400">
                  {pred.team2Probability}%
                </span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-navy-700">
                <div
                  className="bg-ocean-600 dark:bg-sunset-500 transition-all duration-300"
                  style={{ width: `${pred.team1Probability}%` }}
                />
                <div
                  className="bg-ocean-300 dark:bg-sunset-300/70 transition-all duration-300"
                  style={{ width: `${pred.team2Probability}%` }}
                />
              </div>
            </div>

            <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-navy-700 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  If {t1Names[0]} wins:
                </span>
                <span className="font-mono tabular-nums flex gap-2">
                  <span className="elo-gain">
                    {ep.ifTeam1Wins.change1 >= 0 ? '+' : ''}
                    {ep.ifTeam1Wins.change1}
                  </span>
                  <span className="text-slate-300 dark:text-navy-600">/</span>
                  <span className="elo-loss">{ep.ifTeam1Wins.change2}</span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">
                  If {t2Names[0]} wins:
                </span>
                <span className="font-mono tabular-nums flex gap-2">
                  <span className="elo-loss">{ep.ifTeam2Wins.change1}</span>
                  <span className="text-slate-300 dark:text-navy-600">/</span>
                  <span className="elo-gain">
                    {ep.ifTeam2Wins.change2 >= 0 ? '+' : ''}
                    {ep.ifTeam2Wins.change2}
                  </span>
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
