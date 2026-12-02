import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { LayoutGrid, Trophy, Calendar } from 'lucide-react';
import { useArena, useMatches } from '@/hooks/useArena';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BeachBackground } from '@/components/layout/BeachBackground';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ArenaHeader } from '@/components/arena/ArenaHeader';
import { BracketView } from '@/components/arena/BracketView';
import { LeaderboardView } from '@/components/arena/LeaderboardView';
import { MatchupsView } from '@/components/arena/MatchupsView';
import { cn, saveRecentArena } from '@/lib/utils';

type Tab = 'bracket' | 'leaderboard' | 'matchups';

export default function ArenaPublicPage() {
  const { arenaId = '' } = useParams<{ arenaId: string }>();
  const { arena, seasons, participants, loading, error, activeSeason } = useArena(arenaId);
  const [tab, setTab] = useState<Tab>('leaderboard');
  const [selSeason, setSelSeason] = useState<string | undefined>();

  const curSeason = selSeason || activeSeason?.id;
  const { matches, loading: ml } = useMatches(arenaId, curSeason);

  useEffect(() => {
    if (arena) {
      saveRecentArena({
        id: arena.id,
        name: arena.name,
        mode: arena.mode,
        visitedAt: new Date().toISOString(),
      });
    }
  }, [arena]);

  if (loading) {
    return (
      <>
        <BeachBackground />
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <LoadingSpinner />
        </div>
      </>
    );
  }

  if (error || !arena) {
    return (
      <>
        <BeachBackground />
        <Header />
        <div className="flex items-center justify-center min-h-[60vh] px-4">
          <div className="surface-card p-8 text-center max-w-md">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Foul ball!
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {error || "This arena doesn't exist."}
            </p>
          </div>
        </div>
      </>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-4 h-4" /> },
    { id: 'bracket', label: 'Bracket & Results', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'matchups', label: 'Matchups', icon: <Calendar className="w-4 h-4" /> },
  ];

  return (
    <>
      <BeachBackground />
      <Header />
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <ArenaHeader
          arena={arena}
          seasons={seasons}
          activeSeason={activeSeason}
          selectedSeasonId={curSeason}
          onSeasonChange={setSelSeason}
        />

        <div className="mt-6 flex justify-center">
          <div className="tab-nav">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  tab === t.id ? 'tab-item-active' : 'tab-item',
                  'inline-flex items-center gap-2'
                )}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          {tab === 'leaderboard' && (
            <LeaderboardView participants={participants} arena={arena} arenaId={arenaId} />
          )}
          {tab === 'bracket' && (
            <BracketView
              matches={matches}
              participants={participants}
              arena={arena}
              loading={ml}
            />
          )}
          {tab === 'matchups' && (
            <MatchupsView
              matches={matches}
              participants={participants}
              arena={arena}
              loading={ml}
            />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
