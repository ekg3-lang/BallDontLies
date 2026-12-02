import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ExternalLink, Search } from 'lucide-react';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { EloTierBadge } from '@/components/ui/EloTierBadge';
import { cn } from '@/lib/utils';
import type { Arena, Participant } from '@/types/database';

export function LeaderboardView({
  participants,
  arena,
  arenaId,
}: {
  participants: Participant[];
  arena: Arena;
  arenaId: string;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const sorted = [...participants].sort((a, b) => b.current_elo - a.current_elo);
  const filtered = query.trim()
    ? sorted.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
    : sorted;

  const getRankStyle = (r: number) =>
    r === 1
      ? 'rank-gold'
      : r === 2
        ? 'rank-silver'
        : r === 3
          ? 'rank-bronze'
          : 'bg-slate-100 dark:bg-navy-700 text-slate-600 dark:text-slate-300';

  if (sorted.length === 0) {
    return (
      <div className="surface-card p-10 text-center">
        <p className="text-base font-semibold text-slate-900 dark:text-white">
          No {arena.mode === 'team_vs_team' ? 'teams' : 'players'} yet
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Add participants from the admin bar to start tracking rankings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sorted.length > 6 && (
        <div className="relative max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${arena.mode === 'team_vs_team' ? 'teams' : 'players'}...`}
            className="input-field pl-9 py-2 text-sm"
          />
        </div>
      )}

      <div className="surface-card overflow-hidden divide-y divide-slate-200 dark:divide-navy-700">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No matches for &ldquo;{query}&rdquo;
          </div>
        ) : (
          filtered.map((p) => {
            const rank = sorted.findIndex((x) => x.id === p.id) + 1;
            const isExpanded = expandedId === p.id;
            const total = p.wins + p.losses + p.ties;
            const winRate = total > 0 ? `${Math.round((p.wins / total) * 100)}%` : '—';

            return (
              <div key={p.id}>
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : p.id)}
                  className="w-full text-left px-4 sm:px-6 py-3.5 flex items-center gap-3 sm:gap-4 hover:bg-slate-50/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono tabular-nums font-bold shrink-0',
                      getRankStyle(rank)
                    )}
                  >
                    {rank}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        {p.name}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-navy-600">
                        ·
                      </span>
                      <EloTierBadge elo={p.current_elo} size="sm" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                      <span>
                        {p.wins}W-{p.losses}L-{p.ties}T
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{p.matches_played} played</span>
                      <span aria-hidden="true">·</span>
                      <span>Win {winRate}</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                      <AnimatedCounter value={p.current_elo} />
                    </div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">ELO</div>
                  </div>

                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-slate-400 transition-transform duration-150 shrink-0',
                      isExpanded && 'rotate-180'
                    )}
                  />
                </button>

                {isExpanded && (
                  <div className="px-4 sm:px-6 pb-4 pt-3 bg-slate-50/60 dark:bg-navy-900/40 border-t border-slate-100 dark:border-navy-700/70">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Win Rate</div>
                        <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                          {winRate}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Rating</div>
                        <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                          {p.current_elo}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Games</div>
                        <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                          {p.matches_played}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Tier</div>
                        <div className="mt-0.5">
                          <EloTierBadge elo={p.current_elo} showFlavor size="sm" />
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/70 dark:border-navy-700/60">
                      <Link
                        to={`/arena/${arenaId}/player/${p.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-700 dark:text-sunset-400 hover:underline"
                      >
                        View ELO chart &amp; full match history
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
