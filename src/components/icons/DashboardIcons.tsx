import React from 'react';

interface IconProps {
  className?: string;
}

const FILL = 'hsl(var(--purple-icon))';
const BG = 'hsl(var(--purple-icon-bg) / 0.12)';
const FILL_HALF = 'hsl(var(--purple-icon) / 0.5)';
const FILL_LIGHT = 'hsl(var(--purple-icon) / 0.15)';

/** Stat card: Total Bookings — person silhouette with secondary figure */
export const IconTotalBookings: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <circle cx="19" cy="16" r="4.5" fill={FILL} />
    <path d="M12 30c0-3.87 3.13-7 7-7s7 3.13 7 7" stroke={FILL} strokeWidth="2" strokeLinecap="round" fill="none" />
    <circle cx="30" cy="17.5" r="3" fill={FILL_HALF} />
    <path d="M25 30c0-2.76 2.24-5 5-5s5 2.24 5 5" stroke={FILL_HALF} strokeWidth="1.6" strokeLinecap="round" fill="none" />
  </svg>
);

/** Stat card: Active Now — clipboard with checkmark */
export const IconActiveNow: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="13" y="11" width="18" height="23" rx="3" fill={FILL_LIGHT} />
    <rect x="13" y="11" width="18" height="23" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <line x1="17" y1="18" x2="27" y2="18" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" />
    <line x1="17" y1="22" x2="25" y2="22" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" />
    <line x1="17" y1="26" x2="22" y2="26" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="31" cy="29" r="6" fill={FILL} />
    <path d="M28 29l2 2 4-4" stroke="hsl(var(--card))" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Stat card: Today's Jobs — briefcase */
export const IconTodaysJobs: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="10" y="18" width="24" height="16" rx="3" fill={FILL_LIGHT} />
    <rect x="10" y="18" width="24" height="16" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <path d="M17 18v-4a2.5 2.5 0 012.5-2.5h5A2.5 2.5 0 0127 14v4" stroke={FILL} strokeWidth="1.8" />
    <line x1="10" y1="26" x2="34" y2="26" stroke={FILL_HALF} strokeWidth="1.5" />
    <circle cx="22" cy="26" r="2.5" fill={FILL} />
  </svg>
);

/** Stat card: Earnings — wallet with euro */
export const IconEarnings: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="10" y="15" width="24" height="18" rx="3" fill={FILL_LIGHT} />
    <rect x="10" y="15" width="24" height="18" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <path d="M10 21h24" stroke={FILL_HALF} strokeWidth="1.5" />
    <circle cx="29" cy="27" r="3.5" fill={FILL} />
    <text x="29" y="29.5" textAnchor="middle" fill="hsl(var(--card))" fontSize="6" fontWeight="bold">€</text>
  </svg>
);

// Keep old exports as aliases for backward compatibility
export const IconBookNow = IconTotalBookings;
export const IconCalendar = IconActiveNow;
export const IconChat = IconTodaysJobs;
export const IconAddresses = IconEarnings;
export const IconWallet = IconEarnings;
export const IconJobs = IconTodaysJobs;
