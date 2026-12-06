import { LoaderCircle } from 'lucide-react';

export default function LoadingBlock({ label = 'Loading...' }) {
  return (
    <div className="loading-block" role="status" aria-live="polite">
      <LoaderCircle size={26} className="spin loader-icon" />
      <span>{label}</span>
    </div>
  );
}