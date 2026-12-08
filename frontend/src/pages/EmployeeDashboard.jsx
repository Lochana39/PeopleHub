import { Link } from 'react-router-dom';
import {
  CalendarClock, CalendarDays, Clock, FilePlus2, UserCheck, UserX, Wallet,
} from 'lucide-react';
import { dashboardApi } from '../api/dashboardApi';
import AttendanceTodayCard from '../components/AttendanceTodayCard';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LeaveBalanceCard from '../components/LeaveBalanceCard';
import LoadingBlock from '../components/LoadingBlock';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { monthLabel, weekdayName } from '../utils/dates';
import { formatDate, formatMinutes, formatTime } from '../utils/format';
import { formatRange } from '../utils/leaveText';

export default function EmployeeDashboard() {
  const state = useAsyncData(() => dashboardApi.employee(), []);
  const data = state.data;

  if (state.error && !data) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <div className="card">
          <ErrorState title="Could not load your dashboard" message={state.error.message} onRetry={state.reload} />
        </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Loading your dashboard..." />
        <div className="card"><LoadingBlock /></div>
      </>
    );
  }

  const { profile, attendanceToday, monthSummary, leaveBalances, recentAttendance, recentLeave } = data;

  return (
    <>
      <PageHeader
        title={data.welcomeMessage}
        subtitle={`${weekdayName(attendanceToday.date)}, ${formatDate(attendanceToday.date)}`}
        actions={(
          <>
            <Link className="btn btn-secondary" to="/my/attendance"><Clock size={18} />My attendance</Link>
            <Link className="btn btn-primary" to="/my/leaves/new"><FilePlus2 size={18} />Apply for leave</Link>
          </>
        )}
      />

      <div className={state.loading ? 'table-dim' : ''}>
        <div className="dashboard-top">
          <div className="card">
            <div className="cell-person" style={{ gap: 16 }}>
              <Avatar name={profile.fullName} seed={profile.id} size="lg" />
              <div>
                <h2 style={{ fontSize: 'var(--fs-lg)' }}>{profile.fullName}</h2>
                <p className="page-subtitle">{profile.designationTitle}</p>
              </div>
            </div>
            <dl className="profile-facts">
              <div><dt>Employee code</dt><dd>{profile.employeeCode}</dd></div>
              <div><dt>Department</dt><dd>{profile.departmentName}</dd></div>
              <div><dt>Joined</dt><dd>{formatDate(profile.joiningDate)}</dd></div>
              <div><dt>Work email</dt><dd>{profile.email}</dd></div>
            </dl>
          </div>

          <AttendanceTodayCard today={attendanceToday} onChanged={state.reload} />
        </div>

        <h2 className="section-title">{monthLabel(data.month)}</h2>
        <div className="stat-grid">
          <StatCard label="Days present" value={monthSummary?.daysRecorded} icon={UserCheck} />
          <StatCard label="Late arrivals" value={monthSummary?.lateDays} icon={Clock} />
          <StatCard label="Days on leave" value={monthSummary?.leaveDays} icon={CalendarDays} />
          <StatCard label="Absent days" value={monthSummary?.absentDays} icon={UserX} />
        </div>
        <p className="card-note" style={{ marginTop: -8, marginBottom: 20 }}>
          Time worked this month: <strong>{monthSummary ? formatMinutes(monthSummary.totalWorkedMinutes) : '—'}</strong>
          {' · '}Pending leave requests: <strong>{data.pendingLeaveRequests}</strong>
        </p>

        <div className="card-head">
          <h2 className="section-title">Leave balances</h2>
          <Link className="link" to="/my/balance">Details</Link>
        </div>
        {leaveBalances.length === 0 ? (
          <div className="card" style={{ marginBottom: 20 }}>
            <EmptyState icon={Wallet} title="No leave types" message="An administrator has not set up leave types yet." />
          </div>
        ) : (
          <div className="balance-grid">
            {leaveBalances.map((balance) => (
              <LeaveBalanceCard key={balance.leaveTypeId} balance={balance} />
            ))}
          </div>
        )}

        <div className="dashboard-grid">
          <div className="card">
            <div className="card-head">
              <h2 className="section-title">Recent attendance</h2>
              <Link className="link" to="/my/attendance">View all</Link>
            </div>
            {recentAttendance.length === 0 ? (
              <EmptyState icon={Clock} title="No attendance yet" message="Check in to start your record." />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Date</th><th>In</th><th>Out</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {recentAttendance.map((record) => (
                      <tr key={record.id}>
                        <td>{formatDate(record.workDate)}</td>
                        <td>{formatTime(record.checkInLocal)}</td>
                        <td>
                          {record.checkOutLocal
                            ? formatTime(record.checkOutLocal)
                            : record.missingCheckOut
                              ? <span className="badge badge-danger">Missing</span>
                              : '—'}
                        </td>
                        <td><StatusBadge status={record.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <h2 className="section-title">Recent leave requests</h2>
              <Link className="link" to="/my/leaves">View all</Link>
            </div>
            {recentLeave.length === 0 ? (
              <EmptyState icon={CalendarClock} title="No leave requests" message="Requests you make appear here." />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr><th>Leave</th><th>Dates</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {recentLeave.map((request) => (
                      <tr key={request.id}>
                        <td>{request.leaveTypeName}</td>
                        <td>{formatRange(request.startDate, request.endDate)}</td>
                        <td><StatusBadge status={request.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}