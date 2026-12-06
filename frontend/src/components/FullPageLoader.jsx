import { LoaderCircle } from 'lucide-react';

export default function FullPageLoader({ label = 'Loading...' }) {
  return (
    <div className="center-page" role="status" aria-live="polite">
      <div>
        <LoaderCircle size={36} className="spin loader-icon" />
        <p className="center-text">{label}</p>
      </div>
    </div>
  );
}