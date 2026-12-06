import React from 'react';

const PARTICLES = [
  { left: '8%', top: '18%', size: 3, color: '#22D3EE', dur: '10s', delay: '0s' },
  { left: '19%', top: '72%', size: 2, color: '#3B82F6', dur: '12s', delay: '-3s' },
  { left: '28%', top: '26%', size: 2, color: '#A855F7', dur: '8.5s', delay: '-1.5s' },
  { left: '42%', top: '12%', size: 3, color: '#38BDF8', dur: '11s', delay: '-4s' },
  { left: '58%', top: '82%', size: 2, color: '#22D3EE', dur: '9.5s', delay: '-2s' },
  { left: '72%', top: '22%', size: 3, color: '#A855F7', dur: '13s', delay: '-5s' },
  { left: '84%', top: '64%', size: 2, color: '#3B82F6', dur: '10.5s', delay: '-2.5s' },
  { left: '91%', top: '34%', size: 3, color: '#22D3EE', dur: '11.5s', delay: '-6s' },
  { left: '14%', top: '48%', size: 2, color: '#A855F7', dur: '14s', delay: '-4.5s' },
  { left: '66%', top: '44%', size: 2, color: '#38BDF8', dur: '9s', delay: '-1s' },
];

export function AmbientParticles({ enabled = true }: { enabled?: boolean }) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
    >
      {/* Subtle 2035 horizon line grid mask */}
      <div
        className="absolute inset-0 opacity-[0.035] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.4) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 42%, black 20%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 65% at 50% 42%, black 20%, transparent 80%)',
        }}
      />

      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="absolute rounded-full hx-particle hidden dark:block"
          style={
            {
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              boxShadow: `0 0 10px ${p.color}`,
              '--p-dur': p.dur,
              '--p-delay': p.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
