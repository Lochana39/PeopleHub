import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2, CalendarClock, CalendarDays, Clock, Eye, FileBarChart, Plus, RefreshCw,
  Settings2, UserCheck, UserX, Users,
} from 'lucide-react';
import { dashboardApi } from '../api/dashboardApi';
import { departmentApi } from '../api/departmentApi';
import Alert from '../components/Alert';
import AttendanceChart from '../components/AttendanceChart';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import DepartmentBars from '../components/DepartmentBars';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingBlock from '../components/LoadingBlock';
import PageHeader from '../components/PageHeader';
import SelectInput from '../components/SelectInput';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/useAuth';
import { useAsyncData } from '../hooks/useAsyncData';
import { weekdayName } from '../utils/dates';
import { formatDate } from '../utils/format';
import { formatRange } from '../utils/leaveText';
import { formatClock } from '../utils/time';

function LinkedStat({ to, ...props }) {
  if (!to) return <StatCard {...props} />;
  return (
    <Link className="stat-link" to={to}>
      <StatCard {...props} />
    </Link>
  );
}

function LeaveRow({ request, ownEmployeeId, showReview }) {
  return (
    <li className="item-row">
      <Avatar name={request.employeeName} seed={request.employeeId} />
      <div className="item-main">
        <div className="cell-title">{request.employeeName}</div>
        <div className="cell-sub">
          {request.leaveTypeName} · {formatRange(request.startDate, request.endDate)} · {request.days} day{request.days === 1 ? '' : 's'}
        </div>
        {showReview && request.employeeId === ownEmployeeId && (
          <div className="cell-sub">Your own request: someone else decides it</div>
        )}
      </div>
      {showReview && (
        <Link className="icon-btn" to={`/leaves/${request.id}`} title="Review" aria-label={`Review request of ${request.employeeName}`}>
          <Eye size={18} />
        </Link>
      )}
    </li>
  );
}

export default function ManagementDashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const departmentId = searchParams.get('departmentId') ?? '';

  const state = useAsyncData(
    () => dashboardApi.management(user.role, departmentId),
    [user.role, departmentId],
  );
  const departments = useAsyncData(() => departmentApi.listAll(), []);

  const data = state.data;
  const departmentOptions = (departments.data ?? []).map((d) => ({ value: String(d.id), label: d.name }));
  const scopeName = departmentId ? departmentOptions.find((option) => option.value === departmentId)?.label : null;
  const title = user.role === 'ADMIN' ? 'Admin dashboard' : 'HR dashboard';

  let subtitle = 'Loading today\'s numbers...';
  if (data) {
    subtitle = `${weekdayName(data.date)}, ${formatDate(data.date)} · updated ${formatClock(data.asOf)}`;
    if (scopeName) subtitle += ` · ${scopeName} only`;
  }

  const header = (
    <PageHeader
      title={title}
      subtitle={subtitle}
      actions={(
        <>
          <SelectInput
            aria-label="Filter by department"
            placeholder="All departments"
            options={departmentOptions}
            value={departmentId}
            onChange={(event) => setSearchParams(event.target.value ? { departmentId: event.target.value } : {})}
          />
          <Button variant="secondary" icon={RefreshCw} loading={state.loading && Boolean(data)} onClick={state.reload}>
            Refresh
          </Button>
        </>
      )}
    />
  );

  if (state.error && !data) {
    return (
      <>
        {header}
        <div className="card">
          <ErrorState title="Could not load the dashboard" message={state.error.message} onRetry={state.reload} />
          {departmentId && (
            <p style={{ textAlign: 'center' }}>
              <Button variant="secondary" onClick={() => setSearchParams({})}>Show all departments</Button>
            </p>
          )}
        </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        {header}
        <div className="card"><LoadingBlock label="Loading the dashboard..." /></div>
      </>
    );
  }

  const day = data.date;
  const cards = [
    { label: 'Total employees', value: data.totalEmployees, icon: Users, to: '/employees' },
    { label: 'Active employees', value: data.activeEmployees, icon: UserCheck, to: '/employees?status=ACTIVE' },
    { label: 'Departments', value: data.totalDepartments, icon: Building2, to: '/departments' },
    { label: 'Pending leave requests', value: data.pendingLeaveRequests, icon: CalendarClock, to: '/leaves' },
    { label: 'Present today', value: data.presentToday, icon: UserCheck, to: `/attendance?from=${day}&to=${day}` },
    { label: 'On approved leave today', value: data.onLeaveToday, icon: CalendarDays, to: `/leaves?status=APPROVED&from=${day}&to=${day}` },
    { label: 'Absent today', value: data.absentToday, icon: UserX },
    { label: 'Missing check-outs (30 days)', value: data.missingCheckOutsLast30Days, icon: Clock, to: '/attendance?missing=true' },
  ];

  return (
    <>
      {header}

      <div className={state.loading ? 'table-dim' : ''}>
        {!data.workingDay && (
          <div style={{ marginBottom: 16 }}>
            <Alert type="info">
              Today is not a working day (a weekend or a public holiday), so today's attendance counts are zero.
            </Alert>
          </div>
        )}

        <div className="stat-grid">
          {cards.map((card) => <LinkedStat key={card.label} {...card} />)}
        </div>

        {data.workingDay && data.notCheckedInToday > 0 && (
          <p className="card-note" style={{ marginTop: -8, marginBottom: 20 }}>
            {data.notCheckedInToday} employee{data.notCheckedInToday === 1 ? ' has' : 's have'} not checked in yet and
            {data.notCheckedInToday === 1 ? ' is' : ' are'} not on leave. They count as absent once the grace period ends.
          </p>
        )}

        <div className="dashboard-grid">
          <div className="card">
            <h2 className="section-title">Check-ins, last 7 days</h2>
            <AttendanceChart days={data.attendanceLast7Days} />
          </div>

          <div className="card">
            <h2 className="section-title">Active employees by department</h2>
            {data.departmentDistribution.length === 0 ? (
              <EmptyState icon={Building2} title="No departments yet" message="Create a department to see how people are spread out." />
            ) : (
              <>
                <DepartmentBars departments={data.departmentDistribution} />
                <p className="card-note">Select a department to see its employees.</p>
              </>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <h2 className="section-title">Waiting for approval</h2>
              <Link className="link" to="/leaves">View all</Link>
            </div>
            {data.pendingApprovals.length === 0 ? (
              <EmptyState icon={CalendarClock} title="Nothing waiting" message="New leave requests show up here." />
            ) : (
              <ul className="item-list">
                {data.pendingApprovals.map((request) => (
                  <LeaveRow key={request.id} request={request} ownEmployeeId={user.employeeId} showReview />
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <h2 className="section-title">Leave in the next 7 days</h2>
            </div>
            {data.upcomingLeave.length === 0 ? (
              <EmptyState icon={CalendarDays} title="No approved leave coming up" message="Approved leave for the next week appears here." />
            ) : (
              <ul className="item-list">
                {data.upcomingLeave.map((request) => (
                  <LeaveRow key={request.id} request={request} ownEmployeeId={user.employeeId} showReview={false} />
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <h2 className="section-title">Recently added employees</h2>
              <Link className="link" to="/employees">View all</Link>
            </div>
            {data.recentEmployees.length === 0 ? (
              <EmptyState icon={Users} title="No employees yet" message="Add the first employee to get started." />
            ) : (
              <ul className="item-list">
                {data.recentEmployees.map((employee) => (
                  <li key={employee.id} className="item-row">
                    <Avatar name={employee.fullName} seed={employee.id} />
                    <div className="item-main">
                      <Link className="cell-title link" to={`/employees/${employee.id}`}>{employee.fullName}</Link>
                      <div className="cell-sub">{employee.departmentName} · {employee.designationTitle}</div>
                    </div>
                    <span className="cell-sub">{formatDate(employee.joiningDate)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <h2 className="section-title">Quick actions</h2>
            <div className="quick-actions">
              <Link className="btn btn-primary" to="/employees/new"><Plus size={18} />Add employee</Link>
              <Link className="btn btn-secondary" to="/leaves"><CalendarClock size={18} />Review leave requests</Link>
              <Link className="btn btn-secondary" to="/attendance"><Clock size={18} />Attendance</Link>
              <Link className="btn btn-secondary" to="/reports"><FileBarChart size={18} />Reports</Link>
              {user.role === 'ADMIN' && (
                <Link className="btn btn-secondary" to="/leave-types"><Settings2 size={18} />Leave types and holidays</Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}