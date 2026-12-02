import { useEffect, useRef } from 'react';

export function BeachBackground() {
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (!bgRef.current) return;
      const y = window.scrollY;
      const sky = bgRef.current.querySelector('.beach-sky') as HTMLElement | null;
      const ocean = bgRef.current.querySelector('.beach-ocean') as HTMLElement | null;
      const sand = bgRef.current.querySelector('.beach-sand') as HTMLElement | null;
      if (sky) sky.style.transform = `translateY(${y * 0.08}px)`;
      if (ocean) ocean.style.transform = `translateY(${y * 0.04}px)`;
      if (sand) sand.style.transform = `translateY(${y * 0.015}px)`;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div ref={bgRef} className="beach-bg" aria-hidden="true">
      <div className="beach-sky parallax-layer">
        <div className="cloud cloud-1" />
        <div className="cloud cloud-2" />
        <div className="cloud cloud-3" />
        <div className="absolute top-[9%] right-[14%] w-14 h-14 rounded-full bg-amber-200 dark:bg-amber-100 opacity-80 dark:opacity-30 blur-sm" />
      </div>
      <div className="beach-ocean parallax-layer">
        <div className="ocean-shimmer" />
        <div className="absolute bottom-0 left-0 right-0">
          <div className="wave wave-1" />
          <div className="wave wave-2" />
          <div className="wave wave-3" />
        </div>
      </div>
      <div className="beach-sand parallax-layer">
        <div className="sand-texture" />
      </div>
    </div>
  );
}
