import React from 'react';

interface IconProps {
  filled?: boolean;
  className?: string;
}

const C = 'currentColor';

/* ── Customer Nav Icons (refined, less fill) ── */

export const HomeIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 9.5L12 4l7 5.5V20a1 1 0 01-1 1h-4v-6a1 1 0 00-1-1h-2a1 1 0 00-1 1v6H6a1 1 0 01-1-1V9.5z" fill={C} opacity="0.15"/>
      <path d="M5 9.5L12 4l7 5.5V20a1 1 0 01-1 1h-4v-6a1 1 0 00-1-1h-2a1 1 0 00-1 1v6H6a1 1 0 01-1-1V9.5z"/>
      <path d="M10 21v-6a1 1 0 011-1h2a1 1 0 011 1v6" fill={C}/>
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 9.5L12 4l7 5.5V20a1 1 0 01-1 1h-4v-6a1 1 0 00-1-1h-2a1 1 0 00-1 1v6H6a1 1 0 01-1-1V9.5z"/>
    </svg>
  );

export const BookIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22l-7-3V5a2 2 0 012-2h10a2 2 0 012 2v14l-7 3z" fill={C} opacity="0.15"/>
      <path d="M12 22l-7-3V5a2 2 0 012-2h10a2 2 0 012 2v14l-7 3z"/>
      <path d="M12 8v5" strokeWidth="2"/>
      <path d="M9.5 10.5h5" strokeWidth="2"/>
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22l-7-3V5a2 2 0 012-2h10a2 2 0 012 2v14l-7 3z"/>
      <path d="M12 8v4"/>
      <path d="M10 10h4"/>
    </svg>
  );

export const CalendarIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="5" width="16" height="16" rx="2" fill={C} opacity="0.15"/>
      <rect x="4" y="5" width="16" height="16" rx="2"/>
      <path d="M4 10h16"/>
      <path d="M8 3v3"/>
      <path d="M16 3v3"/>
      <circle cx="8" cy="14" r="1.2" fill={C}/>
      <circle cx="12" cy="14" r="1.2" fill={C}/>
      <circle cx="16" cy="14" r="1.2" fill={C} opacity="0.4"/>
      <circle cx="8" cy="18" r="1" fill={C} opacity="0.4"/>
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="5" width="16" height="16" rx="2"/>
      <path d="M4 10h16"/>
      <path d="M8 3v3"/>
      <path d="M16 3v3"/>
      <circle cx="8" cy="14" r="1.2" fill={C}/>
      <circle cx="12" cy="14" r="1" fill={C} opacity="0.5"/>
    </svg>
  );

export const ProfileIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" fill={C} opacity="0.15"/>
      <circle cx="12" cy="8" r="4"/>
      <path d="M5 21a7 7 0 0114 0" fill={C} opacity="0.15"/>
      <path d="M5 21a7 7 0 0114 0"/>
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4"/>
      <path d="M5 21a7 7 0 0114 0"/>
    </svg>
  );

export const DashboardIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="8" height="10" rx="2" fill={C} opacity="0.15"/>
      <rect x="3" y="3" width="8" height="10" rx="2"/>
      <rect x="13" y="3" width="8" height="6" rx="2" fill={C} opacity="0.15"/>
      <rect x="13" y="3" width="8" height="6" rx="2"/>
      <rect x="13" y="11" width="8" height="10" rx="2" fill={C} opacity="0.15"/>
      <rect x="13" y="11" width="8" height="10" rx="2"/>
      <rect x="3" y="15" width="8" height="6" rx="2" fill={C} opacity="0.15"/>
      <rect x="3" y="15" width="8" height="6" rx="2"/>
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="8" height="10" rx="2"/>
      <rect x="13" y="3" width="8" height="6" rx="2"/>
      <rect x="13" y="11" width="8" height="10" rx="2"/>
      <rect x="3" y="15" width="8" height="6" rx="2"/>
    </svg>
  );

export const JobsIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="16" rx="2" fill={C} opacity="0.15"/>
      <rect x="2" y="5" width="20" height="16" rx="2"/>
      <path d="M8 5V4a2 2 0 012-2h4a2 2 0 012 2v1"/>
      <path d="M12 10v4"/>
      <path d="M10 12h4"/>
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="16" rx="2"/>
      <path d="M8 5V4a2 2 0 012-2h4a2 2 0 012 2v1"/>
    </svg>
  );

export const WalletIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2.5" fill={C} opacity="0.15"/>
      <rect x="2" y="4" width="20" height="16" rx="2.5"/>
      <path d="M2 8h20"/>
      <circle cx="17" cy="13" r="2" fill={C} opacity="0.3"/>
      <circle cx="17" cy="13" r="1" fill={C}/>
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2.5"/>
      <path d="M2 8h20"/>
      <circle cx="17" cy="13" r="1.5" fill={C} opacity="0.5"/>
    </svg>
  );

export const UsersIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill={C}><circle cx="9" cy="7" r="3.5"/><circle cx="17" cy="7" r="2.5"/><path d="M2 21a7 7 0 0114 0H2z"/><path d="M16 21a5 5 0 016 0h-6z"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="7" r="3.5"/><circle cx="17" cy="7" r="2.5"/><path d="M3 21a6 6 0 0112 0"/><path d="M16 21a4 4 0 016 0"/></svg>
  );

export const PricingIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill={C}><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5" opacity="0.6"/><path d="M2 12l10 5 10-5" opacity="0.8"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
  );

export const AnalyticsIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill={C}><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="6" width="4" height="15" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="6" width="4" height="15" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg>
  );

export const FinanceIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="6" width="20" height="14" rx="2.5" fill={C} opacity="0.15"/>
      <rect x="2" y="6" width="20" height="14" rx="2.5"/>
      <path d="M2 10h20"/>
      <path d="M6 14h.01"/>
      <path d="M10 14h4"/>
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="6" width="20" height="14" rx="2.5"/>
      <path d="M2 10h20"/>
      <path d="M6 14h.01"/>
      <path d="M10 14h4"/>
    </svg>
  );

export const ChatIcon: React.FC<IconProps> = ({ filled, className }) =>
  filled ? (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" fill={C} opacity="0.15"/>
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
    </svg>
  );

/* ── Header action icons (purple-themed) ── */

export const SearchIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7" />
    <line x1="16.5" y1="16.5" x2="21" y2="21" />
  </svg>
);

export const BellIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 01-3.46 0" />
  </svg>
);

export const MenuIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="2" strokeLinecap="round">
    <line x1="4" y1="6" x2="20" y2="6" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="4" y1="18" x2="20" y2="18" />
  </svg>
);

export const BackIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 18l-6-6 6-6" />
  </svg>
);
