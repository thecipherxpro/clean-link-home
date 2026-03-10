import React from 'react';

interface IconProps {
  className?: string;
}

const FILL = 'hsl(var(--purple-icon))';
const BG = 'hsl(var(--purple-icon-bg) / 0.12)';
const FILL_HALF = 'hsl(var(--purple-icon) / 0.5)';
const FILL_LIGHT = 'hsl(var(--purple-icon) / 0.15)';
const FG = 'hsl(var(--card))';

/** Admin: Users — group of people */
export const PurpleAdminUsers: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <circle cx="19" cy="16" r="4.5" fill={FILL} />
    <path d="M12 30c0-3.87 3.13-7 7-7s7 3.13 7 7" stroke={FILL} strokeWidth="2" strokeLinecap="round" fill="none" />
    <circle cx="30" cy="17.5" r="3" fill={FILL_HALF} />
    <path d="M25 30c0-2.76 2.24-5 5-5s5 2.24 5 5" stroke={FILL_HALF} strokeWidth="1.6" strokeLinecap="round" fill="none" />
  </svg>
);

/** Admin: Bookings — calendar with list */
export const PurpleAdminBookings: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="11" y="14" width="22" height="20" rx="3" fill={FILL_LIGHT} />
    <rect x="11" y="14" width="22" height="20" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <line x1="11" y1="21" x2="33" y2="21" stroke={FILL} strokeWidth="1.8" />
    <line x1="17" y1="11" x2="17" y2="16" stroke={FILL} strokeWidth="2.2" strokeLinecap="round" />
    <line x1="27" y1="11" x2="27" y2="16" stroke={FILL} strokeWidth="2.2" strokeLinecap="round" />
    <line x1="16" y1="25" x2="28" y2="25" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" />
    <line x1="16" y1="29" x2="24" y2="29" stroke={FILL_HALF} strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Admin: Pricing — layers/tiers */
export const PurpleAdminPricing: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <path d="M24 12L12 18l12 6 12-6-12-6z" fill={FILL_LIGHT} stroke={FILL} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M12 24l12 6 12-6" stroke={FILL} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
    <path d="M12 30l12 6 12-6" stroke={FILL} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
  </svg>
);

/** Admin: Analytics — bar chart */
export const PurpleAdminAnalytics: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="12" y="24" width="5" height="11" rx="1.5" fill={FILL_HALF} />
    <rect x="19.5" y="18" width="5" height="17" rx="1.5" fill={FILL} opacity="0.7" />
    <rect x="27" y="14" width="5" height="21" rx="1.5" fill={FILL} />
    <line x1="10" y1="36" x2="34" y2="36" stroke={FILL_HALF} strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Admin: Finance — banknote */
export const PurpleAdminFinance: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="9" y="15" width="26" height="18" rx="3" fill={FILL_LIGHT} />
    <rect x="9" y="15" width="26" height="18" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <line x1="9" y1="21" x2="35" y2="21" stroke={FILL} strokeWidth="1.8" />
    <circle cx="14" cy="27" r="1.2" fill={FILL} />
    <line x1="18" y1="27" x2="26" y2="27" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Stat: Revenue — coin stack */
export const IconRevenue: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <ellipse cx="22" cy="30" rx="8" ry="3.5" fill={FILL_LIGHT} stroke={FILL} strokeWidth="1.6" />
    <ellipse cx="22" cy="26" rx="8" ry="3.5" fill={FILL_LIGHT} stroke={FILL} strokeWidth="1.6" />
    <ellipse cx="22" cy="22" rx="8" ry="3.5" fill={FILL_LIGHT} stroke={FILL} strokeWidth="1.6" />
    <circle cx="31" cy="17" r="6" fill={FILL} />
    <text x="31" y="19.5" textAnchor="middle" fill={FG} fontSize="7" fontWeight="bold">€</text>
  </svg>
);

/** Stat: Providers — shield with person */
export const IconProviders: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <path d="M22 10l-10 5v7c0 7.5 10 14 10 14s10-6.5 10-14v-7l-10-5z" fill={FILL_LIGHT} stroke={FILL} strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="22" cy="20" r="3" fill={FILL} />
    <path d="M17 29a5 5 0 0110 0" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" fill="none" />
  </svg>
);
