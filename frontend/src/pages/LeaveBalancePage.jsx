import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Wallet } from 'lucide-react';
import { holidayApi } from '../api/holidayApi';
import { leaveApi } from '../api/leaveApi';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingBlock from '../components/LoadingBlock';
import PageHeader from '../components/PageHeader';
import ProgressBar from '../components/ProgressBar';
import SelectInput from '../components/SelectInput';
import { useAsyncData } from '../hooks/useAsyncData';
import { weekdayName } from '../utils/dates';
import { formatDate } from '../utils/format';

function BalanceCard({ balance }) {
  if (!balance.requiresBalance) {
    return (
      <div className="card balance-card">
        <h3>{balance.leaveTypeName}</h3>
        <p className="form-hint">
          No limit. These days are recorded but are not taken from a balance.
        </p>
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

export default function LeaveBalancePage() {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);

  const balances = useAsyncData(() => leaveApi.balances(year), [year]);
  const holidays = useAsyncData(() => holidayApi.list(year), [year]);

  const yearOptions = [thisYear - 1, thisYear, thisYear + 1].map((value) => ({
    value: String(value),
    label: String(value),
  }));

  let cards;
  if (balances.error && !balances.data) {
    cards = <div className="card"><ErrorState message={balances.error.message} onRetry={balances.reload} /></div>;
  } else if (!balances.data) {
    cards = <div className="card"><LoadingBlock /></div>;
  } else if (balances.data.length === 0) {
    cards = (
      <div className="card">
        <EmptyState icon={Wallet} title="No leave types" message="An administrator has not set up leave types yet." />
      </div>
    );
  } else {
    cards = (
      <div className={`balance-grid ${balances.loading ? 'table-dim' : ''}`}>
        {balances.data.map((balance) => (
          <BalanceCard key={balance.leaveTypeId} balance={balance} />
        ))}
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Leave balance"
        subtitle="How many days you have, and how many you have used."
        actions={(
          <>
            <SelectInput
              aria-label="Year"
              options={yearOptions}
              value={String(year)}
              onChange={(event) => setYear(Number(event.target.value))}
            />
            <Link className="btn btn-primary" to="/my/leaves/new"><FilePlus2 size={18} />Apply for leave</Link>
          </>
        )}
      />

      <div className="legend" style={{ marginBottom: 12 }}>
        <span><span className="legend-dot legend-used" />Used (approved)</span>
        <span><span className="legend-dot legend-pending" />Pending approval</span>
      </div>

      {cards}

      <div className="card">
        <h2 className="section-title">Public holidays in {year}</h2>
        {holidays.error && !holidays.data ? (
          <ErrorState title="Could not load holidays" message={holidays.error.message} onRetry={holidays.reload} />
        ) : !holidays.data ? (
          <LoadingBlock />
        ) : holidays.data.length === 0 ? (
          <p className="form-hint">No public holidays are listed for {year}.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Day</th><th>Holiday</th></tr>
              </thead>
              <tbody>
                {holidays.data.map((holiday) => (
                  <tr key={holiday.id}>
                    <td>{formatDate(holiday.date)}</td>
                    <td>{weekdayName(holiday.date)}</td>
                    <td>{holiday.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}