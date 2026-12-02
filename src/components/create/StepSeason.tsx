import { cn } from '@/lib/utils';
import type { SeasonFormat } from '@/types/database';
import type { WizardData } from './StepMode';

const FORMATS: { value: SeasonFormat; label: string; desc: string }[] = [
  {
    value: 'free_play',
    label: 'Free Play',
    desc: 'Log matches flexibly as they happen with no fixed schedule.',
  },
  {
    value: 'round_robin',
    label: 'Round Robin',
    desc: 'Everyone plays everyone once; schedule auto-generated at launch.',
  },
  {
    value: 'single_elimination',
    label: 'Single Elimination',
    desc: 'Bracket tournament where winners advance and one loss eliminates.',
  },
  {
    value: 'double_elimination',
    label: 'Double Elimination',
    desc: 'Extended tournament bracket with championship round.',
  },
  {
    value: 'custom',
    label: 'Custom',
    desc: 'Admin schedules and pairs every matchup manually.',
  },
];

export function StepSeason({
  data,
  updateData,
}: {
  data: WizardData;
  updateData: (u: Partial<WizardData>) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <label className="input-label" htmlFor="season-name">
          Season Name <span className="text-rose-500">*</span>
        </label>
        <input
          id="season-name"
          type="text"
          value={data.season_name}
          onChange={(e) => updateData({ season_name: e.target.value })}
          placeholder="e.g., Summer League 2026"
          className="input-field"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="input-label" htmlFor="season-start">
            Start Date
          </label>
          <input
            id="season-start"
            type="date"
            value={data.season_start_date}
            onChange={(e) => updateData({ season_start_date: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="input-label" htmlFor="season-end">
            End Date (optional)
          </label>
          <input
            id="season-end"
            type="date"
            value={data.season_end_date}
            onChange={(e) => updateData({ season_end_date: e.target.value })}
            className="input-field"
          />
        </div>
      </div>

      <div>
        <span className="input-label">
          Match Format <span className="text-rose-500">*</span>
        </span>
        <div className="space-y-2 mt-2">
          {FORMATS.map((f) => {
            const active = data.season_format === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => updateData({ season_format: f.value })}
                className={cn(
                  'w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer',
                  active
                    ? 'border-ocean-600 dark:border-sunset-500 bg-ocean-50/80 dark:bg-sunset-900/20'
                    : 'border-slate-200 dark:border-navy-700 bg-white/60 dark:bg-navy-900/40 hover:border-slate-300 dark:hover:border-navy-600'
                )}
              >
                <div className="font-semibold text-sm text-slate-900 dark:text-white">
                  {f.label}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{f.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
