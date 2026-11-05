import { Inbox } from 'lucide-react';

export default function EmptyState({ title, message, icon: Icon = Inbox }) {
  return (
    <div className="empty-state">
      <Icon size={40} />
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}