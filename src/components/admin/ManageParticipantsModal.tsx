import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Edit2, Trash2, Plus, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import type { Arena, Participant } from '@/types/database';

export function ManageParticipantsModal({
  isOpen,
  onClose,
  arena,
  participants,
  adminToken,
  onComplete,
}: {
  isOpen: boolean;
  onClose: () => void;
  arena: Arena;
  participants: Participant[];
  adminToken: string;
  onComplete: () => void;
}) {
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [newName, setNewName] = useState('');
  const [delTarget, setDelTarget] = useState<Participant | null>(null);

  const isTeam = arena.mode === 'team_vs_team';
  const label = isTeam ? 'Team' : 'Player';
  const hdrs = { 'Content-Type': 'application/json', 'x-admin-token': adminToken };

  const handleAdd = async () => {
    if (!newName.trim()) return;
    try {
      const r = await fetch(`/api/arenas/${arena.id}/participants`, {
        method: 'POST',
        headers: hdrs,
        body: JSON.stringify({
          name: newName.trim(),
          type: isTeam ? 'team' : 'player',
        }),
      });
      if (!r.ok) throw new Error();
      toast.success(`${label} added!`);
      setNewName('');
      onComplete();
    } catch {
      toast.error('Failed to add.');
    }
  };

  const handleRename = async (id: string) => {
    if (!editName.trim()) return;
    try {
      const r = await fetch(`/api/arenas/${arena.id}/participants/${id}`, {
        method: 'PUT',
        headers: hdrs,
        body: JSON.stringify({ name: editName.trim() }),
      });
      if (!r.ok) throw new Error();
      toast.success('Renamed!');
      setEditId(null);
      onComplete();
    } catch {
      toast.error('Failed to rename.');
    }
  };

  const handleDel = async () => {
    if (!delTarget) return;
    try {
      const r = await fetch(`/api/arenas/${arena.id}/participants/${delTarget.id}`, {
        method: 'DELETE',
        headers: hdrs,
      });
      if (!r.ok) throw new Error();
      toast.success('Removed.');
      setDelTarget(null);
      onComplete();
    } catch {
      toast.error('Failed to remove.');
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Manage ${isTeam ? 'Teams' : 'Players'}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              placeholder={`New ${label.toLowerCase()} name...`}
              className="input-field flex-1"
            />
            <button
              type="button"
              onClick={handleAdd}
              disabled={!newName.trim()}
              className="btn-primary px-4"
              aria-label={`Add ${label.toLowerCase()}`}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-navy-700 max-h-96 overflow-y-auto border border-slate-200 dark:border-navy-700 rounded-xl">
            {participants.map((p) => (
              <div key={p.id} className="flex items-center gap-2 px-3 py-2.5">
                {editId === p.id ? (
                  <>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleRename(p.id)}
                      className="input-field flex-1 py-1.5"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleRename(p.id)}
                      className="btn-ghost p-1.5 text-emerald-600"
                      aria-label="Save name"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditId(null)}
                      className="btn-ghost p-1.5"
                      aria-label="Cancel rename"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-slate-900 dark:text-white truncate">
                        {p.name}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-400 ml-2">
                        {p.current_elo} ELO
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditId(p.id);
                        setEditName(p.name);
                      }}
                      className="btn-ghost p-1.5"
                      aria-label={`Rename ${p.name}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDelTarget(p)}
                      className="btn-ghost p-1.5 text-rose-500"
                      aria-label={`Remove ${p.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={handleDel}
        title={`Remove ${delTarget?.name}?`}
        message="This removes the participant and their ELO history permanently."
        confirmText="Remove"
        dangerous
      />
    </>
  );
}
