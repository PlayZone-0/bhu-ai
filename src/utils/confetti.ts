import confetti from 'canvas-confetti';

export function fireCelebrationConfetti() {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const goldPalette = ['#D4AF37', '#FDE68A', '#F59E0B', '#FFFFFF', '#1E3A8A'];
  const end = Date.now() + 2400;

  confetti({
    particleCount: 90,
    spread: 75,
    origin: { y: 0.62 },
    colors: goldPalette,
  });

  const frame = () => {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.65 },
      colors: goldPalette,
    });
    confetti({
      particleCount: 4,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.65 },
      colors: goldPalette,
    });
    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  };
  requestAnimationFrame(frame);
}
