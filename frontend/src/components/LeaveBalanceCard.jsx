import ProgressBar from './ProgressBar';

export default function LeaveBalanceCard({ balance }) {
  if (!balance.requiresBalance) {
    return (
      <div className="card balance-card">
        <h3>{balance.leaveTypeName}</h3>
        <p className="form-hint">No limit. These days are recorded but are not taken from a balance.</p>
      </div>
    );
  }

  return (
    <div className="card balance-card">
      <h3>{balance.leaveTypeName}</h3>
      <div>
        <span className="balance-number">{balance.availableDays}</span>
        <span className="balance-unit">days available</span>
      </div>
      <ProgressBar
        used={balance.usedDays}
        pending={balance.pendingDays}
        max={balance.allocatedDays}
        label={`${balance.leaveTypeName} usage`}
      />
      <div className="balance-stats">
        <div><strong>{balance.allocatedDays}</strong>Allocated</div>
        <div><strong>{balance.usedDays}</strong>Used</div>
        <div><strong>{balance.pendingDays}</strong>Pending</div>
      </div>
    </div>
  );
}