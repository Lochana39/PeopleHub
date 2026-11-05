import { Hammer } from 'lucide-react';
import EmptyState from '../components/EmptyState';

export default function PlaceholderPage() {
  return (
    <div className="card">
      <EmptyState icon={Hammer} title="Coming in a later phase" message="This page is part of the planned UI and will be built with real data." />
    </div>
  );
}