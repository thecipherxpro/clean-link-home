import React from 'react';

interface IconProps {
  className?: string;
}

const FILL = 'hsl(var(--purple-icon))';
const BG = 'hsl(var(--purple-icon-bg) / 0.12)';
const FILL_HALF = 'hsl(var(--purple-icon) / 0.5)';
const FILL_LIGHT = 'hsl(var(--purple-icon) / 0.15)';
const FG = 'hsl(var(--card))';

/** Jobs — magnifying glass with briefcase */
export const PurpleJobs: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <circle cx="21" cy="21" r="7.5" fill={FILL_LIGHT} />
    <circle cx="21" cy="21" r="7.5" stroke={FILL} strokeWidth="1.8" fill="none" />
    <line x1="26.5" y1="26.5" x2="34" y2="34" stroke={FILL} strokeWidth="2.8" strokeLinecap="round" />
    <rect x="17.5" y="19" width="7" height="5" rx="1" stroke={FILL} strokeWidth="1.3" fill="none" />
    <path d="M19.5 19v-1.5a1.5 1.5 0 011.5-1.5h0a1.5 1.5 0 011.5 1.5V19" stroke={FILL} strokeWidth="1.2" />
  </svg>
);

/** Bookings — calendar with check */
export const PurpleProviderBookings: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="11" y="14" width="22" height="20" rx="3" fill={FILL_LIGHT} />
    <rect x="11" y="14" width="22" height="20" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <line x1="11" y1="21" x2="33" y2="21" stroke={FILL} strokeWidth="1.8" />
    <line x1="17" y1="11" x2="17" y2="16" stroke={FILL} strokeWidth="2.2" strokeLinecap="round" />
    <line x1="27" y1="11" x2="27" y2="16" stroke={FILL} strokeWidth="2.2" strokeLinecap="round" />
    <path d="M17 27l2.5 2.5 5-5" stroke={FILL} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Chat — speech bubbles */
export const PurpleProviderChat: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <path
      d="M11 17c0-2.76 2.24-5 5-5h14c2.76 0 5 2.24 5 5v9c0 2.76-2.24 5-5 5h-8l-6 5v-5c-2.76 0-5-2.24-5-5v-9z"
      fill={FILL_LIGHT}
    />
    <path
      d="M11 17c0-2.76 2.24-5 5-5h14c2.76 0 5 2.24 5 5v9c0 2.76-2.24 5-5 5h-8l-6 5v-5c-2.76 0-5-2.24-5-5v-9z"
      stroke={FILL} strokeWidth="1.8" fill="none"
    />
    <circle cx="18" cy="21.5" r="2" fill={FILL} />
    <circle cx="24" cy="21.5" r="2" fill={FILL} />
    <circle cx="30" cy="21.5" r="2" fill={FILL_HALF} />
  </svg>
);

/** Wallet — wallet with coin */
export const PurpleWallet: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="10" y="15" width="24" height="18" rx="3" fill={FILL_LIGHT} />
    <rect x="10" y="15" width="24" height="18" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <path d="M10 15l15-4v4" stroke={FILL} strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="29" cy="25" r="3.5" fill={FILL} />
    <circle cx="29" cy="25" r="1.5" fill={FG} />
  </svg>
);
