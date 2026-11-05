import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const toTitle = (s) => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function Breadcrumbs() {
  const { pathname, search } = useLocation();
  const parts = pathname.split('/').filter(Boolean);

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to={{ pathname: '/dashboard', search }}>Home</Link>
      {parts.map((part, i) => {
        const isLast = i === parts.length - 1;
        const to = '/' + parts.slice(0, i + 1).join('/');
        return (
          <span key={to} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ChevronRight size={14} />
            {isLast
              ? <span className="current">{toTitle(part)}</span>
              : <Link to={{ pathname: to, search }}>{toTitle(part)}</Link>}
          </span>
        );
      })}
    </nav>
  );
}