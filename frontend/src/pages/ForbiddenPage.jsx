import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';

export default function ForbiddenPage() {
  return (
    <div className="center-page">
      <div>
        <Lock size={44} className="muted-icon" />
        <h1 className="center-title">Access denied</h1>
        <p className="center-text">Your role does not have permission to open this page.</p>
        <div className="center-actions">
          <Link className="btn btn-primary" to="/dashboard">Go to dashboard</Link>
        </div>
      </div>
    </div>
  );
}