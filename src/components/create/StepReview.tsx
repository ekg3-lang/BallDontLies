import type { WizardData } from './StepMode';

const MODE_LABELS: Record<string, string> = {
  individual_performance: 'Individual Performance',
  team_vs_team: 'Team vs. Team',
  individual_random_teams: 'Individual — Random Teams',
};

const FORMAT_LABELS: Record<string, string> = {
  single_elimination: 'Single Elimination',
  double_elimination: 'Double Elimination',
  round_robin: 'Round Robin',
  free_play: 'Free Play',
  custom: 'Custom',
};

export function StepReview({ data }: { data: WizardData }) {
  const validParticipants = data.participants.filter((p) => p.name.trim());

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Confirm your setup before launching your public scoreboard and private admin link.
      </p>

      <div className="divide-y divide-slate-200 dark:divide-navy-700 rounded-xl border border-slate-200 dark:border-navy-700 bg-white/60 dark:bg-navy-900/40">
        <div className="p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Arena</div>
          <div className="font-semibold text-slate-900 dark:text-white">{data.name}</div>
          <div className="text-sm text-slate-600 dark:text-slate-300">
            {MODE_LABELS[data.mode] || '—'}
            {data.description ? ` · ${data.description}` : ''}
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Participants ({validParticipants.length})
          </div>
          <div className="text-sm text-slate-800 dark:text-slate-200">
            {validParticipants.map((p) => p.name.trim()).join(' · ')}
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Rules</div>
          <div className="text-sm text-slate-800 dark:text-slate-200 font-mono tabular-nums">
            K-Factor {data.k_factor} · Provisional {data.provisional_period} matches · Decay{' '}
            {data.elo_decay_enabled
              ? `-${data.elo_decay_rate} / ${data.elo_decay_threshold_days}d`
              : 'Off'}
          </div>
          {data.mode === 'individual_performance' && (
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Factors:{' '}
              {data.rating_factors.map((f) => `${f.name} (${f.weight}%)`).join(' · ')}
            </div>
          )}
        </div>

        <div className="p-4 space-y-1">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Season</div>
          <div className="text-sm text-slate-800 dark:text-slate-200">
            <span className="font-semibold">{data.season_name}</span> ·{' '}
            {FORMAT_LABELS[data.season_format] || '—'} · Starts {data.season_start_date}
          </div>
        </div>
      </div>
    </div>
  );
}
