import { Plus, Trash2, Info } from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';
import type { WizardData } from './StepMode';

export function StepSettings({
  data,
  updateData,
}: {
  data: WizardData;
  updateData: (u: Partial<WizardData>) => void;
}) {
  const isA = data.mode === 'individual_performance';
  const isB = data.mode === 'team_vs_team';
  const isC = data.mode === 'individual_random_teams';
  const totalW = data.rating_factors.reduce((s, f) => s + f.weight, 0);

  const addF = () =>
    updateData({
      rating_factors: [
        ...data.rating_factors,
        { name: '', weight: Math.max(0, 100 - totalW), input_type: 'number' },
      ],
    });

  const removeF = (i: number) => {
    if (data.rating_factors.length <= 1) return;
    updateData({
      rating_factors: data.rating_factors.filter((_, idx) => idx !== i),
    });
  };

  const updateF = (i: number, field: string, val: string | number) => {
    const u = [...data.rating_factors];
    u[i] = { ...u[i], [field]: val };
    updateData({ rating_factors: u });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Rating Settings
        </h3>

        <div>
          <div className="flex items-center">
            <label className="input-label mb-0" htmlFor="k-factor-range">
              K-Factor: <span className="font-mono">{data.k_factor}</span>
            </label>
            <Tooltip text="Controls how much each match moves ratings. 16 is steady, 32 is standard, 64 creates big swings." />
          </div>
          <input
            id="k-factor-range"
            type="range"
            min="8"
            max="64"
            value={data.k_factor}
            onChange={(e) => updateData({ k_factor: parseInt(e.target.value, 10) })}
            className="w-full mt-2 accent-ocean-600 dark:accent-sunset-500"
          />
          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>8 (Stable)</span>
            <span>32 (Standard)</span>
            <span>64 (Volatile)</span>
          </div>
        </div>

        <div>
          <div className="flex items-center">
            <label className="input-label mb-0" htmlFor="prov-period">
              Provisional Period (matches)
            </label>
            <Tooltip text="During their first N matches, players have a 1.5x K-factor so new ratings calibrate faster." />
          </div>
          <input
            id="prov-period"
            type="number"
            min="0"
            max="50"
            value={data.provisional_period}
            onChange={(e) =>
              updateData({ provisional_period: parseInt(e.target.value, 10) || 0 })
            }
            className="input-field mt-1.5 w-32 font-mono tabular-nums"
          />
        </div>

        <div>
          <div className="flex items-center gap-3">
            <span className="input-label mb-0">ELO Decay</span>
            <button
              type="button"
              role="switch"
              aria-checked={data.elo_decay_enabled}
              onClick={() => updateData({ elo_decay_enabled: !data.elo_decay_enabled })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                data.elo_decay_enabled
                  ? 'bg-ocean-600 dark:bg-sunset-500'
                  : 'bg-slate-300 dark:bg-navy-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  data.elo_decay_enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          {data.elo_decay_enabled && (
            <div className="mt-3 p-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/50 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="input-label">Points lost per period</label>
                <input
                  type="number"
                  min="1"
                  value={data.elo_decay_rate}
                  onChange={(e) =>
                    updateData({ elo_decay_rate: parseInt(e.target.value, 10) || 10 })
                  }
                  className="input-field font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="input-label">Inactive days threshold</label>
                <input
                  type="number"
                  min="1"
                  value={data.elo_decay_threshold_days}
                  onChange={(e) =>
                    updateData({
                      elo_decay_threshold_days: parseInt(e.target.value, 10) || 14,
                    })
                  }
                  className="input-field font-mono tabular-nums"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/40">
          <Info className="w-4 h-4 text-ocean-600 dark:text-sunset-400 mt-0.5 shrink-0" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <strong>Tie Handling:</strong> Draws split the expected outcome 0.5 / 0.5, rewarding the lower-rated underdog slightly.
          </p>
        </div>
      </div>

      {isB && (
        <div className="pt-4 border-t border-slate-200 dark:border-navy-700 space-y-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Team Settings
          </h3>
          <div className="flex items-center gap-3">
            <span className="input-label mb-0">Match Value Weighting (e.g., Playoff 1.5x, Finals 2x)</span>
            <button
              type="button"
              role="switch"
              aria-checked={data.match_value_weighting_enabled}
              onClick={() =>
                updateData({
                  match_value_weighting_enabled: !data.match_value_weighting_enabled,
                })
              }
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                data.match_value_weighting_enabled
                  ? 'bg-ocean-600 dark:bg-sunset-500'
                  : 'bg-slate-300 dark:bg-navy-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  data.match_value_weighting_enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      )}

      {isC && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/40">
          <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
            Teammate-Adjusted Individual Rating
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            ELO is tracked per player even when teams shuffle every round. Winning alongside lower-rated teammates yields a larger boost; losing with higher-rated teammates yields a smaller drop.
          </p>
        </div>
      )}

      {isA && (
        <div className="pt-4 border-t border-slate-200 dark:border-navy-700 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Custom Rating Factors
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Define the stats that drive individual ELO updates. Weights must sum to 100%.
            </p>
          </div>
          <div className="space-y-2.5">
            {data.rating_factors.map((f, i) => (
              <div
                key={i}
                className="flex flex-wrap items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-white/60 dark:bg-navy-900/50"
              >
                <input
                  type="text"
                  value={f.name}
                  onChange={(e) => updateF(i, 'name', e.target.value)}
                  placeholder="Factor name (e.g., Points Scored)"
                  className="input-field flex-1 min-w-[160px]"
                />
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={f.weight}
                    onChange={(e) =>
                      updateF(i, 'weight', parseInt(e.target.value, 10) || 0)
                    }
                    className="input-field w-20 text-center font-mono tabular-nums"
                  />
                  <span className="text-sm text-slate-500">%</span>
                </div>
                <select
                  value={f.input_type}
                  onChange={(e) => updateF(i, 'input_type', e.target.value)}
                  className="select-field w-36"
                >
                  <option value="number">Number</option>
                  <option value="percentage">Percentage</option>
                  <option value="multiplier">Multiplier (1x–5x)</option>
                </select>
                <button
                  type="button"
                  onClick={() => removeF(i)}
                  disabled={data.rating_factors.length <= 1}
                  className="btn-ghost p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                  aria-label="Remove factor"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-4">
            <button type="button" onClick={addF} className="btn-secondary text-sm">
              <Plus className="w-4 h-4" />
              Add Factor
            </button>
            <span
              className={`text-sm font-mono tabular-nums font-medium ${
                Math.abs(totalW - 100) < 0.01
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              Total: {totalW}%{totalW < 100 ? ` (${100 - totalW}% left)` : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
