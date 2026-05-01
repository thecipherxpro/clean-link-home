import { NavLink } from "react-router-dom";
import { Home, Grid2X2, Bookmark, MessageCircle, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type NavItem = {
  label: string;
  path: string;
  icon: LucideIcon;
};

const navItems: NavItem[] = [
  { label: "Home", path: "/", icon: Home },
  { label: "Category", path: "/category", icon: Grid2X2 },
  { label: "Booking", path: "/booking", icon: Bookmark },
  { label: "Chat", path: "/chat", icon: MessageCircle },
  { label: "Profile", path: "/profile", icon: User },
];

/**
 * Mobile-only floating bottom navigation.
 * iOS-style: white rounded container, soft shadow, safe-area aware.
 */
export default function BottomNavigation() {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
      role="navigation"
      aria-label="Bottom navigation"
    >
      <div
        className="
          mx-auto max-w-md
          rounded-t-[28px]
          border border-gray-100
          bg-white
          px-3 pt-3
          shadow-[0_-8px_30px_rgba(15,23,42,0.12)]
        "
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 10px)" }}
      >
        <div className="flex items-center justify-between">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  [
                    "flex min-w-0 flex-1 flex-col items-center justify-center gap-1",
                    "rounded-2xl px-2 py-1.5",
                    "transition-all duration-200 active:scale-[0.94]",
                    isActive ? "text-indigo-600" : "text-gray-900 hover:text-indigo-500",
                  ].join(" ")
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={24}
                      strokeWidth={isActive ? 2.5 : 2}
                      fill={isActive ? "currentColor" : "none"}
                      className="transition-all duration-200"
                    />
                    <span
                      className={[
                        "text-xs leading-none tracking-tight",
                        isActive ? "font-semibold" : "font-medium",
                      ].join(" ")}
                    >
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
