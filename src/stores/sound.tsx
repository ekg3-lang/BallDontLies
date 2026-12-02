import React, { createContext, useContext, useEffect, useState } from 'react';

interface SoundContextValue {
  enabled: boolean;
  toggle: () => void;
}

const SoundContext = createContext<SoundContextValue>({
  enabled: false,
  toggle: () => {},
});

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('bdl-sound');
    setEnabled(stored === 'on');
  }, []);

  const toggle = () => {
    const next = !enabled;
    localStorage.setItem('bdl-sound', next ? 'on' : 'off');
    setEnabled(next);
  };

  return (
    <SoundContext.Provider value={{ enabled, toggle }}>
      {children}
    </SoundContext.Provider>
  );
}

export function useSound() {
  return useContext(SoundContext);
}
