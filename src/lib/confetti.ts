import confetti from 'canvas-confetti';

export function fireArenaCreatedConfetti() {
  confetti({
    particleCount: 95,
    spread: 70,
    origin: { y: 0.6 },
    colors: ['#0EA5E9', '#F97316', '#22C55E', '#EAB308', '#EC4899'],
  });
}

export function fireMatchWinConfetti() {
  confetti({
    particleCount: 70,
    spread: 60,
    origin: { y: 0.7 },
    colors: ['#22C55E', '#0EA5E9', '#EAB308'],
  });
}
