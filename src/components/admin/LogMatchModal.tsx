import { useState, useEffect } from 'react';
import { Shuffle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { EloChange } from '@/components/ui/EloChange';
import { predictEloChanges } from '@/lib/elo';
import { fireMatchWinConfetti } from '@/lib/confetti';
import { playChime } from '@/lib/sound';
import { useSound } from '@/stores/sound';
import { toast } from 'sonner';
import type { Arena, Participant, MatchWithDetails } from '@/types/database';

const WEIGHT_OPTIONS = [
  { label: '0.5x Friendly', value: 0.5 },
  { label: '1.0x Standard', value: 1.0 },
  { label: '1.5x Playoff', value: 1.5 },
  { label: '2.0x Finals', value: 2.0 },
];

export function LogMatchModal({
  isOpen,
  onClose,
  arena,
  participants,
  seasonId,
  adminToken,
  prefilledMatch,
  onComplete,
}: {
  isOpen: boolean;
  onClose: () => void;
  arena: Arena;
  participants: Participant[];
  seasonId: string;
  adminToken: string;
  prefilledMatch?: MatchWithDetails | null;
  onComplete: () => void;
}) {
  const { enabled: soundEnabled } = useSound();
  const [t1, setT1] = useState<string[]>([]);
  const [t2, setT2] = useState<string[]>([]);
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [weight, setWeight] = useState(1.0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (prefilledMatch) {
      const m1 = prefilledMatch.match_participants
        .filter((mp) => mp.team_side === 'team1')
        .map((mp) => mp.participant_id);
      const m2 = prefilledMatch.match_participants
        .filter((mp) => mp.team_side === 'team2')
        .map((mp) => mp.participant_id);
      setT1(m1);
      setT2(m2);
      setWeight(prefilledMatch.match_weight || 1.0);
    } else {
      setT1([]);
      setT2([]);
      setWeight(1.0);
    }
    setS1('');
    setS2('');
  }, [prefilledMatch, isOpen]);

  const avail1 = participants.filter((p) => !t2.includes(p.id));
  const avail2 = participants.filter((p) => !t1.includes(p.id));

  const getAvg = (ids: string[]) =>
    ids.length === 0
      ? 1000
      : ids.reduce(
          (s, id) => s + (participants.find((p) => p.id === id)?.current_elo || 1000),
          0
        ) / ids.length;

  const e1 = getAvg(t1);
  const e2 = getAvg(t2);
  const pred = t1.length > 0 && t2.length > 0 ? predictEloChanges(e1, e2, arena.k_factor, weight) : null;

  const toggle = (side: 'team1' | 'team2', id: string) => {
    if (prefilledMatch) return;
    if (side === 'team1') setT1(t1.includes(id) ? t1.filter((i) => i !== id) : [...t1, id]);
    else setT2(t2.includes(id) ? t2.filter((i) => i !== id) : [...t2, id]);
  };

  const shuffleTeams = () => {
    if (participants.length < 2) return;
    const pool = [...participants].sort(() => Math.random() - 0.5);
    const half = Math.ceil(pool.length / 2);
    setT1(pool.slice(0, half).map((p) => p.id));
    setT2(pool.slice(half).map((p) => p.id));
  };

  const submit = async () => {
    if (!t1.length || !t2.length || s1 === '' || s2 === '') {
      toast.error('Select both sides and enter scores.');
      return;
    }
    setSubmitting(true);
    try {
      const score1 = parseInt(s1, 10);
      const score2 = parseInt(s2, 10);

      const url = prefilledMatch
        ? `/api/arenas/${arena.id}/matches/${prefilledMatch.id}`
        : `/api/arenas/${arena.id}/matches`;
      const method = prefilledMatch ? 'PUT' : 'POST';

      const payload = prefilledMatch
        ? { score_team1: score1, score_team2: score2, match_weight: weight }
        : {
            season_id: seasonId,
            team1_participant_ids: t1,
            team2_participant_ids: t2,
            score_team1: score1,
            score_team2: score2,
            match_weight: weight,
            auto_complete: true,
          };

      const r = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken,
        },
        body: JSON.stringify(payload),
      });

      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save match');
      }

      playChime('win', soundEnabled);
      if (score1 !== score2) fireMatchWinConfetti();

      toast.success(
        score1 > score2
          ? 'Team 1 takes the win!'
          : score2 > score1
            ? 'Team 2 takes the win!'
            : 'Match recorded as a tie!'
      );
      onComplete();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const pMap = new Map(participants.map((p) => [p.id, p]));
  const score1Num = s1 !== '' ? parseInt(s1, 10) : null;
  const score2Num = s2 !== '' ? parseInt(s2, 10) : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={prefilledMatch ? 'Record Scheduled Match' : 'Log a Match'}
      size="lg"
    >
      <div className="space-y-5">
        {!prefilledMatch && arena.mode === 'individual_random_teams' && (
          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-900/50">
            <span className="text-xs text-slate-600 dark:text-slate-300">
              Need a random split for this round?
            </span>
            <button type="button" onClick={shuffleTeams} className="btn-secondary text-xs px-3 py-1.5">
              <Shuffle className="w-3.5 h-3.5" />
              Shuffle Teams
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="input-label">Team 1</span>
            {prefilledMatch ? (
              <div className="p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-900/50 text-sm font-semibold text-slate-900 dark:text-white">
                {t1.map((id) => pMap.get(id)?.name || 'TBD').join(' & ')}
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {avail1.map((p) => {
                  const selected = t1.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggle('team1', p.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm flex justify-between items-center border transition-colors cursor-pointer ${
                        selected
                          ? 'border-ocean-600 dark:border-sunset-500 bg-ocean-50 dark:bg-sunset-900/20 text-ocean-800 dark:text-sunset-300 font-semibold'
                          : 'border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900/40 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="truncate">{p.name}</span>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {p.current_elo}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <span className="input-label">Team 2</span>
            {prefilledMatch ? (
              <div className="p-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-900/50 text-sm font-semibold text-slate-900 dark:text-white">
                {t2.map((id) => pMap.get(id)?.name || 'TBD').join(' & ')}
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {avail2.map((p) => {
                  const selected = t2.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggle('team2', p.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm flex justify-between items-center border transition-colors cursor-pointer ${
                        selected
                          ? 'border-ocean-600 dark:border-sunset-500 bg-ocean-50 dark:bg-sunset-900/20 text-ocean-800 dark:text-sunset-300 font-semibold'
                          : 'border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900/40 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="truncate">{p.name}</span>
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {p.current_elo}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="input-label" htmlFor="score-t1">
              Team 1 Score
            </label>
            <input
              id="score-t1"
              type="number"
              min="0"
              value={s1}
              onChange={(e) => setS1(e.target.value)}
              className="input-field text-center text-lg font-mono tabular-nums font-bold"
              placeholder="0"
            />
          </div>
          <div>
            <label className="input-label" htmlFor="score-t2">
              Team 2 Score
            </label>
            <input
              id="score-t2"
              type="number"
              min="0"
              value={s2}
              onChange={(e) => setS2(e.target.value)}
              className="input-field text-center text-lg font-mono tabular-nums font-bold"
              placeholder="0"
            />
          </div>
        </div>

        {arena.match_value_weighting_enabled && (
          <div>
            <label className="input-label" htmlFor="match-weight">
              Match Weight Multiplier
            </label>
            <select
              id="match-weight"
              value={weight}
              onChange={(e) => setWeight(parseFloat(e.target.value))}
              className="select-field"
            >
              {WEIGHT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {pred && score1Num !== null && score2Num !== null && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/80 dark:bg-navy-900/50">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              Projected ELO Swing
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Team 1:</span>
                <EloChange
                  change={
                    score1Num > score2Num
                      ? pred.ifTeam1Wins.change1
                      : score2Num > score1Num
                        ? pred.ifTeam2Wins.change1
                        : pred.ifTie.change1
                  }
                  size="sm"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Team 2:</span>
                <EloChange
                  change={
                    score1Num > score2Num
                      ? pred.ifTeam1Wins.change2
                      : score2Num > score1Num
                        ? pred.ifTeam2Wins.change2
                        : pred.ifTie.change2
                  }
                  size="sm"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={submitting || !t1.length || !t2.length || s1 === '' || s2 === ''}
            className="btn-primary"
          >
            {submitting ? 'Saving...' : 'Submit Results'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
