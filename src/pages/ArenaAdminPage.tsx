import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LayoutGrid, Trophy, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { useArena, useMatches } from '@/hooks/useArena';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { BeachBackground } from '@/components/layout/BeachBackground';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ArenaHeader } from '@/components/arena/ArenaHeader';
import { BracketView } from '@/components/arena/BracketView';
import { LeaderboardView } from '@/components/arena/LeaderboardView';
import { MatchupsView } from '@/components/arena/MatchupsView';
import { AdminToolbar } from '@/components/admin/AdminToolbar';
import { LogMatchModal } from '@/components/admin/LogMatchModal';
import { LogFactorsModal } from '@/components/admin/LogFactorsModal';
import { ManageParticipantsModal } from '@/components/admin/ManageParticipantsModal';
import { ArenaSettingsModal } from '@/components/admin/ArenaSettingsModal';
import { NewSeasonModal } from '@/components/admin/NewSeasonModal';
import { cn, saveRecentArena } from '@/lib/utils';
import type { MatchWithDetails } from '@/types/database';

type Tab = 'bracket' | 'leaderboard' | 'matchups';

export default function ArenaAdminPage() {
  const { arenaId = '', adminToken = '' } = useParams<{
    arenaId: string;
    adminToken: string;
  }>();
  const navigate = useNavigate();

  const {
    arena,
    seasons,
    participants,
    ratingFactors,
    isAdmin,
    loading,
    error,
    activeSeason,
    refresh,
  } = useArena(arenaId, adminToken);

  const [tab, setTab] = useState<Tab>('leaderboard');
  const [selSeason, setSelSeason] = useState<string | undefined>();
  const [showLog, setShowLog] = useState(false);
  const [prefilledMatch, setPrefilledMatch] = useState<MatchWithDetails | null>(null);
  const [showFactors, setShowFactors] = useState(false);
  const [showManage, setShowManage] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showNewSeason, setShowNewSeason] = useState(false);

  const curSeason = selSeason || activeSeason?.id;
  const { matches, loading: ml, refresh: refreshM } = useMatches(arenaId, curSeason);

  useEffect(() => {
    if (!loading && arena && !isAdmin) {
      toast.error('Invalid admin link. Switched to spectator view.');
      navigate(`/arena/${arenaId}`, { replace: true });
    }
  }, [loading, isAdmin, arena, arenaId, navigate]);

  useEffect(() => {
    if (arena && isAdmin) {
      saveRecentArena({
        id: arena.id,
        name: arena.name,
        mode: arena.mode,
        adminToken,
        visitedAt: new Date().toISOString(),
      });
    }
  }, [arena, isAdmin, adminToken]);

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
              {error || 'Arena not found.'}
            </p>
          </div>
        </div>
      </>
    );
  }

  const refreshAll = async () => {
    await Promise.all([refresh(), refreshM()]);
  };

  const handleRecordScore = (match: MatchWithDetails) => {
    setPrefilledMatch(match);
    setShowLog(true);
  };

  const handleDeleteMatch = async (matchId: string) => {
    try {
      const r = await fetch(`/api/arenas/${arenaId}/matches/${matchId}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': adminToken },
      });
      if (!r.ok) throw new Error();
      toast.success('Match deleted and ELO reverted.');
      await refreshAll();
    } catch {
      toast.error('Failed to delete match.');
    }
  };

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
          isAdmin
        />

        <AdminToolbar
          arena={arena}
          onLogMatch={() => {
            setPrefilledMatch(null);
            setShowLog(true);
          }}
          onLogFactors={() => setShowFactors(true)}
          onManageParticipants={() => setShowManage(true)}
          onSettings={() => setShowSettings(true)}
          onNewSeason={() => setShowNewSeason(true)}
          adminToken={adminToken}
          onRefresh={refreshAll}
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
              isAdmin
              onRecordScore={handleRecordScore}
              onDeleteMatch={handleDeleteMatch}
            />
          )}
          {tab === 'matchups' && (
            <MatchupsView
              matches={matches}
              participants={participants}
              arena={arena}
              loading={ml}
              isAdmin
              onRecordScore={handleRecordScore}
            />
          )}
        </div>

        <LogMatchModal
          isOpen={showLog}
          onClose={() => {
            setShowLog(false);
            setPrefilledMatch(null);
          }}
          arena={arena}
          participants={participants}
          seasonId={curSeason || ''}
          adminToken={adminToken}
          prefilledMatch={prefilledMatch}
          onComplete={refreshAll}
        />

        <LogFactorsModal
          isOpen={showFactors}
          onClose={() => setShowFactors(false)}
          arena={arena}
          participants={participants}
          ratingFactors={ratingFactors}
          seasonId={curSeason || ''}
          adminToken={adminToken}
          onComplete={refreshAll}
        />

        <ManageParticipantsModal
          isOpen={showManage}
          onClose={() => setShowManage(false)}
          arena={arena}
          participants={participants}
          adminToken={adminToken}
          onComplete={refreshAll}
        />

        <ArenaSettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          arena={arena}
          adminToken={adminToken}
          onComplete={refreshAll}
        />

        <NewSeasonModal
          isOpen={showNewSeason}
          onClose={() => setShowNewSeason(false)}
          arenaId={arenaId}
          adminToken={adminToken}
          onComplete={refreshAll}
        />
      </main>
      <Footer />
    </>
  );
}
