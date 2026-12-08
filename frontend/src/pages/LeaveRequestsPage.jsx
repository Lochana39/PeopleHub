import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, Check, Eye, X } from 'lucide-react';
import { departmentApi } from '../api/departmentApi';
import { leaveApi } from '../api/leaveApi';
import { leaveTypeApi } from '../api/leaveTypeApi';
import Alert from '../components/Alert';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import RejectLeaveModal from '../components/RejectLeaveModal';
import SegmentedControl from '../components/SegmentedControl';
import SelectInput from '../components/SelectInput';
import SortHeader from '../components/SortHeader';
import StatusBadge from '../components/StatusBadge';
import TableSkeleton from '../components/TableSkeleton';
import TextInput from '../components/TextInput';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { formatDate } from '../utils/format';
import { formatRange, summarize } from '../utils/leaveText';
import { applyPatch } from '../utils/urlParams';

const PAGE_SIZES = [10, 20, 50];
const TABS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'ALL', label: 'All' },
];

function decisionNote(request) {
  if (request.status === 'REJECTED') {
    return `${request.decidedByName ?? 'HR'}: ${request.rejectionReason ?? 'No reason given'}`;
  }
  if (request.status === 'APPROVED') {
    return `By ${request.decidedByName ?? 'HR'}`;
  }
  return '';
}

export default function LeaveRequestsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawStatus = searchParams.get('status');
  const status = TABS.some((tab) => tab.value === rawStatus) ? rawStatus : 'PENDING';
  const departmentId = searchParams.get('departmentId') ?? '';
  const leaveTypeId = searchParams.get('leaveTypeId') ?? '';
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';
  const page = Math.max(0, Number(searchParams.get('page')) || 0);
  const requestedSize = Number(searchParams.get('size'));
  const size = PAGE_SIZES.includes(requestedSize) ? requestedSize : 10;
  const sortBy = searchParams.get('sortBy') ?? 'createdAt';
  // Pending requests are shown oldest first, so the longest waiting gets decided first.
  const defaultDirection = status === 'PENDING' ? 'asc' : 'desc';
  const requestedDirection = searchParams.get('direction');
  const direction = requestedDirection === 'asc' || requestedDirection === 'desc' ? requestedDirection : defaultDirection;

  const rangeInvalid = Boolean(from && to && from > to);

  const requests = useAsyncData(
    () => (rangeInvalid
      ? Promise.resolve(null)
      : leaveApi.listAll({
        status: status === 'ALL' ? '' : status, departmentId, leaveTypeId, from, to, page, size, sortBy, direction,
      })),
    [status, departmentId, leaveTypeId, from, to, page, size, sortBy, direction, rangeInvalid],
  );
  const departments = useAsyncData(() => departmentApi.listAll(), []);
  const leaveTypes = useAsyncData(() => leaveTypeApi.list(true), []);

  const [approving, setApproving] = useState(null);
  const [deciding, setDeciding] = useState(false);
  const [rejecting, setRejecting] = useState(null);

  function setFilter(patch) {
    setSearchParams((previous) => applyPatch(previous, { ...patch, page: 0 }));
  }

  function handleSort(field) {
    const nextDirection = sortBy === field && direction === 'asc' ? 'desc' : 'asc';
    setFilter({ sortBy: field, direction: nextDirection });
  }

  async function confirmApprove() {
    setDeciding(true);
    try {
      await leaveApi.approve(approving.id);
      toast.success(`Approved the request from ${approving.employeeName}.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeciding(false);
      setApproving(null);
      requests.reload();
    }
  }

  const departmentOptions = (departments.data ?? []).map((d) => ({ value: String(d.id), label: d.name }));
  const typeOptions = (leaveTypes.data ?? []).map((t) => ({ value: String(t.id), label: t.name }));
  const hasFilters = Boolean(departmentId || leaveTypeId || from || to);
  const result = requests.data;
  const rows = result?.content ?? [];
  const title = user.role === 'ADMIN' ? 'Leave requests' : 'Leave approvals';

  let body;
  if (rangeInvalid) {
    body = <Alert type="error">The "From" date must not be after the "To" date.</Alert>;
  } else if (requests.error && !result) {
    body = <ErrorState message={requests.error.message} onRetry={requests.reload} />;
  } else if (requests.loading && !result) {
    body = <TableSkeleton columns={6} />;
  } else if (rows.length === 0) {
    body = (
      <EmptyState
        icon={CalendarDays}
        title={status === 'PENDING' && !hasFilters ? 'Nothing waiting for a decision' : 'No leave requests found'}
        message={status === 'PENDING' && !hasFilters
          ? 'New requests from employees appear here.'
          : 'Try another tab or change the filters.'}
      />
    );
  } else {
    body = (
      <div className={`table-wrap ${requests.loading ? 'table-dim' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              <th>Employee</th>
              <th className="hide-sm">Leave type</th>
              <SortHeader label="Dates" field="startDate" sortBy={sortBy} direction={direction} onSort={handleSort} />
              <th className="number-cell">Days</th>
              <SortHeader label="Applied" field="createdAt" className="hide-md" sortBy={sortBy} direction={direction} onSort={handleSort} />
              <SortHeader label="Status" field="status" sortBy={sortBy} direction={direction} onSort={handleSort} />
              <th className="actions-cell"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((request) => {
              const own = request.employeeId === user.employeeId;
              const pending = request.status === 'PENDING';
              return (
                <tr key={request.id}>
                  <td>
                    <div className="cell-person">
                      <Avatar name={request.employeeName} seed={request.employeeId} />
                      <div>
                        <div className="cell-title">{request.employeeName}</div>
                        <div className="cell-sub">{request.departmentName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="hide-sm">{request.leaveTypeName}</td>
                  <td>{formatRange(request.startDate, request.endDate)}</td>
                  <td className="number-cell">{request.days}</td>
                  <td className="hide-md">{formatDate(request.createdAt)}</td>
                  <td>
                    <StatusBadge status={request.status} />
                    {decisionNote(request) && <div className="status-note">{decisionNote(request)}</div>}
                    {pending && own && <div className="status-note">Your own request: someone else must decide it.</div>}
                  </td>
                  <td className="actions-cell">
                    <div className="row-actions">
                      <Link className="icon-btn" to={`/leaves/${request.id}`} title="View details" aria-label={`View request of ${request.employeeName}`}>
                        <Eye size={18} />
                      </Link>
                      {pending && !own && (
                        <>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Approve"
                            aria-label={`Approve request of ${request.employeeName}`}
                            onClick={() => setApproving(request)}
                          >
                            <Check size={18} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Reject"
                            aria-label={`Reject request of ${request.employeeName}`}
                            onClick={() => setRejecting(request)}
                          >
                            <X size={18} />
                          </button>
                        </>
                      )}
                    </div>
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
      <PageHeader
        title={title}
        subtitle="Review requests, then approve or reject them. Rejections need a reason."
        actions={(
          <SegmentedControl
            label="Request status"
            options={TABS}
            value={status}
            onChange={(next) => setFilter({ status: next === 'PENDING' ? '' : next })}
          />
        )}
      />

      <div className="card">
        <div className="toolbar">
          <SelectInput
            aria-label="Filter by department"
            placeholder="All departments"
            options={departmentOptions}
            value={departmentId}
            onChange={(event) => setFilter({ departmentId: event.target.value })}
          />
          <SelectInput
            aria-label="Filter by leave type"
            placeholder="All leave types"
            options={typeOptions}
            value={leaveTypeId}
            onChange={(event) => setFilter({ leaveTypeId: event.target.value })}
          />
          <label className="inline-field">
            From
            <TextInput type="date" value={from} onChange={(event) => setFilter({ from: event.target.value })} />
          </label>
          <label className="inline-field">
            To
            <TextInput type="date" value={to} onChange={(event) => setFilter({ to: event.target.value })} />
          </label>
          {hasFilters && (
            <Button
              variant="secondary"
              icon={X}
              onClick={() => setSearchParams((previous) => applyPatch(previous, {
                departmentId: '', leaveTypeId: '', from: '', to: '', page: 0,
              }))}
            >
              Clear
            </Button>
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

      <ConfirmDialog
        open={Boolean(approving)}
        title="Approve leave request?"
        message={approving
          ? `${approving.employeeName}: ${summarize(approving)}. The days are taken from their balance.`
          : ''}
        confirmLabel="Approve"
        loading={deciding}
        onConfirm={confirmApprove}
        onCancel={() => setApproving(null)}
      />

      {rejecting && (
        <RejectLeaveModal
          key={rejecting.id}
          request={rejecting}
          onClose={() => setRejecting(null)}
          onRejected={() => {
            setRejecting(null);
            requests.reload();
          }}
        />
      )}
    </>
  );
}