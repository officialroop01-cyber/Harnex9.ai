import React from 'react';
import { NovyxMark } from './NovyxLogo';

interface HarnexOrbProps {
  size?: 'sm' | 'md' | 'lg';
  isActive?: boolean;
  label?: string;
}

export function HarnexOrb({ size = 'lg', isActive = false, label }: HarnexOrbProps) {
  const dimensions =
    size === 'sm'
      ? 'w-20 h-20'
      : size === 'md'
        ? 'w-28 h-28 sm:w-32 sm:h-32'
        : 'w-32 h-32 sm:w-40 sm:h-40';

  const coreMark =
    size === 'sm'
      ? 'w-7 h-7'
      : size === 'md'
        ? 'w-10 h-10'
        : 'w-11 h-11 sm:w-14 sm:h-14';

  return (
    <div
      className={`relative flex items-center justify-center ${dimensions} mx-auto select-none group`}
      aria-label={label || 'Harnex9 AI Neural Core'}
    >
      {/* Volumetric Outer Halo */}
      <div
        aria-hidden="true"
        className="absolute -inset-4 rounded-full blur-2xl hx-orb-pulse pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.28) 0%, rgba(59,130,246,0.2) 42%, rgba(168,85,247,0.18) 68%, transparent 80%)',
        }}
      />

      {/* Outer Conic Orbital Arc */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full p-[1.5px] hx-orb-spin pointer-events-none"
        style={{
          background:
            'conic-gradient(from 0deg, rgba(34,211,238,0.85), rgba(59,130,246,0.12) 32%, rgba(168,85,247,0.85) 62%, rgba(34,211,238,0.1) 88%, rgba(34,211,238,0.85))',
        }}
      >
        <div className="w-full h-full rounded-full bg-[#F4F6FB] dark:bg-[#050505]" />
      </div>

      {/* Counter-Rotating Inner Ring */}
      <div
        aria-hidden="true"
        className="absolute inset-2.5 rounded-full border border-dashed border-cyan-500/40 dark:border-cyan-400/35 hx-orb-spin-reverse pointer-events-none"
      />

      {/* Secondary Tilted Horizon Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-full border border-purple-500/30 dark:border-purple-400/30 pointer-events-none transition-transform duration-500 group-hover:scale-105"
      />

      {/* Pure Black Core Sphere */}
      <div className="relative z-10 w-[68%] h-[68%] rounded-full bg-white/90 dark:bg-[#000000] border border-slate-200 dark:border-white/15 shadow-[inset_0_1px_14px_rgba(34,211,238,0.22),0_0_28px_-6px_rgba(59,130,246,0.55)] flex items-center justify-center transition-transform duration-500 group-hover:scale-105">
        <div
          aria-hidden="true"
          className="absolute inset-1 rounded-full opacity-65 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 32% 28%, rgba(34,211,238,0.28), rgba(168,85,247,0.12) 55%, transparent 78%)',
          }}
        />
        <NovyxMark className={`${coreMark} relative z-10`} spinning={isActive} />
      </div>
    </div>
  );
}
