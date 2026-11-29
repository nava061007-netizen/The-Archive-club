import React from 'react';
import { StudentId } from '../game/types';

export const ArchiveClubLogo: React.FC<{ className?: string }> = ({ className = 'w-full max-w-md' }) => (
  <svg
    viewBox="0 0 420 116"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="The Archive Club"
  >
    {/* Astrolabe & Compass Crest */}
    <circle cx="46" cy="56" r="34" stroke="#d4a259" strokeWidth="2.2" />
    <circle cx="46" cy="56" r="25" stroke="#8b6b3c" strokeWidth="1.2" strokeDasharray="3 3" />
    <path d="M46 16V96M6 56H86" stroke="#d4a259" strokeWidth="1.4" opacity="0.65" />
    <path
      d="M46 28L52 50L74 56L52 62L46 84L40 62L18 56L40 50L46 28Z"
      fill="#d4a259"
      fillOpacity="0.22"
      stroke="#f5c469"
      strokeWidth="1.5"
    />
    <circle cx="46" cy="56" r="5" fill="#f5c469" />

    {/* Editorial Title Lockup */}
    <text
      x="100"
      y="34"
      fill="#b89a6a"
      fontSize="12"
      fontWeight="600"
      letterSpacing="4.5"
      fontFamily="Plus Jakarta Sans, sans-serif"
    >
      CAMPUS EXPEDITIONS
    </text>
    <text
      x="98"
      y="72"
      fill="#f3ecde"
      fontSize="36"
      fontWeight="700"
      fontFamily="Fraunces, Georgia, serif"
    >
      The Archive Club
    </text>
    <line x1="100" y1="86" x2="395" y2="86" stroke="#d4a259" strokeWidth="1.5" opacity="0.6" />
    <text
      x="100"
      y="102"
      fill="#9aa6b5"
      fontSize="11.5"
      fontWeight="500"
      fontFamily="Plus Jakarta Sans, sans-serif"
    >
      Curfew Stealth · Historical Ciphers · Fragile Relic Recovery
    </text>
  </svg>
);

export const RoleIcon: React.FC<{ role: StudentId; className?: string }> = ({
  role,
  className = 'w-5 h-5',
}) => {
  if (role === 'history') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="10" cy="10" r="6" stroke="currentColor" strokeWidth="2" />
        <path d="M14.5 14.5L20 20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M8 10h4M10 8v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (role === 'engineer') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.5-.5-.5-2.5 2.3-2.3Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (role === 'scout') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="6" y="4" width="12" height="16" rx="6" stroke="currentColor" strokeWidth="2" />
        <path d="M12 8v8M9 12h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="8" width="16" height="9" rx="2" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="8" cy="19" r="2" fill="currentColor" />
      <circle cx="16" cy="19" r="2" fill="currentColor" />
      <path d="M12 8V4M9 4h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
};
