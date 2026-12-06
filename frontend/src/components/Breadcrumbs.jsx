import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const toTitle = (text) => text.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const parts = pathname.split('/').filter(Boolean);

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to="/dashboard">Home</Link>
      {parts.map((part, index) => {
        const isLast = index === parts.length - 1;
        const to = '/' + parts.slice(0, index + 1).join('/');
        return (
          <span key={to} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ChevronRight size={14} />
            {isLast ? <span className="current">{toTitle(part)}</span> : <Link to={to}>{toTitle(part)}</Link>}
          </span>
        );
      })}
    </nav>
  );
}