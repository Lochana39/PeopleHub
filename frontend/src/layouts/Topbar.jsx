import { useEffect, useRef, useState } from 'react';
import { Menu, Search, Bell, ChevronDown, LogOut, User } from 'lucide-react';

export default function Topbar({ role, onMenuClick }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onMenuClick} aria-label="Toggle menu">
        <Menu size={22} />
      </button>

      <div className="search-box">
        <Search size={18} />
        <input type="search" placeholder="Search..." aria-label="Global search" />
      </div>

      <div className="topbar-spacer" />

      <button className="icon-btn" aria-label="Notifications"><Bell size={20} /></button>

      <div className="profile" ref={ref}>
        <button className="profile-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className="avatar">PU</span>
          <span className="profile-meta">
            <div className="profile-name">Preview User</div>
            <div className="profile-role">{role}</div>
          </span>
          <ChevronDown size={16} />
        </button>
        {open && (
          <div className="dropdown">
            <button className="dropdown-item"><User size={16} /> My profile</button>
            <button className="dropdown-item"><LogOut size={16} /> Sign out</button>
          </div>
        )}
      </div>
    </header>
  );
}