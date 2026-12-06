import { useState } from 'react';
import { CalendarCheck, CalendarDays, Clock, LogIn, LogOut, UserCheck, UserX } from 'lucide-react';
import { attendanceApi } from '../api/attendanceApi';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingBlock from '../components/LoadingBlock';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import TableSkeleton from '../components/TableSkeleton';
import TextInput from '../components/TextInput';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { currentMonth, lastDayOfMonth, monthLabel } from '../utils/dates';
import { formatDate, formatMinutes, formatTime } from '../utils/format';

const TITLES = {
  NOT_CHECKED_IN: 'You have not checked in today',
  CHECKED_IN: 'You are checked in',
  CHECKED_OUT: 'You are done for today',
};

function TodayCard({ today, acting, onCheckIn, onCheckOut }) {
  if (today.error && !today.data) {
    return (
      <div className="card today-card">
        <ErrorState title="Could not load today's attendance" message={today.error.message} onRetry={today.reload} />
      </div>
    );
  }
  if (!today.data) {
    return <div className="card today-card"><LoadingBlock /></div>;
  }

  const { date, timezone, state, record } = today.data;

  let action;
  if (state === 'NOT_CHECKED_IN') {
    action = <Button icon={LogIn} loading={acting} onClick={onCheckIn}>Check in</Button>;
  } else if (state === 'CHECKED_IN') {
    action = <Button icon={LogOut} loading={acting} onClick={onCheckOut}>Check out</Button>;
  } else {
    action = <span className="badge badge-success">Attendance complete</span>;
  }

  return (
    <div className="card today-card">
      <div>
        <p className="form-hint">{formatDate(date)} · {timezone}</p>
        <h2 className="today-title">{TITLES[state]}</h2>

        {record && (
          <div className="today-times">
            <div>
              <div className="time-block-label">Checked in</div>
              <div className="time-block-value">{formatTime(record.checkInLocal)}</div>
            </div>
            <div>
              <div className="time-block-label">Checked out</div>
              <div className="time-block-value">{formatTime(record.checkOutLocal)}</div>
            </div>
            {record.workedMinutes !== null && (
              <div>
                <div className="time-block-label">Worked</div>
                <div className="time-block-value">{formatMinutes(record.workedMinutes)}</div>
              </div>
            )}
            <div>
              <div className="time-block-label">Status</div>
              <StatusBadge status={record.status} />
            </div>
          </div>
        )}
      </div>
      <div>{action}</div>
    </div>
  );
}

export default function MyAttendancePage() {
  const toast = useToast();
  const [month, setMonth] = useState(currentMonth());
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [acting, setActing] = useState(false);

  const today = useAsyncData(() => attendanceApi.today(), []);
  const summary = useAsyncData(() => attendanceApi.mySummary(month), [month]);
  const history = useAsyncData(
    () => attendanceApi.myHistory({
      from: `${month}-01`,
      to: lastDayOfMonth(month),
      page,
      size,
      sortBy: 'workDate',
      direction: 'desc',
    }),
    [month, page, size],
  );

  async function run(action, successMessage) {
    setActing(true);
    try {
      await action();
      toast.success(successMessage);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setActing(false);
      today.reload();
      summary.reload();
      history.reload();
    }
  }

  function handleMonthChange(event) {
    const value = event.target.value;
    if (/^\d{4}-\d{2}$/.test(value)) {
      setMonth(value);
      setPage(0);
    }
  }

  const row = summary.data?.rows?.[0];
  const result = history.data;
  const rows = result?.content ?? [];

  let table;
  if (history.error && !result) {
    table = <ErrorState message={history.error.message} onRetry={history.reload} />;
  } else if (history.loading && !result) {
    table = <TableSkeleton columns={5} />;
  } else if (rows.length === 0) {
    table = (
      <EmptyState
        icon={Clock}
        title="No attendance this month"
        message={`There are no records for ${monthLabel(month)}.`}
      />
    );
  } else {
    table = (
      <div className={`table-wrap ${history.loading ? 'table-dim' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Check-in</th>
              <th>Check-out</th>
              <th className="hide-sm">Worked</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((record) => (
              <tr key={record.id}>
                <td>
                  <div className="cell-title">{formatDate(record.workDate)}</div>
                  {record.corrected && <div className="cell-sub">Corrected by HR</div>}
                </td>
                <td>{formatTime(record.checkInLocal)}</td>
                <td>
                  {record.checkOutLocal
                    ? formatTime(record.checkOutLocal)
                    : record.missingCheckOut
                      ? <span className="badge badge-danger">Missing</span>
                      : '—'}
                </td>
                <td className="hide-sm">{formatMinutes(record.workedMinutes)}</td>
                <td><StatusBadge status={record.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="My attendance" subtitle="Check in and out, and review your month." />

      <TodayCard
        today={today}
        acting={acting}
        onCheckIn={() => run(attendanceApi.checkIn, 'You are checked in.')}
        onCheckOut={() => run(attendanceApi.checkOut, 'You are checked out. See you tomorrow!')}
      />

      <div className="section-heading">
        <h2 className="section-title">{monthLabel(month)}</h2>
        <div className="month-field" style={{ marginBottom: 0 }}>
          <TextInput
            type="month"
            aria-label="Choose a month"
            value={month}
            max={currentMonth()}
            onChange={handleMonthChange}
          />
        </div>
      </div>

      <div className="stat-grid">
        <StatCard label="Working days so far" value={summary.data?.workingDays} icon={CalendarDays} />
        <StatCard label="Days recorded" value={row?.daysRecorded} icon={CalendarCheck} />
        <StatCard label="On time" value={row?.presentDays} icon={UserCheck} />
        <StatCard label="Late" value={row?.lateDays} icon={Clock} />
        <StatCard label="Half days" value={row?.halfDays} icon={Clock} />
        <StatCard label="On leave" value={row?.leaveDays} icon={CalendarDays} />
        <StatCard label="Absent" value={row?.absentDays} icon={UserX} />
        <StatCard label="Time worked" value={row ? formatMinutes(row.totalWorkedMinutes) : undefined} icon={Clock} />
      </div>

      <div className="card">
        <h2 className="section-title">History</h2>
        {table}
        {result && rows.length > 0 && (
          <Pagination
            page={result.page}
            size={result.size}
            totalElements={result.totalElements}
            totalPages={result.totalPages}
            onPageChange={setPage}
            onSizeChange={(next) => {
              setSize(next);
              setPage(0);
            }}
          />
        )}
      </div>
    </>
  );
}