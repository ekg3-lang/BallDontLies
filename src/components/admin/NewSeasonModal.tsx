import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { toast } from 'sonner';
import type { SeasonFormat } from '@/types/database';

export function NewSeasonModal({
  isOpen,
  onClose,
  arenaId,
  adminToken,
  onComplete,
}: {
  isOpen: boolean;
  onClose: () => void;
  arenaId: string;
  adminToken: string;
  onComplete: () => void;
}) {
  const [name, setName] = useState('');
  const [sd, setSd] = useState(new Date().toISOString().split('T')[0]);
  const [ed, setEd] = useState('');
  const [fmt, setFmt] = useState<SeasonFormat>('free_play');
  const [reset, setReset] = useState(false);
  const [creating, setCreating] = useState(false);

  const create = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const r = await fetch(`/api/arenas/${arenaId}/seasons`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken,
        },
        body: JSON.stringify({
          name: name.trim(),
          start_date: sd,
          end_date: ed || null,
          format: fmt,
          reset_elo: reset,
        }),
      });
      if (!r.ok) throw new Error();
      toast.success('New season started!');
      setName('');
      setReset(false);
      onComplete();
      onClose();
    } catch {
      toast.error('Failed to create season.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Start New Season" size="md">
      <div className="space-y-5">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Archive the current season and launch a fresh schedule.
        </p>

        <div>
          <label className="input-label">Season Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Fall Playoffs 2026"
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="input-label">Start Date</label>
            <input
              type="date"
              value={sd}
              onChange={(e) => setSd(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="input-label">End Date (optional)</label>
            <input
              type="date"
              value={ed}
              onChange={(e) => setEd(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="input-label">Format</label>
          <select
            value={fmt}
            onChange={(e) => setFmt(e.target.value as SeasonFormat)}
            className="select-field"
          >
            <option value="free_play">Free Play</option>
            <option value="single_elimination">Single Elimination</option>
            <option value="double_elimination">Double Elimination</option>
            <option value="round_robin">Round Robin</option>
            <option value="custom">Custom</option>
          </select>
        </div>

        <div className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/40">
          <button
            type="button"
            role="switch"
            aria-checked={reset}
            onClick={() => setReset(!reset)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
              reset ? 'bg-ocean-600 dark:bg-sunset-500' : 'bg-slate-300 dark:bg-navy-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                reset ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <div>
            <div className="font-medium text-sm text-slate-900 dark:text-white">
              Reset all ELO ratings to 1000
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {reset ? 'Everyone starts fresh at 1000' : 'Current ratings carry over'}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={create}
            disabled={creating || !name.trim()}
            className="btn-primary"
          >
            {creating ? 'Creating...' : 'Start Season'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
