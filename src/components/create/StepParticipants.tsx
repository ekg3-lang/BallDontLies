import { useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import type { WizardData } from './StepMode';

export function StepParticipants({
  data,
  updateData,
}: {
  data: WizardData;
  updateData: (u: Partial<WizardData>) => void;
}) {
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const isTeam = data.mode === 'team_vs_team';
  const label = isTeam ? 'Team' : 'Player';

  const add = () =>
    updateData({ participants: [...data.participants, { name: '' }] });

  const remove = (i: number) => {
    if (data.participants.length <= 2) return;
    updateData({
      participants: data.participants.filter((_, idx) => idx !== i),
    });
  };

  const update = (i: number, name: string) => {
    const u = [...data.participants];
    u[i] = { ...u[i], name };
    updateData({ participants: u });
  };

  const applyBulk = () => {
    const names = bulkText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    const existing = data.participants.filter((p) => p.name.trim());
    const combined = [...existing, ...names.map((name) => ({ name }))];
    while (combined.length < 2) combined.push({ name: '' });
    updateData({ participants: combined });
    setBulkText('');
    setBulkOpen(false);
  };

  const validCount = data.participants.filter((p) => p.name.trim()).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Add at least 2 {isTeam ? 'teams' : 'players'}. Everyone starts at{' '}
          <span className="font-mono font-semibold text-ocean-600 dark:text-sunset-400">
            1000 ELO
          </span>
          .
        </p>
        <button
          type="button"
          onClick={() => setBulkOpen(!bulkOpen)}
          className="btn-ghost text-xs px-3 py-1.5"
        >
          <Users className="w-3.5 h-3.5" />
          {bulkOpen ? 'Hide bulk paste' : 'Paste list'}
        </button>
      </div>

      {bulkOpen && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/80 dark:bg-navy-900/60 space-y-3">
          <label className="input-label text-xs mb-0">
            Paste {isTeam ? 'team' : 'player'} names (one per line or comma-separated)
          </label>
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="Alex&#10;Jordan&#10;Sam&#10;Taylor"
            className="input-field h-24 text-sm resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBulkOpen(false)}
              className="btn-secondary text-xs px-3 py-1.5"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyBulk}
              className="btn-primary text-xs px-3 py-1.5"
            >
              Add Names
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        {data.participants.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-xs font-mono tabular-nums text-slate-400 w-7">
              #{i + 1}
            </span>
            <input
              type="text"
              value={p.name}
              onChange={(e) => update(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && i === data.participants.length - 1) {
                  e.preventDefault();
                  add();
                }
              }}
              placeholder={`${label} name...`}
              className="input-field flex-1"
              maxLength={50}
            />
            <button
              type="button"
              onClick={() => remove(i)}
              disabled={data.participants.length <= 2}
              className="btn-ghost p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30"
              aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <button type="button" onClick={add} className="btn-secondary w-full">
        <Plus className="w-4 h-4" />
        Add {label}
      </button>

      <div className="text-xs text-slate-500 dark:text-slate-400 text-center tabular-nums">
        {validCount} named
        {validCount < 2 && (
          <span className="text-rose-600 dark:text-rose-400 ml-1">
            (need at least 2)
          </span>
        )}
      </div>
    </div>
  );
}
