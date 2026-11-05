import { NavLink, useLocation } from 'react-router-dom';
import { Building2, X } from 'lucide-react';
import { NAV_BY_ROLE } from '../config/navigation';

export default function Sidebar({ role, collapsed, mobileOpen, onClose }) {
  const { search } = useLocation(); // keeps ?role=... while previewing
  const items = NAV_BY_ROLE[role];

  return (
    <>
      <div className={`sidebar-overlay ${mobileOpen ? 'is-visible' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-logo"><Building2 size={20} /></div>
          <span className="brand-text">PeopleHub</span>
          <button className="icon-btn sidebar-close" onClick={onClose} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {items.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={{ pathname: path, search }}
              className="nav-link"
              title={label}
              onClick={onClose}
              end
            >
              <Icon size={20} />
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}