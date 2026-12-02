import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

export function EloChange({
  change,
  showIcon = true,
  size = 'md',
}: {
  change: number;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const isPos = change > 0;
  const isZero = change === 0;
  const sz = { sm: 'text-xs', md: 'text-sm', lg: 'text-base' };
  const ic = { sm: 'w-3 h-3', md: 'w-4 h-4', lg: 'w-5 h-5' };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-mono tabular-nums font-semibold',
        sz[size],
        isPos && 'elo-gain',
        !isPos && !isZero && 'elo-loss',
        isZero && 'text-slate-400'
      )}
    >
      {showIcon &&
        (isPos ? (
          <TrendingUp className={ic[size]} />
        ) : isZero ? (
          <Minus className={ic[size]} />
        ) : (
          <TrendingDown className={ic[size]} />
        ))}
      {isPos ? '+' : ''}
      {change}
    </span>
  );
}
