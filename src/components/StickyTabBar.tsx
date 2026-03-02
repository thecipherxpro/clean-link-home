import { cn } from '@/lib/utils';
import { Home, LayoutGrid } from 'lucide-react';

export interface StickyTab {
  key: string;
  label: string;
  icon?: React.ReactNode;
}

interface StickyTabBarProps {
  tabs: StickyTab[];
  activeTab: string;
  onTabChange: (key: string) => void;
  className?: string;
}

const StickyTabBar = ({ tabs, activeTab, onTabChange, className }: StickyTabBarProps) => {
  return (
    <div className={cn('sticky top-[52px] z-30 bg-background', className)}>
      <div className="flex items-center gap-6 px-5 border-b border-border">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => onTabChange(tab.key)}
              className={cn(
                'flex items-center gap-2 py-3.5 text-sm font-bold transition-colors relative',
                isActive
                  ? 'text-foreground'
                  : 'text-muted-foreground/60 hover:text-muted-foreground'
              )}
            >
              {tab.icon && <span className="shrink-0">{tab.icon}</span>}
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-foreground rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default StickyTabBar;
