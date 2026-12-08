import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, Clock, Download, Pencil, Save, UserX, Users, X } from 'lucide-react';
import { attendanceApi } from '../api/attendanceApi';
import { fieldErrorsToMap } from '../api/client';
import { departmentApi } from '../api/departmentApi';
import { employeeApi } from '../api/employeeApi';
import { reportApi } from '../api/reportApi';
import Alert from '../components/Alert';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import Checkbox from '../components/Checkbox';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import FormField from '../components/FormField';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SegmentedControl from '../components/SegmentedControl';
import SelectInput from '../components/SelectInput';
import SortHeader from '../components/SortHeader';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import TableSkeleton from '../components/TableSkeleton';
import TextInput from '../components/TextInput';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { currentMonth } from '../utils/dates';
import { formatDate, formatMinutes, formatTime } from '../utils/format';
import { applyPatch } from '../utils/urlParams';

const PAGE_SIZES = [10, 20, 50];
const STATUS_OPTIONS = [
  { value: 'PRESENT', label: 'On time' },
  { value: 'LATE', label: 'Late' },
  { value: 'HALF_DAY', label: 'Half day' },
];
const VIEW_OPTIONS = [
  { value: 'records', label: 'Daily records' },
  { value: 'summary', label: 'Monthly summary' },
];

// ---------------------------------------------------------------- correction

function CorrectionModal({ record, onClose, onSaved }) {
  const toast = useToast();
  // "2026-11-20T09:25:00" becomes "09:25".
  const originalIn = (record.checkInLocal ?? '').slice(11, 16);
  const originalOut = (record.checkOutLocal ?? '').slice(11, 16);

  const [checkIn, setCheckIn] = useState(originalIn);
  const [checkOut, setCheckOut] = useState(originalOut);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const found = {};
    const body = {};

    if (!checkIn) found.checkIn = 'Check-in time is required';
    else if (checkIn !== originalIn) body.checkInTime = checkIn;

    if (!checkOut && originalOut) found.checkOut = 'A check-out time cannot be removed';
    else if (checkOut && checkOut !== originalOut) body.checkOutTime = checkOut;

    if (checkIn && checkOut && checkOut <= checkIn && !found.checkOut) {
      found.checkOut = 'Check-out must be after check-in';
    }
    if (!found.checkIn && !found.checkOut && Object.keys(body).length === 0) {
      found.form = 'Change at least one time.';
    }

    const text = reason.trim();
    if (!text) found.reason = 'A reason for the correction is required';
    else if (text.length > 255) found.reason = 'Reason must be at most 255 characters';

    setErrors(found);
    setServerError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await attendanceApi.correct(record.id, { ...body, reason: text });
      toast.success('Attendance corrected.');
      onSaved();
    } catch (error) {
      if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
      setServerError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open
      title="Correct attendance"
      dismissible={!submitting}
      onClose={onClose}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" form="correction-form" icon={Save} loading={submitting}>Save correction</Button>
        </>
      )}
    >
      <form id="correction-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <p>
          <strong>{record.employeeName}</strong> · {formatDate(record.workDate)}
        </p>
        {errors.form && <Alert type="error">{errors.form}</Alert>}
        {serverError && <Alert type="error">{serverError}</Alert>}

        <div className="form-grid">
          <FormField id="checkIn" label="Check-in time" required error={errors.checkIn}>
            <TextInput
              id="checkIn"
              type="time"
              value={checkIn}
              invalid={Boolean(errors.checkIn)}
              onChange={(event) => setCheckIn(event.target.value)}
            />
          </FormField>

          <FormField
            id="checkOut"
            label="Check-out time"
            error={errors.checkOut}
            hint={originalOut ? undefined : 'Leave empty to keep it open.'}
          >
            <TextInput
              id="checkOut"
              type="time"
              value={checkOut}
              invalid={Boolean(errors.checkOut)}
              onChange={(event) => setCheckOut(event.target.value)}
            />
          </FormField>
        </div>

        <FormField
          id="correctionReason"
          label="Reason"
          required
          error={errors.reason}
          hint={`${reason.trim().length} / 255. It is saved with the record and in the audit log.`}
        >
          <textarea
            id="correctionReason"
            className={`input textarea ${errors.reason ? 'input-invalid' : ''}`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>

        <p className="form-hint">
          Times are in the company time zone. A correction cannot be in the future, and the status
          is recalculated.
        </p>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- daily records

function RecordsTab() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const employeeId = searchParams.get('employeeId') ?? '';
  const departmentId = searchParams.get('departmentId') ?? '';
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';
  const status = searchParams.get('status') ?? '';
  const missing = searchParams.get('missing') === 'true';
  const page = Math.max(0, Number(searchParams.get('page')) || 0);
  const requestedSize = Number(searchParams.get('size'));
  const size = PAGE_SIZES.includes(requestedSize) ? requestedSize : 10;
  const sortBy = searchParams.get('sortBy') ?? 'workDate';
  const direction = searchParams.get('direction') === 'asc' ? 'asc' : 'desc';

  const rangeInvalid = Boolean(from && to && from > to);

  const records = useAsyncData(
    () => (rangeInvalid
      ? Promise.resolve(null)
      : attendanceApi.list({
        employeeId, departmentId, from, to, status, missingCheckOut: missing || '', page, size, sortBy, direction,
      })),
    [employeeId, departmentId, from, to, status, missing, page, size, sortBy, direction, rangeInvalid],
  );
  const employees = useAsyncData(() => employeeApi.list({ size: 100, sortBy: 'firstName' }), []);
  const departments = useAsyncData(() => departmentApi.listAll(), []);

  const [correcting, setCorrecting] = useState(null);

  function setFilter(patch) {
    setSearchParams((previous) => applyPatch(previous, { ...patch, page: 0 }));
  }

  function handleSort(field) {
    const nextDirection = sortBy === field && direction === 'desc' ? 'asc' : 'desc';
    setFilter({ sortBy: field, direction: nextDirection });
  }

  const employeeOptions = (employees.data?.content ?? []).map((e) => ({
    value: String(e.id),
    label: `${e.fullName} (${e.employeeCode})`,
  }));
  const departmentOptions = (departments.data ?? []).map((d) => ({ value: String(d.id), label: d.name }));
  const hasFilters = Boolean(employeeId || departmentId || from || to || status || missing);

  const result = records.data;
  const rows = result?.content ?? [];

  let body;
  if (rangeInvalid) {
    body = <Alert type="error">The "From" date must not be after the "To" date.</Alert>;
  } else if (records.error && !result) {
    body = <ErrorState message={records.error.message} onRetry={records.reload} />;
  } else if (records.loading && !result) {
    body = <TableSkeleton columns={6} />;
  } else if (rows.length === 0) {
    body = (
      <>
        <EmptyState
          icon={Clock}
          title={hasFilters ? 'No records match your filters' : 'No attendance records yet'}
          message={hasFilters ? 'Try different filters or clear them.' : 'Records appear here when people check in.'}
        />
        {hasFilters && (
          <p style={{ textAlign: 'center' }}>
            <Button variant="secondary" icon={X} onClick={() => setSearchParams({})}>Clear filters</Button>
          </p>
        )}
      </>
    );
  } else {
    body = (
      <div className={`table-wrap ${records.loading ? 'table-dim' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              <th>Employee</th>
              <SortHeader label="Date" field="workDate" sortBy={sortBy} direction={direction} onSort={handleSort} />
              <SortHeader label="Check-in" field="checkInAt" className="hide-sm" sortBy={sortBy} direction={direction} onSort={handleSort} />
              <th>Check-out</th>
              <th className="hide-md">Worked</th>
              <SortHeader label="Status" field="status" sortBy={sortBy} direction={direction} onSort={handleSort} />
              <th className="actions-cell"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((record) => {
              const own = record.employeeId === user.employeeId;
              return (
                <tr key={record.id}>
                  <td>
                    <div className="cell-person">
                      <Avatar name={record.employeeName} seed={record.employeeId} />
                      <div>
                        <div className="cell-title">{record.employeeName}</div>
                        <div className="cell-sub">{record.employeeCode} · {record.departmentName}</div>
                      </div>
                    </div>
                  </td>
                  <td>{formatDate(record.workDate)}</td>
                  <td className="hide-sm">{formatTime(record.checkInLocal)}</td>
                  <td>
                    {record.checkOutLocal
                      ? formatTime(record.checkOutLocal)
                      : record.missingCheckOut
                        ? <span className="badge badge-danger">Missing</span>
                        : <span className="cell-sub">In progress</span>}
                  </td>
                  <td className="hide-md">{formatMinutes(record.workedMinutes)}</td>
                  <td>
                    <StatusBadge status={record.status} />
                    {record.corrected && (
                      <div className="cell-sub" title={record.correctionReason ?? ''}>Corrected</div>
                    )}
                  </td>
                  <td className="actions-cell">
                    <button
                      type="button"
                      className="icon-btn"
                      title={own ? 'You cannot correct your own record' : 'Correct this record'}
                      aria-label={`Correct attendance of ${record.employeeName} on ${record.workDate}`}
                      disabled={own}
                      onClick={() => setCorrecting(record)}
                    >
                      <Pencil size={18} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <div className="card">
        <div className="toolbar">
          <SelectInput
            aria-label="Filter by employee"
            placeholder="All employees"
            options={employeeOptions}
            value={employeeId}
            onChange={(event) => setFilter({ employeeId: event.target.value })}
          />
          <SelectInput
            aria-label="Filter by department"
            placeholder="All departments"
            options={departmentOptions}
            value={departmentId}
            onChange={(event) => setFilter({ departmentId: event.target.value })}
          />
          <SelectInput
            aria-label="Filter by status"
            placeholder="All statuses"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(event) => setFilter({ status: event.target.value })}
          />
          <label className="inline-field">
            From
            <TextInput type="date" value={from} onChange={(event) => setFilter({ from: event.target.value })} />
          </label>
          <label className="inline-field">
            To
            <TextInput type="date" value={to} onChange={(event) => setFilter({ to: event.target.value })} />
          </label>
          <Checkbox
            id="missingOnly"
            label="Missing check-outs only"
            checked={missing}
            onChange={(event) => setFilter({ missing: event.target.checked })}
          />
          {hasFilters && (
            <Button variant="secondary" icon={X} onClick={() => setSearchParams({})}>Clear</Button>
          )}
        </div>

        {body}

        {result && rows.length > 0 && (
          <Pagination
            page={result.page}
            size={result.size}
            totalElements={result.totalElements}
            totalPages={result.totalPages}
            onPageChange={(next) => setSearchParams((previous) => applyPatch(previous, { page: next }))}
            onSizeChange={(next) => setFilter({ size: next })}
            sizes={PAGE_SIZES}
          />
        )}
      </div>

      {correcting && (
        <CorrectionModal
          key={correcting.id}
          record={correcting}
          onClose={() => setCorrecting(null)}
          onSaved={() => {
            setCorrecting(null);
            records.reload();
          }}
        />
      )}
    </>
  );
}

// ---------------------------------------------------------------- monthly summary

function SummaryTab() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedMonth = searchParams.get('month') ?? '';
  const month = /^\d{4}-\d{2}$/.test(requestedMonth) ? requestedMonth : currentMonth();
  const departmentId = searchParams.get('departmentId') ?? '';

  const departments = useAsyncData(() => departmentApi.listAll(), []);
  const report = useAsyncData(() => attendanceApi.summary({ month, departmentId }), [month, departmentId]);
  const [exporting, setExporting] = useState(false);

  function setFilter(patch) {
    setSearchParams((previous) => applyPatch(previous, patch));
  }

  async function exportCsv() {
    setExporting(true);
    try {
      await reportApi.csv('attendance-monthly', { month, departmentId }, `attendance-${month}.csv`);
      toast.success('The CSV file was downloaded.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setExporting(false);
    }
  }

  const departmentOptions = (departments.data ?? []).map((d) => ({ value: String(d.id), label: d.name }));
  const data = report.data;
  const rows = data?.rows ?? [];
  const totalOf = (field) => rows.reduce((sum, row) => sum + row[field], 0);

  let body;
  if (report.error && !data) {
    body = <ErrorState message={report.error.message} onRetry={report.reload} />;
  } else if (report.loading && !data) {
    body = <TableSkeleton columns={8} />;
  } else if (rows.length === 0) {
    body = <EmptyState icon={Users} title="No employees to report" message="There is no data for this month and department." />;
  } else {
    body = (
      <div className={`table-wrap ${report.loading ? 'table-dim' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              <th>Employee</th>
              <th className="number-cell">Recorded</th>
              <th className="number-cell hide-sm">On time</th>
              <th className="number-cell">Late</th>
              <th className="number-cell hide-md">Half days</th>
              <th className="number-cell">Leave</th>
              <th className="number-cell">Absent</th>
              <th className="number-cell hide-md">Missing out</th>
              <th className="number-cell hide-sm">Worked</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.employeeId}>
                <td>
                  <div className="cell-person">
                    <Avatar name={row.fullName} seed={row.employeeId} />
                    <div>
                      <Link className="cell-title link" to={`/employees/${row.employeeId}`}>{row.fullName}</Link>
                      <div className="cell-sub">{row.employeeCode} · {row.departmentName}</div>
                    </div>
                  </div>
                </td>
                <td className="number-cell">{row.daysRecorded}</td>
                <td className="number-cell hide-sm">{row.presentDays}</td>
                <td className="number-cell">{row.lateDays}</td>
                <td className="number-cell hide-md">{row.halfDays}</td>
                <td className="number-cell">{row.leaveDays}</td>
                <td className="number-cell">
                  {row.absentDays > 0 ? <span className="badge badge-danger">{row.absentDays}</span> : 0}
                </td>
                <td className="number-cell hide-md">{row.missingCheckOuts}</td>
                <td className="number-cell hide-sm">{formatMinutes(row.totalWorkedMinutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <div className="stat-grid">
        <StatCard label="Working days so far" value={data?.workingDays} icon={CalendarDays} />
        <StatCard label="Employees listed" value={data ? rows.length : undefined} icon={Users} />
        <StatCard label="Absent days (total)" value={data ? totalOf('absentDays') : undefined} icon={UserX} />
        <StatCard label="Late arrivals (total)" value={data ? totalOf('lateDays') : undefined} icon={Clock} />
      </div>

      <div className="card">
        <div className="toolbar">
          <TextInput
            type="month"
            aria-label="Choose a month"
            value={month}
            max={currentMonth()}
            style={{ width: 'auto' }}
            onChange={(event) => {
              if (/^\d{4}-\d{2}$/.test(event.target.value)) setFilter({ month: event.target.value });
            }}
          />
          <SelectInput
            aria-label="Filter by department"
            placeholder="All departments"
            options={departmentOptions}
            value={departmentId}
            onChange={(event) => setFilter({ departmentId: event.target.value })}
          />
          <div style={{ marginLeft: 'auto' }}>
            <Button variant="secondary" icon={Download} loading={exporting} onClick={exportCsv}>
              Export CSV
            </Button>
          </div>
        </div>

        {body}

        {rows.length > 0 && (
          <p className="table-note">
            Absent days are working days so far this month with no attendance record and no approved leave.
            Weekends and public holidays are not counted. The export is written to the audit log.
          </p>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- page

export default function AttendanceManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view') === 'summary' ? 'summary' : 'records';

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle={view === 'summary'
          ? 'How each employee did this month, including approved leave.'
          : 'Review check-ins and check-outs, and correct mistakes.'}
        actions={(
          <SegmentedControl
            label="Attendance view"
            options={VIEW_OPTIONS}
            value={view}
            onChange={(next) => setSearchParams(next === 'summary' ? { view: 'summary' } : {})}
          />
        )}
      />
      {view === 'summary' ? <SummaryTab /> : <RecordsTab />}
    </>
  );
}