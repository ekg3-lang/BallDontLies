import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { BeachBackground } from '@/components/layout/BeachBackground';
import { StepMode, type WizardData } from '@/components/create/StepMode';
import { StepParticipants } from '@/components/create/StepParticipants';
import { StepSettings } from '@/components/create/StepSettings';
import { StepSeason } from '@/components/create/StepSeason';
import { StepReview } from '@/components/create/StepReview';
import { StepSuccess } from '@/components/create/StepSuccess';
import { saveRecentArena } from '@/lib/utils';
import { playChime } from '@/lib/sound';
import { useSound } from '@/stores/sound';

const STEPS = [
  { id: 1, label: 'Mode' },
  { id: 2, label: 'Participants' },
  { id: 3, label: 'Rules' },
  { id: 4, label: 'Season' },
  { id: 5, label: 'Review' },
];

const TITLES = [
  'What are we playing?',
  "Who's stepping up?",
  'Your court, your rules',
  "How's this season run?",
  'Ready to launch',
];

export default function CreateArenaPage() {
  const navigate = useNavigate();
  const { enabled: soundEnabled } = useSound();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<{
    arena_id: string;
    admin_token: string;
    public_url: string;
    admin_url: string;
  } | null>(null);

  const [data, setData] = useState<WizardData>({
    name: '',
    description: '',
    mode: '',
    participants: [{ name: '' }, { name: '' }],
    k_factor: 32,
    provisional_period: 5,
    elo_decay_enabled: false,
    elo_decay_rate: 10,
    elo_decay_threshold_days: 14,
    match_value_weighting_enabled: false,
    rating_factors: [{ name: '', weight: 100, input_type: 'number' }],
    season_name: 'Season 1',
    season_start_date: new Date().toISOString().split('T')[0],
    season_end_date: '',
    season_format: 'free_play',
  });

  const updateData = (u: Partial<WizardData>) =>
    setData((prev) => ({ ...prev, ...u }));

  const canProceed = (): boolean => {
    if (step === 1) return data.name.trim().length > 0 && data.mode !== '';
    if (step === 2) return data.participants.filter((p) => p.name.trim()).length >= 2;
    if (step === 3) {
      if (data.mode === 'individual_performance') {
        const tw = data.rating_factors.reduce((s, f) => s + f.weight, 0);
        return (
          data.rating_factors.length >= 1 &&
          data.rating_factors.every((f) => f.name.trim().length > 0) &&
          Math.abs(tw - 100) < 0.01
        );
      }
      return true;
    }
    if (step === 4) return data.season_name.trim().length > 0 && data.season_format !== '';
    return true;
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const response = await fetch('/api/arenas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name.trim(),
          description: data.description.trim() || null,
          mode: data.mode,
          k_factor: data.k_factor,
          provisional_period: data.provisional_period,
          elo_decay_enabled: data.elo_decay_enabled,
          elo_decay_rate: data.elo_decay_enabled ? data.elo_decay_rate : null,
          elo_decay_threshold_days: data.elo_decay_enabled
            ? data.elo_decay_threshold_days
            : null,
          match_value_weighting_enabled: data.match_value_weighting_enabled,
          participants: data.participants
            .filter((p) => p.name.trim())
            .map((p) => ({ name: p.name.trim() })),
          rating_factors:
            data.mode === 'individual_performance'
              ? data.rating_factors.map((f) => ({
                  name: f.name.trim(),
                  weight: f.weight / 100,
                  input_type: f.input_type,
                }))
              : [],
          season: {
            name: data.season_name.trim(),
            start_date: data.season_start_date,
            end_date: data.season_end_date || null,
            format: data.season_format,
          },
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create arena');
      }

      const result = await response.json();
      if (data.mode) {
        saveRecentArena({
          id: result.arena_id,
          name: data.name.trim(),
          mode: data.mode,
          adminToken: result.admin_token,
          visitedAt: new Date().toISOString(),
        });
      }
      playChime('launch', soundEnabled);
      setCreated(result);
      setStep(6);
      toast.success('Arena launched!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 6 && created) {
    return (
      <>
        <BeachBackground />
        <Header />
        <main className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-10">
          <StepSuccess arena={created} arenaName={data.name} />
        </main>
      </>
    );
  }

  return (
    <>
      <BeachBackground />
      <Header />
      <main className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <div className="surface-card p-4 mb-6">
          <div className="flex items-center justify-between mb-3">
            {STEPS.map((s) => (
              <div
                key={s.id}
                className={`flex items-center gap-2 text-xs sm:text-sm font-medium ${
                  s.id <= step
                    ? 'text-ocean-700 dark:text-sunset-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums ${
                    s.id < step
                      ? 'bg-ocean-600 dark:bg-sunset-500 text-white'
                      : s.id === step
                        ? 'bg-ocean-100 dark:bg-sunset-900/40 text-ocean-700 dark:text-sunset-300 ring-2 ring-ocean-600 dark:ring-sunset-500'
                        : 'bg-slate-200 dark:bg-navy-700 text-slate-500'
                  }`}
                >
                  {s.id < step ? '✓' : s.id}
                </div>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
            ))}
          </div>
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-navy-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-ocean-600 dark:bg-sunset-500 transition-all duration-300"
              style={{ width: `${((step - 1) / 4) * 100}%` }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.18 }}
          >
            <div className="surface-card p-6 sm:p-8">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
                {TITLES[step - 1]}
              </h1>
              {step === 1 && <StepMode data={data} updateData={updateData} />}
              {step === 2 && <StepParticipants data={data} updateData={updateData} />}
              {step === 3 && <StepSettings data={data} updateData={updateData} />}
              {step === 4 && <StepSeason data={data} updateData={updateData} />}
              {step === 5 && <StepReview data={data} />}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex justify-between mt-6">
          <button
            type="button"
            onClick={step === 1 ? () => navigate('/') : () => setStep(step - 1)}
            className="btn-secondary"
          >
            <ArrowLeft className="w-4 h-4" />
            {step === 1 ? 'Home' : 'Back'}
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => canProceed() && setStep(step + 1)}
              disabled={!canProceed()}
              className="btn-primary"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="btn-primary"
            >
              {submitting ? 'Launching...' : 'Launch Arena'}
            </button>
          )}
        </div>
      </main>
    </>
  );
}
