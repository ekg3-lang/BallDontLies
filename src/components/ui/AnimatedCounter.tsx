import { useEffect, useState, useRef } from 'react';
import { cn } from '@/lib/utils';

export function AnimatedCounter({
  value,
  duration = 800,
  className,
}: {
  value: number;
  duration?: number;
  className?: string;
}) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);

  useEffect(() => {
    const start = prevValue.current;
    const end = value;
    const diff = end - start;
    if (diff === 0) {
      setDisplayValue(end);
      return;
    }
    const startTime = Date.now();
    let frameId = 0;
    const animate = () => {
      const progress = Math.min((Date.now() - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(start + diff * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      } else {
        prevValue.current = end;
      }
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);

  return <span className={cn('font-mono tabular-nums', className)}>{displayValue}</span>;
}
