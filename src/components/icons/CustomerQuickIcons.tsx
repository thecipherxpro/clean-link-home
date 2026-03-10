import React from 'react';

interface IconProps {
  className?: string;
}

const FILL = 'hsl(var(--purple-icon))';
const BG = 'hsl(var(--purple-icon-bg) / 0.12)';
const FILL_HALF = 'hsl(var(--purple-icon) / 0.5)';
const FG = 'hsl(var(--card))';

/** Book Now — sparkle + document */
export const PurpleBookNow: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="14" y="11" width="16" height="22" rx="3" fill={FILL} opacity="0.15" />
    <rect x="14" y="11" width="16" height="22" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <line x1="18" y1="18" x2="26" y2="18" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" />
    <line x1="18" y1="22" x2="24" y2="22" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" />
    <line x1="18" y1="26" x2="22" y2="26" stroke={FILL} strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="32" cy="31" r="7" fill={FILL} />
    <line x1="32" y1="27.5" x2="32" y2="34.5" stroke={FG} strokeWidth="2" strokeLinecap="round" />
    <line x1="28.5" y1="31" x2="35.5" y2="31" stroke={FG} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Bookings — calendar */
export const PurpleBookings: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="11" y="14" width="22" height="20" rx="3" fill={FILL} opacity="0.12" />
    <rect x="11" y="14" width="22" height="20" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <line x1="11" y1="21" x2="33" y2="21" stroke={FILL} strokeWidth="1.8" />
    <line x1="17" y1="11" x2="17" y2="16" stroke={FILL} strokeWidth="2.2" strokeLinecap="round" />
    <line x1="27" y1="11" x2="27" y2="16" stroke={FILL} strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="17" cy="26" r="1.8" fill={FILL} />
    <circle cx="22" cy="26" r="1.8" fill={FILL} />
    <circle cx="27" cy="26" r="1.8" fill={FILL} />
    <circle cx="17" cy="30.5" r="1.5" fill={FILL_HALF} />
    <circle cx="22" cy="30.5" r="1.5" fill={FILL_HALF} />
  </svg>
);

/** Chat — speech bubble with dots */
export const PurpleChat: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <path
      d="M11 17c0-2.76 2.24-5 5-5h14c2.76 0 5 2.24 5 5v9c0 2.76-2.24 5-5 5h-8l-6 5v-5c-2.76 0-5-2.24-5-5v-9z"
      fill={FILL} opacity="0.12"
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

/** Payments — credit card */
export const PurplePayments: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <rect x="9" y="15" width="26" height="18" rx="3" fill={FILL} opacity="0.12" />
    <rect x="9" y="15" width="26" height="18" rx="3" stroke={FILL} strokeWidth="1.8" fill="none" />
    <line x1="9" y1="21" x2="35" y2="21" stroke={FILL} strokeWidth="2" />
    <rect x="13" y="26" width="8" height="3" rx="1" fill={FILL} opacity="0.5" />
    <circle cx="30" cy="27.5" r="2" fill={FILL} />
  </svg>
);

/** Addresses — map pin with house */
export const PurpleAddresses: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <path
      d="M24 8C19.03 8 15 12.03 15 17c0 7.5 9 19 9 19s9-11.5 9-19c0-4.97-4.03-9-9-9z"
      fill={FILL} opacity="0.12"
    />
    <path
      d="M24 8C19.03 8 15 12.03 15 17c0 7.5 9 19 9 19s9-11.5 9-19c0-4.97-4.03-9-9-9z"
      stroke={FILL} strokeWidth="1.8" fill="none"
    />
    <circle cx="24" cy="17" r="4" fill={FILL} />
    <rect x="22" y="15" width="4" height="4" rx="0.5" fill={FG} />
  </svg>
);
