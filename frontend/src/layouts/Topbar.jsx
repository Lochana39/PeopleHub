import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, Bell, ChevronDown, LogOut, User, KeyRound } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { getInitials } from '../utils/text';

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (!user) return null;

  function goTo(path) {
    setOpen(false);
    navigate(path);
  }

  async function handleSignOut() {
    setOpen(false);
    await logout();
    toast.info('You have been signed out.');
    navigate('/login', { replace: true });
  }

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
        <button className="profile-btn" onClick={() => setOpen((current) => !current)} aria-expanded={open}>
          <span className="avatar">{getInitials(user.fullName)}</span>
          <span className="profile-meta">
            <div className="profile-name">{user.fullName}</div>
            <div className="profile-role">{user.role}</div>
          </span>
          <ChevronDown size={16} />
        </button>
        {open && (
          <div className="dropdown">
            <button className="dropdown-item" onClick={() => goTo('/my/profile')}>
              <User size={16} /> My profile
            </button>
            <button className="dropdown-item" onClick={() => goTo('/change-password')}>
              <KeyRound size={16} /> Change password
            </button>
            <button className="dropdown-item" onClick={handleSignOut}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}