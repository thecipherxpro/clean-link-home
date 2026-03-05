import React from 'react';

interface IconProps {
  className?: string;
}

/** Stat card: Total Bookings / Total Applicants — person silhouette with secondary figure */
export const IconTotalBookings: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <circle cx="16" cy="14" r="4" fill="hsl(var(--primary))" />
    <path d="M10 26c0-3.314 2.686-6 6-6s6 2.686 6 6" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" fill="none" />
    <circle cx="25" cy="15" r="2.5" fill="hsl(var(--primary) / 0.5)" />
    <path d="M21 26c0-2.21 1.79-4 4-4s4 1.79 4 4" stroke="hsl(var(--primary) / 0.5)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
  </svg>
);

/** Stat card: Active Now / Active Listings — clipboard with checkmark */
export const IconActiveNow: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <rect x="12" y="10" width="16" height="20" rx="2" stroke="hsl(var(--primary))" strokeWidth="1.8" fill="none" />
    <line x1="16" y1="16" x2="24" y2="16" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="16" y1="20" x2="22" y2="20" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="16" y1="24" x2="20" y2="24" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="26" cy="25" r="5" fill="hsl(var(--primary) / 0.15)" stroke="hsl(var(--primary))" strokeWidth="1.5" />
    <path d="M23.5 25l1.5 1.5 3-3" stroke="hsl(var(--primary))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Quick action: Book Now / Post Shift — document with plus */
export const IconBookNow: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <rect x="12" y="9" width="16" height="20" rx="2" stroke="hsl(var(--primary))" strokeWidth="1.8" fill="none" />
    <line x1="16" y1="15" x2="24" y2="15" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="16" y1="19" x2="22" y2="19" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="26" cy="26" r="5.5" fill="hsl(var(--primary))" />
    <line x1="26" y1="23.5" x2="26" y2="28.5" stroke="hsl(var(--primary-foreground))" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="23.5" y1="26" x2="28.5" y2="26" stroke="hsl(var(--primary-foreground))" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Quick action: Bookings / My Shifts — calendar with dots */
export const IconCalendar: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <rect x="10" y="12" width="20" height="18" rx="2.5" stroke="hsl(var(--primary))" strokeWidth="1.8" fill="none" />
    <line x1="10" y1="18" x2="30" y2="18" stroke="hsl(var(--primary))" strokeWidth="1.8" />
    <line x1="16" y1="9" x2="16" y2="14" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" />
    <line x1="24" y1="9" x2="24" y2="14" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" />
    <circle cx="16" cy="23" r="1.5" fill="hsl(var(--primary))" />
    <circle cx="20" cy="23" r="1.5" fill="hsl(var(--primary))" />
    <circle cx="24" cy="23" r="1.5" fill="hsl(var(--primary))" />
    <circle cx="16" cy="27" r="1.5" fill="hsl(var(--primary) / 0.4)" />
    <circle cx="20" cy="27" r="1.5" fill="hsl(var(--primary) / 0.4)" />
  </svg>
);

/** Quick action: Chat — speech bubble */
export const IconChat: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <path d="M10 15c0-2.21 1.79-4 4-4h12c2.21 0 4 1.79 4 4v8c0 2.21-1.79 4-4 4h-7l-5 4v-4h-0c-2.21 0-4-1.79-4-4v-8z" stroke="hsl(var(--primary))" strokeWidth="1.8" fill="none" />
    <circle cx="16" cy="19" r="1.5" fill="hsl(var(--primary))" />
    <circle cx="20" cy="19" r="1.5" fill="hsl(var(--primary))" />
    <circle cx="24" cy="19" r="1.5" fill="hsl(var(--primary))" />
  </svg>
);

/** Quick action: Addresses / Pharmacies — house with plus */
export const IconAddresses: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <path d="M20 10l10 8H10l10-8z" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinejoin="round" fill="none" />
    <rect x="13" y="18" width="14" height="12" rx="1" stroke="hsl(var(--primary))" strokeWidth="1.8" fill="none" />
    <rect x="17" y="23" width="6" height="7" rx="0.5" stroke="hsl(var(--primary))" strokeWidth="1.5" fill="none" />
    <line x1="20" y1="12" x2="20" y2="15" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="18.5" y1="13.5" x2="21.5" y2="13.5" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Stat card: Today's Jobs — briefcase */
export const IconTodaysJobs: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <rect x="9" y="15" width="22" height="14" rx="2.5" stroke="hsl(var(--primary))" strokeWidth="1.8" fill="none" />
    <path d="M15 15v-3a2 2 0 012-2h6a2 2 0 012 2v3" stroke="hsl(var(--primary))" strokeWidth="1.8" />
    <line x1="9" y1="22" x2="31" y2="22" stroke="hsl(var(--primary) / 0.4)" strokeWidth="1.5" />
    <circle cx="20" cy="22" r="2" fill="hsl(var(--primary))" />
  </svg>
);

/** Stat card: Earnings — wallet/dollar */
export const IconEarnings: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <rect x="9" y="13" width="22" height="16" rx="2.5" stroke="hsl(var(--primary))" strokeWidth="1.8" fill="none" />
    <path d="M9 18h22" stroke="hsl(var(--primary) / 0.4)" strokeWidth="1.5" />
    <circle cx="26" cy="23" r="3" fill="hsl(var(--primary) / 0.15)" stroke="hsl(var(--primary))" strokeWidth="1.5" />
    <text x="26" y="25.5" textAnchor="middle" fill="hsl(var(--primary))" fontSize="6" fontWeight="bold">€</text>
  </svg>
);

/** Quick action: Wallet */
export const IconWallet: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <rect x="9" y="13" width="22" height="16" rx="2.5" stroke="hsl(var(--primary))" strokeWidth="1.8" fill="none" />
    <path d="M9 13l13-3v3" stroke="hsl(var(--primary))" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="25" cy="22" r="2.5" fill="hsl(var(--primary))" />
  </svg>
);

/** Quick action: Jobs — search/briefcase */
export const IconJobs: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="40" height="40" rx="10" fill="hsl(var(--primary) / 0.12)" />
    <circle cx="18" cy="18" r="6" stroke="hsl(var(--primary))" strokeWidth="1.8" fill="none" />
    <line x1="22.5" y1="22.5" x2="28" y2="28" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinecap="round" />
    <line x1="15" y1="18" x2="21" y2="18" stroke="hsl(var(--primary))" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="18" y1="15" x2="18" y2="21" stroke="hsl(var(--primary))" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
