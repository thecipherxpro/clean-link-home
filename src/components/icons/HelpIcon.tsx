import React from 'react';

interface IconProps {
  className?: string;
}

const FILL = 'hsl(var(--purple-icon))';
const BG = 'hsl(var(--purple-icon-bg) / 0.12)';
const FILL_HALF = 'hsl(var(--purple-icon) / 0.5)';
const FG = 'hsl(var(--card))';

/** Help — question mark in circle */
export const PurpleHelp: React.FC<IconProps> = ({ className }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="48" rx="14" fill={BG} />
    <circle cx="22" cy="22" r="10" fill={FILL} opacity="0.12" />
    <circle cx="22" cy="22" r="10" stroke={FILL} strokeWidth="1.8" fill="none" />
    <text x="22" y="26" textAnchor="middle" fill={FILL} fontSize="14" fontWeight="bold">?</text>
    <circle cx="31" cy="31" r="6" fill={FILL} />
    <path d="M29 31h4m-2-2v4" stroke={FG} strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
