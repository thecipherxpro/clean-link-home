import React from 'react';

interface IconProps {
  filled?: boolean;
  className?: string;
}

const iconBase = "h-6 w-6";

export const HomeIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M12 3L4 9v12h5v-7h6v7h5V9l-8-6z"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9.5L12 4l7 5.5V20a1 1 0 01-1 1h-3.5v-6.5h-5V21H6a1 1 0 01-1-1V9.5z"/></svg>
  );

export const BookIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M17 3H7a2 2 0 00-2 2v16l7-3 7 3V5a2 2 0 00-2-2z"/><path d="M12 8v4m-2-2h4" fillRule="evenodd"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3H7a2 2 0 00-2 2v16l7-3 7 3V5a2 2 0 00-2-2z"/><path d="M12 8v4m-2-2h4"/></svg>
  );

export const CalendarIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M8 2v2H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2V2h-2v2h-4V2H8z"/><rect x="7" y="10" width="3" height="3" rx="0.5" fill="hsl(var(--primary-foreground))"/><rect x="10.5" y="10" width="3" height="3" rx="0.5" fill="hsl(var(--primary-foreground))"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2v3m8-3v3M4 9h16"/><rect x="7" y="12" width="3" height="3" rx="0.5"/></svg>
  );

export const ChatIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4a2 2 0 00-2 2v12a2 2 0 002 2h3l3 4 3-4h7a2 2 0 002-2V4a2 2 0 00-2-2z"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 2H4a2 2 0 00-2 2v12a2 2 0 002 2h3l3 4 3-4h7a2 2 0 002-2V4a2 2 0 00-2-2z"/></svg>
  );

export const ProfileIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 10-16 0h16z"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0114 0"/></svg>
  );

export const DashboardIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="6" rx="2"/><rect x="13" y="11" width="8" height="10" rx="2"/><rect x="3" y="15" width="8" height="6" rx="2"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="6" rx="2"/><rect x="13" y="11" width="8" height="10" rx="2"/><rect x="3" y="15" width="8" height="6" rx="2"/></svg>
  );

export const JobsIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M10 2h4a2 2 0 012 2v1h4a2 2 0 012 2v13a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2h4V4a2 2 0 012-2zm0 2v1h4V4h-4z"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="16" rx="2"/><path d="M8 5V4a2 2 0 012-2h4a2 2 0 012 2v1"/></svg>
  );

export const WalletIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M2 6a2 2 0 012-2h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/><rect x="15" y="10" width="5" height="4" rx="1" fill="hsl(var(--primary-foreground))"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20"/><rect x="15" y="11" width="4" height="3" rx="1"/></svg>
  );

export const UsersIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="7" r="3.5"/><circle cx="17" cy="7" r="2.5"/><path d="M2 21a7 7 0 0114 0H2z"/><path d="M16 21a5 5 0 016 0h-6z"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="7" r="3.5"/><circle cx="17" cy="7" r="2.5"/><path d="M3 21a6 6 0 0112 0"/><path d="M16 21a4 4 0 016 0"/></svg>
  );

export const PricingIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5" opacity="0.6"/><path d="M2 12l10 5 10-5" opacity="0.8"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
  );

export const AnalyticsIcon: React.FC<IconProps> = ({ filled, className = iconBase }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="6" width="4" height="15" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="6" width="4" height="15" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg>
  );
