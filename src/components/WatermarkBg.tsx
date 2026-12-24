import React from 'react';

const STAGE_BACKDROP_SRC = '/src/assets/images/kbc_stage_backdrop_1798105521567.jpg';

/**
 * Full-screen royal midnight-navy stage backdrop with subtle golden spotlight
 * depth and the requested diagonal "GAURAV BIND" background watermark.
 */
export const WatermarkBg: React.FC = () => {
  const rows = [0, 1, 2, 3, 4];
  const cols = [0, 1, 2, 3];

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Broadcast quiz stage backdrop photograph */}
      <img
        src={STAGE_BACKDROP_SRC}
        alt=""
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover opacity-25 mix-blend-screen"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />

      {/* Royal midnight-navy radial spotlight scrim */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 58% at 50% 24%, rgba(22, 42, 92, 0.56) 0%, rgba(7, 12, 28, 0.88) 62%, rgba(5, 8, 20, 0.98) 100%)',
        }}
      />

      {/* Subtle golden horizon rim glow */}
      <div
        className="absolute inset-x-0 top-0 h-px opacity-50"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(212,175,55,0.65) 50%, transparent 100%)',
        }}
      />

      {/* Requested diagonal repeating background watermark: GAURAV BIND */}
      <div className="absolute -inset-[28%] flex -rotate-[24deg] flex-col justify-center gap-24 opacity-[0.045]">
        {rows.map((r) => (
          <div
            key={r}
            className={`flex items-center justify-around gap-16 whitespace-nowrap ${
              r % 2 === 1 ? 'translate-x-28' : ''
            }`}
          >
            {cols.map((c) => (
              <span
                key={`${r}-${c}`}
                className="font-display text-5xl font-bold tracking-[0.26em] text-[#F0CB5A] sm:text-6xl lg:text-7xl"
              >
                GAURAV BIND
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
