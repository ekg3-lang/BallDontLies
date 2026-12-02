import { Trash2 } from 'lucide-react';
import { EloChange } from '@/components/ui/EloChange';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatDateTime, cn } from '@/lib/utils';
import type { Arena, Participant, MatchWithDetails } from '@/types/database';

export function BracketView({
  matches,
  participants,
  arena,
  loading,
  isAdmin = false,
  onRecordScore,
  onDeleteMatch,
}: {
  matches: MatchWithDetails[];
  participants: Participant[];
  arena: Arena;
  loading: boolean;
  isAdmin?: boolean;
  onRecordScore?: (match: MatchWithDetails) => void;
  onDeleteMatch?: (matchId: string) => void;
}) {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner text="Loading bracket & results..." />
      </div>
    );
  }

  const pMap = new Map(participants.map((p) => [p.id, p]));
  const bracketMatches = matches.filter(
    (m) => m.bracket_round !== null && (m.status === 'scheduled' || m.status === 'completed')
  );
  const completed = matches.filter((m) => m.status === 'completed');

  const hasMultiRoundBracket =
    bracketMatches.some((m) => (m.bracket_round || 0) > 1) ||
    (bracketMatches.length > 0 && arena.mode !== 'individual_performance');

  const showBracketGrid =
    bracketMatches.length > 0 && bracketMatches.some((m) => (m.bracket_round || 0) > 1);

  if (showBracketGrid) {
    const rounds = new Map<number, MatchWithDetails[]>();
    bracketMatches.forEach((m) => {
      const r = m.bracket_round!;
      if (!rounds.has(r)) rounds.set(r, []);
      rounds.get(r)!.push(m);
    });

    const sortedRoundNumbers = Array.from(rounds.keys()).sort((a, b) => a - b);

    return (
      <div className="space-y-6">
        <div className="surface-card p-5 overflow-x-auto">
          <div className="flex gap-8 min-w-max pb-2">
            {sortedRoundNumbers.map((rn) => {
              const rm = rounds
                .get(rn)!
                .sort((a, b) => (a.bracket_position || 0) - (b.bracket_position || 0));
              const roundLabel =
                rn === sortedRoundNumbers[sortedRoundNumbers.length - 1] && rm.length === 1
                  ? 'Finals'
                  : `Round ${rn}`;

              return (
                <div key={rn} className="flex flex-col justify-around gap-4 min-w-[270px]">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 text-center">
                    {roundLabel}
                  </h3>
                  <div className="flex flex-col justify-around gap-4 flex-1">
                    {rm.map((match) => {
                      const t1 =
                        match.match_participants?.filter((mp) => mp.team_side === 'team1') || [];
                      const t2 =
                        match.match_participants?.filter((mp) => mp.team_side === 'team2') || [];
                      const getName = (t: typeof t1) =>
                        t
                          .map(
                            (mp) =>
                              mp.participants?.name ||
                              pMap.get(mp.participant_id)?.name ||
                              'TBD'
                          )
                          .join(' & ');
                      const done = match.status === 'completed';
                      const canScore = isAdmin && !done && t1.length > 0 && t2.length > 0;

                      return (
                        <div
                          key={match.id}
                          className={cn(
                            'rounded-xl border p-3 space-y-1.5',
                            done
                              ? 'bg-white dark:bg-navy-900/70 border-slate-200 dark:border-navy-600'
                              : 'bg-slate-50/70 dark:bg-navy-900/40 border-dashed border-slate-300 dark:border-navy-700'
                          )}
                        >
                          <div
                            className={cn(
                              'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-sm',
                              done &&
                                match.winner === 'team1' &&
                                'bg-emerald-50 dark:bg-emerald-950/30 font-semibold'
                            )}
                          >
                            <span
                              className={cn(
                                'truncate',
                                done && match.winner === 'team1'
                                  ? 'text-emerald-800 dark:text-emerald-300'
                                  : 'text-slate-800 dark:text-slate-200'
                              )}
                            >
                              {t1.length > 0 ? getName(t1) : 'TBD'}
                            </span>
                            <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                              {done && match.score_team1 !== null && (
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {match.score_team1}
                                </span>
                              )}
                              {done && t1[0] && t1[0].elo_change !== 0 && (
                                <EloChange change={t1[0].elo_change} size="sm" showIcon={false} />
                              )}
                            </div>
                          </div>

                          <div
                            className={cn(
                              'flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-sm',
                              done &&
                                match.winner === 'team2' &&
                                'bg-emerald-50 dark:bg-emerald-950/30 font-semibold'
                            )}
                          >
                            <span
                              className={cn(
                                'truncate',
                                done && match.winner === 'team2'
                                  ? 'text-emerald-800 dark:text-emerald-300'
                                  : 'text-slate-800 dark:text-slate-200'
                              )}
                            >
                              {t2.length > 0 ? getName(t2) : 'TBD'}
                            </span>
                            <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                              {done && match.score_team2 !== null && (
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {match.score_team2}
                                </span>
                              )}
                              {done && t2[0] && t2[0].elo_change !== 0 && (
                                <EloChange change={t2[0].elo_change} size="sm" showIcon={false} />
                              )}
                            </div>
                          </div>

                          {canScore && onRecordScore && (
                            <button
                              type="button"
                              onClick={() => onRecordScore(match)}
                              className="w-full mt-1 btn-primary text-xs py-1.5"
                            >
                              Record Score
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (completed.length === 0) {
    return (
      <div className="surface-card p-10 text-center">
        <p className="text-base font-semibold text-slate-900 dark:text-white">
          No completed matches yet
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {hasMultiRoundBracket
            ? 'Check the Matchups tab for upcoming games.'
            : 'Completed match results and ELO changes will appear here.'}
        </p>
      </div>
    );
  }

  return (
    <div className="surface-card divide-y divide-slate-200 dark:divide-navy-700 overflow-hidden">
      {completed.map((match) => {
        const t1 = match.match_participants?.filter((mp) => mp.team_side === 'team1') || [];
        const t2 = match.match_participants?.filter((mp) => mp.team_side === 'team2') || [];
        const getName = (t: typeof t1) =>
          t.map((mp) => mp.participants?.name || pMap.get(mp.participant_id)?.name || '?').join(' & ');

        return (
          <div key={match.id} className="p-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
              <div className="text-right min-w-0">
                <div
                  className={cn(
                    'text-sm sm:text-base truncate',
                    match.winner === 'team1'
                      ? 'font-bold text-emerald-700 dark:text-emerald-400'
                      : 'font-medium text-slate-800 dark:text-slate-200'
                  )}
                >
                  {getName(t1)}
                </div>
                <div className="flex justify-end gap-2 mt-0.5">
                  {t1.map((mp) => (
                    <EloChange key={mp.id} change={mp.elo_change} size="sm" />
                  ))}
                </div>
              </div>

              <div className="text-center px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-navy-900/70 font-mono tabular-nums">
                <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  {match.score_team1 ?? 0} - {match.score_team2 ?? 0}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {formatDateTime(match.match_date)}
                </div>
              </div>

              <div className="text-left min-w-0">
                <div
                  className={cn(
                    'text-sm sm:text-base truncate',
                    match.winner === 'team2'
                      ? 'font-bold text-emerald-700 dark:text-emerald-400'
                      : 'font-medium text-slate-800 dark:text-slate-200'
                  )}
                >
                  {getName(t2)}
                </div>
                <div className="flex justify-start gap-2 mt-0.5">
                  {t2.map((mp) => (
                    <EloChange key={mp.id} change={mp.elo_change} size="sm" />
                  ))}
                </div>
              </div>
            </div>

            {isAdmin && onDeleteMatch && (
              <button
                type="button"
                onClick={() => onDeleteMatch(match.id)}
                className="btn-ghost p-2 text-slate-400 hover:text-rose-600 shrink-0"
                title="Delete match and revert ELO"
                aria-label="Delete match"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
