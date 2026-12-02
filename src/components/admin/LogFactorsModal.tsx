import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { EloChange } from '@/components/ui/EloChange';
import { calculateModeAElo } from '@/lib/elo';
import { playChime } from '@/lib/sound';
import { useSound } from '@/stores/sound';
import { toast } from 'sonner';
import type { Arena, Participant, RatingFactor } from '@/types/database';

export function LogFactorsModal({
  isOpen,
  onClose,
  arena,
  participants,
  ratingFactors,
  seasonId,
  adminToken,
  onComplete,
}: {
  isOpen: boolean;
  onClose: () => void;
  arena: Arena;
  participants: Participant[];
  ratingFactors: RatingFactor[];
  seasonId: string;
  adminToken: string;
  onComplete: () => void;
}) {
  const { enabled: soundEnabled } = useSound();
  const [values, setValues] = useState<Record<string, Record<string, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const init: Record<string, Record<string, string>> = {};
      for (const p of participants) {
        init[p.id] = {};
        for (const f of ratingFactors) {
          init[p.id][f.id] = '';
        }
      }
      setValues(init);
    }
  }, [isOpen, participants, ratingFactors]);

  const setVal = (pid: string, fid: string, val: string) => {
    setValues((prev) => ({
      ...prev,
      [pid]: { ...(prev[pid] || {}), [fid]: val },
    }));
  };

  const filledEntries = participants
    .map((p) => {
      const fv: Record<string, number> = {};
      let hasAny = false;
      for (const f of ratingFactors) {
        const raw = values[p.id]?.[f.id];
        if (raw !== undefined && raw !== '') {
          fv[f.id] = parseFloat(raw);
          hasAny = true;
        }
      }
      return hasAny ? { participant: p, factorValues: fv } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  const previewResults =
    filledEntries.length >= 2
      ? calculateModeAElo(
          filledEntries.map((e) => ({
            participantId: e.participant.id,
            currentElo: e.participant.current_elo,
            matchesPlayed: e.participant.matches_played,
            factorValues: e.factorValues,
          })),
          ratingFactors.map((f) => ({
            id: f.id,
            name: f.name,
            weight: f.weight,
            inputType: f.input_type,
          })),
          arena.k_factor,
          arena.provisional_period
        )
      : [];

  const previewMap = new Map(previewResults.map((r) => [r.participantId, r]));

  const submit = async () => {
    if (filledEntries.length < 2) {
      toast.error('Enter stats for at least 2 participants to compare.');
      return;
    }
    setSubmitting(true);
    try {
      const r = await fetch(`/api/arenas/${arena.id}/factors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken,
        },
        body: JSON.stringify({
          season_id: seasonId,
          entries: filledEntries.map((e) => ({
            participant_id: e.participant.id,
            factor_values: e.factorValues,
          })),
        }),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to log stats');
      }
      playChime('win', soundEnabled);
      toast.success('Performance ratings updated!');
      onComplete();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Log Performance Session"
      size="xl"
    >
      <div className="space-y-5">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Enter stats for at least 2 players. ELO adjusts relative to the session&apos;s weighted average.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-navy-700 text-left text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-medium">Player</th>
                {ratingFactors.map((f) => (
                  <th key={f.id} className="py-2 px-2 font-medium">
                    {f.name}{' '}
                    <span className="font-mono text-[11px]">
                      ({Math.round(f.weight * 100)}%)
                    </span>
                  </th>
                ))}
                <th className="py-2 pl-3 text-right font-medium">Projected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-700/70">
              {participants.map((p) => {
                const prev = previewMap.get(p.id);
                return (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {p.name}
                      <span className="ml-2 text-xs font-mono text-slate-400">
                        {p.current_elo}
                      </span>
                    </td>
                    {ratingFactors.map((f) => (
                      <td key={f.id} className="py-2.5 px-2">
                        <input
                          type="number"
                          step="any"
                          min={f.input_type === 'multiplier' ? 1 : undefined}
                          max={f.input_type === 'multiplier' ? 5 : undefined}
                          value={values[p.id]?.[f.id] ?? ''}
                          onChange={(e) => setVal(p.id, f.id, e.target.value)}
                          placeholder={
                            f.input_type === 'percentage'
                              ? '0-100'
                              : f.input_type === 'multiplier'
                                ? '1-5'
                                : '0'
                          }
                          className="input-field py-1.5 px-2.5 text-sm font-mono tabular-nums w-24"
                        />
                      </td>
                    ))}
                    <td className="py-2.5 pl-3 text-right">
                      {prev ? <EloChange change={prev.change} size="sm" /> : <span className="text-xs text-slate-400">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={submitting || filledEntries.length < 2}
            className="btn-primary"
          >
            {submitting ? 'Updating...' : 'Apply Performance Ratings'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
