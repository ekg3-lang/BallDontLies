import React from 'react';
import { Users, User, Shuffle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ArenaMode } from '@/types/database';

export interface WizardData {
  name: string;
  description: string;
  mode: ArenaMode | '';
  participants: { name: string }[];
  k_factor: number;
  provisional_period: number;
  elo_decay_enabled: boolean;
  elo_decay_rate: number;
  elo_decay_threshold_days: number;
  match_value_weighting_enabled: boolean;
  rating_factors: {
    name: string;
    weight: number;
    input_type: 'number' | 'percentage' | 'multiplier';
  }[];
  season_name: string;
  season_start_date: string;
  season_end_date: string;
  season_format: string;
}

const MODES: {
  value: ArenaMode;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    value: 'team_vs_team',
    label: 'Team vs. Team',
    desc: 'Classic head-to-head matchups — teams or solo competitors face off and ELO adjusts based on opponent rating.',
    icon: <Users className="w-5 h-5" />,
  },
  {
    value: 'individual_random_teams',
    label: 'Individual Rating, Random Teams',
    desc: 'Players shuffle into new teams each round. Ratings adjust per individual based on teammates and opponents.',
    icon: <Shuffle className="w-5 h-5" />,
  },
  {
    value: 'individual_performance',
    label: 'Individual Performance',
    desc: 'Rate individuals using weighted custom stats (goals, accuracy, rubric score). Ideal for fitness, drills, or academics.',
    icon: <User className="w-5 h-5" />,
  },
];

export function StepMode({
  data,
  updateData,
}: {
  data: WizardData;
  updateData: (u: Partial<WizardData>) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <label className="input-label" htmlFor="arena-name">
          Arena Name <span className="text-rose-500">*</span>
        </label>
        <input
          id="arena-name"
          type="text"
          value={data.name}
          onChange={(e) => updateData({ name: e.target.value })}
          placeholder="e.g., Sunday Beach Volleyball"
          className="input-field"
          maxLength={100}
          autoFocus
        />
      </div>

      <div>
        <label className="input-label" htmlFor="arena-desc">
          Description (optional)
        </label>
        <textarea
          id="arena-desc"
          value={data.description}
          onChange={(e) => updateData({ description: e.target.value })}
          placeholder="What's this arena all about?"
          className="input-field resize-none h-20"
          maxLength={500}
        />
      </div>

      <div>
        <span className="input-label">
          Arena Mode <span className="text-rose-500">*</span>
        </span>
        <div className="space-y-3 mt-2">
          {MODES.map((mode) => {
            const active = data.mode === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => updateData({ mode: mode.value })}
                className={cn(
                  'w-full text-left p-4 rounded-xl border transition-colors cursor-pointer',
                  active
                    ? 'border-ocean-600 dark:border-sunset-500 bg-ocean-50/80 dark:bg-sunset-900/20'
                    : 'border-slate-200 dark:border-navy-700 bg-white/60 dark:bg-navy-900/40 hover:border-slate-300 dark:hover:border-navy-600'
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'shrink-0 w-10 h-10 rounded-lg flex items-center justify-center',
                      active
                        ? 'bg-ocean-600 dark:bg-sunset-500 text-white'
                        : 'bg-slate-100 dark:bg-navy-800 text-slate-500 dark:text-slate-400'
                    )}
                  >
                    {mode.icon}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {mode.label}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {mode.desc}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
