import { LayoutDashboard, Users, Tag, Calendar, BarChart3, Banknote, Image } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import clinlixLogo from '@/assets/clinlix-logo.png';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { t } = useLanguage();
  const location = useLocation();

  const items = [
    { title: t('dashboard'), url: '/admin', icon: LayoutDashboard },
    { title: t('users'), url: '/admin/users', icon: Users },
    { title: t('pricing'), url: '/admin/pricing', icon: Tag },
    { title: t('bookings'), url: '/admin/bookings', icon: Calendar },
    { title: t('analytics'), url: '/admin/analytics', icon: BarChart3 },
    { title: t('finance'), url: '/admin/finance', icon: Banknote },
    { title: 'Banners', url: '/admin/banners', icon: Image },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            <div className="flex items-center gap-2">
              <img src={clinlixLogo} alt="Clinlix" className="h-7 w-7 object-contain" />
              {!collapsed && <span className="text-lg font-bold text-primary">Clinlix</span>}
            </div>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === '/admin'}
                      className="hover:bg-muted/50"
                      activeClassName="bg-primary/10 text-primary font-medium"
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
