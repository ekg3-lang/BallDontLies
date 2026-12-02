import { cn } from '@/lib/utils';

export function LoadingSpinner({
  size = 'md',
  text = 'Getting warmed up...',
}: {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4',
        size === 'lg' ? 'scale-110' : size === 'sm' ? 'scale-90' : ''
      )}
    >
      <div className="wave-loader" aria-hidden="true">
        <span className="bg-ocean-400 dark:bg-sunset-400" />
        <span className="bg-ocean-500 dark:bg-sunset-500" />
        <span className="bg-ocean-600 dark:bg-sunset-600" />
        <span className="bg-ocean-500 dark:bg-sunset-500" />
        <span className="bg-ocean-400 dark:bg-sunset-400" />
      </div>
      {text && <p className="text-sm text-slate-600 dark:text-slate-400">{text}</p>}
    </div>
  );
}
