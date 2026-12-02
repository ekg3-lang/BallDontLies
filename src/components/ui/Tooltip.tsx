import { HelpCircle } from 'lucide-react';

export function Tooltip({ text }: { text: string }) {
  return (
    <span className="tooltip-trigger ml-1.5 cursor-help" tabIndex={0} aria-label={text}>
      <HelpCircle className="w-4 h-4 text-slate-400 dark:text-slate-500" />
      <span className="tooltip-content whitespace-normal font-normal">{text}</span>
    </span>
  );
}
