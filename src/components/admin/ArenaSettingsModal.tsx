import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Tooltip } from '@/components/ui/Tooltip';
import { toast } from 'sonner';
import type { Arena } from '@/types/database';

export function ArenaSettingsModal({
  isOpen,
  onClose,
  arena,
  adminToken,
  onComplete,
}: {
  isOpen: boolean;
  onClose: () => void;
  arena: Arena;
  adminToken: string;
  onComplete: () => void;
}) {
  const [name, setName] = useState(arena.name);
  const [desc, setDesc] = useState(arena.description || '');
  const [kf, setKf] = useState(arena.k_factor);
  const [pp, setPp] = useState(arena.provisional_period);
  const [de, setDe] = useState(arena.elo_decay_enabled);
  const [dr, setDr] = useState(arena.elo_decay_rate || 10);
  const [dd, setDd] = useState(arena.elo_decay_threshold_days || 14);
  const [mvw, setMvw] = useState(arena.match_value_weighting_enabled);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(arena.name);
      setDesc(arena.description || '');
      setKf(arena.k_factor);
      setPp(arena.provisional_period);
      setDe(arena.elo_decay_enabled);
      setDr(arena.elo_decay_rate || 10);
      setDd(arena.elo_decay_threshold_days || 14);
      setMvw(arena.match_value_weighting_enabled);
    }
  }, [isOpen, arena]);

  const save = async () => {
    setSaving(true);
    try {
      const r = await fetch(`/api/arenas/${arena.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken,
        },
        body: JSON.stringify({
          name: name.trim(),
          description: desc.trim() || null,
          k_factor: kf,
          provisional_period: pp,
          elo_decay_enabled: de,
          elo_decay_rate: de ? dr : null,
          elo_decay_threshold_days: de ? dd : null,
          match_value_weighting_enabled: mvw,
        }),
      });
      if (!r.ok) throw new Error();
      toast.success('Settings saved!');
      onComplete();
      onClose();
    } catch {
      toast.error('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Arena Settings" size="md">
      <div className="space-y-5">
        <div>
          <label className="input-label">Arena Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label className="input-label">Description</label>
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className="input-field resize-none h-20"
          />
        </div>

        <div>
          <div className="flex items-center">
            <label className="input-label mb-0">
              K-Factor: <span className="font-mono">{kf}</span>
            </label>
            <Tooltip text="Controls rating movement per match." />
          </div>
          <input
            type="range"
            min="8"
            max="64"
            value={kf}
            onChange={(e) => setKf(parseInt(e.target.value, 10))}
            className="w-full mt-2 accent-ocean-600 dark:accent-sunset-500"
          />
        </div>

        <div>
          <label className="input-label">Provisional Period (matches)</label>
          <input
            type="number"
            min="0"
            value={pp}
            onChange={(e) => setPp(parseInt(e.target.value, 10) || 0)}
            className="input-field w-32 font-mono tabular-nums"
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-navy-700">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Match Value Weighting
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={mvw}
              onClick={() => setMvw(!mvw)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                mvw ? 'bg-ocean-600 dark:bg-sunset-500' : 'bg-slate-300 dark:bg-navy-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  mvw ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              ELO Decay
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={de}
              onClick={() => setDe(!de)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                de ? 'bg-ocean-600 dark:bg-sunset-500' : 'bg-slate-300 dark:bg-navy-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  de ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {de && (
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-navy-900/50 border border-slate-200 dark:border-navy-700">
              <div>
                <label className="input-label text-xs">Points lost</label>
                <input
                  type="number"
                  min="1"
                  value={dr}
                  onChange={(e) => setDr(parseInt(e.target.value, 10) || 10)}
                  className="input-field py-1.5 font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="input-label text-xs">Inactive days</label>
                <input
                  type="number"
                  min="1"
                  value={dd}
                  onChange={(e) => setDd(parseInt(e.target.value, 10) || 14)}
                  className="input-field py-1.5 font-mono tabular-nums"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || !name.trim()}
            className="btn-primary"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
