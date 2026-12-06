import React, { useId } from 'react';

export function NovyxMark({
  className = 'w-6 h-6',
  spinning = false,
}: {
  className?: string;
  spinning?: boolean;
}) {
  const gradId = useId();

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${spinning ? 'animate-spin [animation-duration:2.8s]' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="52%" stopColor="#9B72CB" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      <path
        d="M16 2C16.55 10.15 21.85 15.45 30 16C21.85 16.55 16.55 21.85 16 30C15.45 21.85 10.15 16.55 2 16C10.15 15.45 15.45 10.15 16 2Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}
