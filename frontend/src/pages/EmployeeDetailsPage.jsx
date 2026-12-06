import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock, Pencil, UserCheck, UserX } from 'lucide-react';
import { employeeApi } from '../api/employeeApi';
import { leaveApi } from '../api/leaveApi';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingBlock from '../components/LoadingBlock';
import StatusBadge from '../components/StatusBadge';
import TableSkeleton from '../components/TableSkeleton';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { formatDate, formatMinutes, formatTime } from '../utils/format';

function AttendanceSection({ state }) {
  const rows = state.data?.content ?? [];

  let body;
  if (state.error && !state.data) {
    body = <ErrorState title="Could not load attendance" message={state.error.message} onRetry={state.reload} />;
  } else if (state.loading && !state.data) {
    body = <TableSkeleton columns={5} rows={3} />;
  } else if (rows.length === 0) {
    body = <EmptyState icon={Clock} title="No attendance yet" message="Records appear here once this person checks in." />;
  } else {
    body = (
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Date</th><th>Check-in</th><th>Check-out</th><th className="hide-sm">Worked</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.map((record) => (
              <tr key={record.id}>
                <td>{formatDate(record.workDate)}</td>
                <td>{formatTime(record.checkInLocal)}</td>
                <td>
                  {record.checkOutLocal ? formatTime(record.checkOutLocal) : (
                    record.missingCheckOut ? <span className="badge badge-danger">Missing</span> : '—'
                  )}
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
    <div className="card">
      <h2 className="section-title">Recent attendance</h2>
      {body}
    </div>
  );
}

function LeaveSection({ state }) {
  const rows = state.data?.content ?? [];

  let body;
  if (state.error && !state.data) {
    body = <ErrorState title="Could not load leave" message={state.error.message} onRetry={state.reload} />;
  } else if (state.loading && !state.data) {
    body = <TableSkeleton columns={4} rows={3} />;
  } else if (rows.length === 0) {
    body = <EmptyState icon={CalendarDays} title="No leave requests" message="Leave requests appear here once this person applies." />;
  } else {
    body = (
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Type</th><th>Dates</th><th className="hide-sm">Days</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.map((request) => (
              <tr key={request.id}>
                <td>{request.leaveTypeName}</td>
                <td>
                  {formatDate(request.startDate)}
                  {request.endDate !== request.startDate && ` – ${formatDate(request.endDate)}`}
                </td>
                <td className="hide-sm">{request.days}</td>
                <td><StatusBadge status={request.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 className="section-title">Recent leave requests</h2>
      {body}
    </div>
  );
}

export default function EmployeeDetailsPage() {
  const { id } = useParams();
  const toast = useToast();

  const employeeState = useAsyncData(() => employeeApi.get(id), [id]);
  const attendanceState = useAsyncData(() => employeeApi.attendance(id, { size: 5 }), [id]);
  const leaveState = useAsyncData(() => leaveApi.listAll({ employeeId: id, size: 5 }), [id]);

  const [confirming, setConfirming] = useState(false);
  const [changing, setChanging] = useState(false);

  // Ignore data that belongs to a previously opened employee.
  const employee = employeeState.data && String(employeeState.data.id) === String(id) ? employeeState.data : null;

  if (!employee && employeeState.error) {
    return (
      <div className="card">
        <ErrorState
          title={employeeState.error.status === 404 ? 'Employee not found' : 'Could not load this employee'}
          message={employeeState.error.message}
          onRetry={employeeState.error.status === 404 ? undefined : employeeState.reload}
        />
        <p style={{ textAlign: 'center' }}>
          <Link className="btn btn-secondary" to="/employees"><ArrowLeft size={18} />Back to employees</Link>
        </p>
      </div>
    );
  }
  if (!employee) {
    return <div className="card"><LoadingBlock /></div>;
  }

  const active = employee.status === 'ACTIVE';

  async function confirmStatusChange() {
    setChanging(true);
    try {
      await employeeApi.changeStatus(employee.id, active ? 'INACTIVE' : 'ACTIVE');
      toast.success(`${employee.fullName} is now ${active ? 'inactive' : 'active'}.`);
      employeeState.reload();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setChanging(false);
      setConfirming(false);
    }
  }

  return (
    <div className="stack">
      <div>
        <Link className="link" to="/employees"><ArrowLeft size={16} style={{ verticalAlign: 'middle' }} /> Back to employees</Link>
      </div>

      <div className="card">
        <div className="profile-header">
          <Avatar name={employee.fullName} seed={employee.id} size="lg" />
          <div>
            <h2>{employee.fullName}</h2>
            <p className="page-subtitle">{employee.designationTitle} · {employee.departmentName}</p>
            <div style={{ marginTop: 8 }}><StatusBadge status={employee.status} /></div>
          </div>
          <div className="profile-actions">
            <Link className="btn btn-secondary" to={`/employees/${employee.id}/edit`}>
              <Pencil size={18} />Edit
            </Link>
            <Button variant={active ? 'danger' : 'primary'} icon={active ? UserX : UserCheck} onClick={() => setConfirming(true)}>
              {active ? 'Deactivate' : 'Activate'}
            </Button>
          </div>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--color-border)', margin: '24px 0' }} />

        <dl className="details-list">
          <dt>Employee code</dt>
          <dd>{employee.employeeCode}</dd>
          <dt>Email</dt>
          <dd>{employee.email}</dd>
          <dt>Phone</dt>
          <dd>{employee.phone || '—'}</dd>
          <dt>Address</dt>
          <dd>{employee.address || '—'}</dd>
          <dt>Department</dt>
          <dd>{employee.departmentName}</dd>
          <dt>Designation</dt>
          <dd>{employee.designationTitle}</dd>
          <dt>Joining date</dt>
          <dd>{formatDate(employee.joiningDate)}</dd>
        </dl>
      </div>

      <AttendanceSection state={attendanceState} />
      <LeaveSection state={leaveState} />

      <ConfirmDialog
        open={confirming}
        title={active ? 'Deactivate employee?' : 'Activate employee?'}
        message={
          active
            ? `${employee.fullName} will no longer be able to sign in. Their attendance and leave history are kept.`
            : `${employee.fullName} will be able to sign in again.`
        }
        confirmLabel={active ? 'Deactivate' : 'Activate'}
        variant={active ? 'danger' : 'primary'}
        loading={changing}
        onConfirm={confirmStatusChange}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}