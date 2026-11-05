import { useState } from 'react';
import { Outlet, useSearchParams } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Breadcrumbs from '../components/Breadcrumbs';
import { NAV_BY_ROLE } from '../config/navigation';

const isMobile = () => window.matchMedia('(max-width: 900px)').matches;

export default function AppShell() {
  // PHASE 1 ONLY: role comes from ?role=ADMIN|HR|EMPLOYEE so you can preview each menu.
  // In Phase 5 this is replaced by the real logged-in user from AuthContext.
  const [params] = useSearchParams();
  const requested = params.get('role')?.toUpperCase();
  const role = NAV_BY_ROLE[requested] ? requested : 'ADMIN';

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleMenu = () => (isMobile() ? setMobileOpen((o) => !o) : setCollapsed((c) => !c));

  return (
    <div className="app-shell">
      <Sidebar role={role} collapsed={collapsed} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className={`main-area ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <Topbar role={role} onMenuClick={toggleMenu} />
        <main className="page">
          <Breadcrumbs />
          <Outlet context={{ role }} />
        </main>
      </div>
    </div>
  );
}