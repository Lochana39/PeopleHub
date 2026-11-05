export default function StatCard({ label, value = '—', icon: Icon }) {
  return (
    <div className="card stat-card">
      <div className="stat-icon">{Icon && <Icon size={24} />}</div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}