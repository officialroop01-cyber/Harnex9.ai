import React, { useId } from 'react';

export function NovyxMark({
  className = 'w-6 h-6',
  spinning = false,
}: {
  className?: string;
  spinning?: boolean;
}) {
  const gradId = useId();
  const ringId = useId();

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${spinning ? 'animate-spin [animation-duration:3s]' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="5" y1="5" x2="31" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="50%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <linearGradient id={ringId} x1="2" y1="18" x2="34" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.65" />
          <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#A855F7" stopOpacity="0.65" />
        </linearGradient>
      </defs>
      <circle
        cx="18"
        cy="18"
        r="15"
        stroke={`url(#${ringId})`}
        strokeWidth="1.35"
        strokeDasharray="6 4"
      />
      <path
        d="M18 4.5C18.58 12.1 23.9 17.42 31.5 18C23.9 18.58 18.58 23.9 18 31.5C17.42 23.9 12.1 18.58 4.5 18C12.1 17.42 17.42 12.1 18 4.5Z"
        fill={`url(#${gradId})`}
      />
      <circle cx="18" cy="18" r="2.4" fill="#FFFFFF" fillOpacity="0.92" />
    </svg>
  );
}
