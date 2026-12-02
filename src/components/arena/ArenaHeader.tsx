import { formatDate } from '@/lib/utils';
import type { Arena, Season } from '@/types/database';

const MODE_LABELS: Record<string, string> = {
  individual_performance: 'Individual Performance',
  team_vs_team: 'Team vs. Team',
  individual_random_teams: 'Individual — Random Teams',
};

export function ArenaHeader({
  arena,
  seasons,
  activeSeason,
  selectedSeasonId,
  onSeasonChange,
  isAdmin,
}: {
  arena: Arena;
  seasons: Season[];
  activeSeason: Season | null;
  selectedSeasonId?: string;
  onSeasonChange: (id: string) => void;
  isAdmin?: boolean;
}) {
  const currentSeason = seasons.find((s) => s.id === selectedSeasonId) || activeSeason;

  return (
    <div className="surface-card p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{MODE_LABELS[arena.mode] || arena.mode}</span>
            {currentSeason && (
              <>
                <span aria-hidden="true">·</span>
                <span className={currentSeason.is_active ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : ''}>
                  {currentSeason.is_active ? 'Active Season' : 'Past Season'}
                </span>
              </>
            )}
            {isAdmin && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-ocean-700 dark:text-sunset-400 font-semibold">
                  Admin Access
                </span>
              </>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {arena.name}
          </h1>
          {arena.description && (
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 max-w-3xl">
              {arena.description}
            </p>
          )}
        </div>

        {seasons.length > 1 && (
          <div className="shrink-0">
            <select
              value={selectedSeasonId || activeSeason?.id || ''}
              onChange={(e) => onSeasonChange(e.target.value)}
              className="select-field text-sm py-2"
              aria-label="Select season"
            >
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.is_active ? ' (Active)' : ''}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {currentSeason && (
        <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-navy-700 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {currentSeason.name}
          </span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{currentSeason.format.replace(/_/g, ' ')}</span>
          <span aria-hidden="true">·</span>
          <span>Started {formatDate(currentSeason.start_date)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">K={arena.k_factor}</span>
        </div>
      )}
    </div>
  );
}
