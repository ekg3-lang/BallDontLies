import { getEloTier } from '@/lib/elo';
import { cn } from '@/lib/utils';

export function EloTierBadge({
  elo,
  showFlavor = false,
  size = 'md',
}: {
  elo: number;
  showFlavor?: boolean;
  size?: 'sm' | 'md';
}) {
  const tier = getEloTier(elo);
  return (
    <span className="inline-flex flex-col">
      <span
        className={cn(
          'inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300',
          size === 'sm' ? 'text-xs' : 'text-sm'
        )}
      >
        <span aria-hidden="true">{tier.emoji}</span>
        <span>{tier.name}</span>
      </span>
      {showFlavor && (
        <span className="text-xs text-slate-500 dark:text-slate-400 italic mt-0.5">
          {tier.flavor}
        </span>
      )}
    </span>
  );
}
