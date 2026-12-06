import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="card">
      <div className="empty-state">
        <Compass size={40} />
        <h3>Page not found</h3>
        <p>The page you are looking for does not exist or has moved.</p>
        <p style={{ marginTop: 16 }}>
          <Link className="btn btn-primary" to="/dashboard">Go to dashboard</Link>
        </p>
      </div>
    </div>
  );
}