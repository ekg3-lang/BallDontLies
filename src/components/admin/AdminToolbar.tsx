import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Users,
  Settings,
  Calendar,
  Trash2,
  Share2,
  RefreshCw,
  Link as LinkIcon,
  BarChart3,
  Clock,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CopyButton } from '@/components/ui/CopyButton';
import { QRCodeGenerator } from '@/components/extras/QRCodeGenerator';
import { getPublicArenaUrl, getAdminArenaUrl, removeRecentArena } from '@/lib/utils';
import { toast } from 'sonner';
import type { Arena } from '@/types/database';

export function AdminToolbar({
  arena,
  onLogMatch,
  onLogFactors,
  onManageParticipants,
  onSettings,
  onNewSeason,
  adminToken,
  onRefresh,
}: {
  arena: Arena;
  onLogMatch: () => void;
  onLogFactors: () => void;
  onManageParticipants: () => void;
  onSettings: () => void;
  onNewSeason: () => void;
  adminToken: string;
  onRefresh: () => void;
}) {
  const navigate = useNavigate();
  const [showDel, setShowDel] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [decaying, setDecaying] = useState(false);

  const handleDelete = async () => {
    try {
      const r = await fetch(`/api/arenas/${arena.id}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': adminToken },
      });
      if (!r.ok) throw new Error();
      removeRecentArena(arena.id);
      toast.success('Arena deleted.');
      navigate('/');
    } catch {
      toast.error('Failed to delete arena.');
    }
  };

  const handleDecay = async () => {
    setDecaying(true);
    try {
      const r = await fetch(`/api/arenas/${arena.id}/decay`, {
        method: 'POST',
        headers: { 'x-admin-token': adminToken },
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Failed to apply decay');
      if (data.decayedCount > 0) {
        toast.success(`Applied decay to ${data.decayedCount} inactive participant(s).`);
        onRefresh();
      } else {
        toast.info('No participants past the inactivity threshold.');
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to apply decay');
    } finally {
      setDecaying(false);
    }
  };

  const pubUrl = getPublicArenaUrl(arena.id);
  const admUrl = getAdminArenaUrl(arena.id, adminToken);

  return (
    <>
      <div className="mt-4 surface-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {arena.mode === 'individual_performance' ? (
              <button
                type="button"
                onClick={onLogFactors}
                className="btn-primary text-xs px-4 py-2"
              >
                <BarChart3 className="w-4 h-4" />
                Log Performance Stats
              </button>
            ) : (
              <button
                type="button"
                onClick={onLogMatch}
                className="btn-primary text-xs px-4 py-2"
              >
                <Plus className="w-4 h-4" />
                Log Match
              </button>
            )}

            <button
              type="button"
              onClick={onManageParticipants}
              className="btn-secondary text-xs px-3.5 py-2"
            >
              <Users className="w-3.5 h-3.5" />
              Manage {arena.mode === 'team_vs_team' ? 'Teams' : 'Players'}
            </button>

            <button
              type="button"
              onClick={onNewSeason}
              className="btn-secondary text-xs px-3.5 py-2"
            >
              <Calendar className="w-3.5 h-3.5" />
              New Season
            </button>

            <button
              type="button"
              onClick={onSettings}
              className="btn-secondary text-xs px-3.5 py-2"
            >
              <Settings className="w-3.5 h-3.5" />
              Settings
            </button>

            <button
              type="button"
              onClick={() => setShowShare(!showShare)}
              className="btn-secondary text-xs px-3.5 py-2"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share &amp; QR
            </button>

            {arena.elo_decay_enabled && (
              <button
                type="button"
                onClick={handleDecay}
                disabled={decaying}
                className="btn-secondary text-xs px-3.5 py-2"
              >
                <Clock className="w-3.5 h-3.5" />
                {decaying ? 'Checking...' : 'Check Decay'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRefresh}
              className="btn-ghost p-2"
              aria-label="Refresh arena data"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowDel(true)}
              className="btn-ghost text-xs px-3 py-2 text-rose-600 dark:text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>

        {showShare && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-navy-700 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mb-1">
                  <LinkIcon className="w-3.5 h-3.5" />
                  Public Spectator Link
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs font-mono break-all text-ocean-700 dark:text-sunset-300 bg-slate-50 dark:bg-navy-900/80 border border-slate-200 dark:border-navy-700 p-2 rounded-lg">
                    {pubUrl}
                  </code>
                  <CopyButton text={pubUrl} />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mb-1">
                  <LinkIcon className="w-3.5 h-3.5" />
                  Private Admin Link
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs font-mono break-all text-ocean-700 dark:text-sunset-300 bg-slate-50 dark:bg-navy-900/80 border border-slate-200 dark:border-navy-700 p-2 rounded-lg">
                    {admUrl}
                  </code>
                  <CopyButton text={admUrl} />
                </div>
              </div>
            </div>

            <QRCodeGenerator url={pubUrl} arenaName={arena.name} />
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={showDel}
        onClose={() => setShowDel(false)}
        onConfirm={handleDelete}
        title="Delete Arena?"
        message="This will permanently delete this arena, all seasons, participants, and match history."
        confirmText="Delete Arena"
        dangerous
        requireTyping={arena.name}
      />
    </>
  );
}
