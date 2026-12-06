import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Breadcrumbs from '../components/Breadcrumbs';
import { FORCED_PASSWORD_NAV, NAV_BY_ROLE } from '../config/navigation';
import { useAuth } from '../context/useAuth';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const isMobile = () => window.matchMedia('(max-width: 900px)').matches;

export default function AppShell() {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const items = user.mustChangePassword ? FORCED_PASSWORD_NAV : NAV_BY_ROLE[user.role];
  const toggleMenu = () => (isMobile() ? setMobileOpen((open) => !open) : setCollapsed((c) => !c));

  return (
    <div className="app-shell">
      <Sidebar items={items} collapsed={collapsed} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className={`main-area ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <Topbar onMenuClick={toggleMenu} />
        <main className="page">
          <Breadcrumbs />
          <Outlet context={{ role: user.role, user }} />
        </main>
      </div>
    </div>
  );
}