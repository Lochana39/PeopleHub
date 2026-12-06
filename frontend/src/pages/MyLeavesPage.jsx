import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, FilePlus2, Wallet, X } from 'lucide-react';
import { leaveApi } from '../api/leaveApi';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import SelectInput from '../components/SelectInput';
import StatusBadge from '../components/StatusBadge';
import TableSkeleton from '../components/TableSkeleton';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { formatDate } from '../utils/format';

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

function statusNote(request) {
  if (request.status === 'REJECTED') {
    return `${request.decidedByName ?? 'HR'}: ${request.rejectionReason ?? 'No reason given'}`;
  }
  if (request.status === 'APPROVED') {
    return `Approved by ${request.decidedByName ?? 'HR'} on ${formatDate(request.decidedAt)}`;
  }
  return '';
}

export default function MyLeavesPage() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const requests = useAsyncData(
    () => leaveApi.myRequests({ status, page, size, sortBy: 'createdAt', direction: 'desc' }),
    [status, page, size],
  );

  const [target, setTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  async function confirmCancel() {
    setCancelling(true);
    try {
      await leaveApi.cancel(target.id);
      toast.success('Your leave request was cancelled.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCancelling(false);
      setTarget(null);
      requests.reload();
    }
  }

  const result = requests.data;
  const rows = result?.content ?? [];

  let body;
  if (requests.error && !result) {
    body = <ErrorState message={requests.error.message} onRetry={requests.reload} />;
  } else if (requests.loading && !result) {
    body = <TableSkeleton columns={5} />;
  } else if (rows.length === 0) {
    body = (
      <>
        <EmptyState
          icon={CalendarDays}
          title={status ? 'No requests with this status' : 'No leave requests yet'}
          message={status ? 'Choose another status to see more.' : 'When you apply for leave, your requests appear here.'}
        />
        {!status && (
          <p style={{ textAlign: 'center' }}>
            <Link className="btn btn-primary" to="/my/leaves/new"><FilePlus2 size={18} />Apply for leave</Link>
          </p>
        )}
      </>
    );
  } else {
    body = (
      <div className={`table-wrap ${requests.loading ? 'table-dim' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              <th>Leave</th>
              <th>Dates</th>
              <th>Days</th>
              <th className="hide-md">Reason</th>
              <th>Status</th>
              <th className="actions-cell"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((request) => (
              <tr key={request.id}>
                <td>
                  <div className="cell-title">{request.leaveTypeName}</div>
                  <div className="cell-sub">Applied {formatDate(request.createdAt)}</div>
                </td>
                <td>
                  {formatDate(request.startDate)}
                  {request.endDate !== request.startDate && ` – ${formatDate(request.endDate)}`}
                </td>
                <td>{request.days}</td>
                <td className="hide-md">
                  <div className="truncate" title={request.reason}>{request.reason}</div>
                </td>
                <td>
                  <StatusBadge status={request.status} />
                  {statusNote(request) && <div className="status-note">{statusNote(request)}</div>}
                </td>
                <td className="actions-cell">
                  {request.status === 'PENDING' && (
                    <button
                      type="button"
                      className="icon-btn"
                      title="Cancel request"
                      aria-label={`Cancel ${request.leaveTypeName} request`}
                      onClick={() => setTarget(request)}
                    >
                      <X size={18} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="My leave"
        subtitle="Your leave requests and what happened to them."
        actions={(
          <>
            <Link className="btn btn-secondary" to="/my/balance"><Wallet size={18} />Balances</Link>
            <Link className="btn btn-primary" to="/my/leaves/new"><FilePlus2 size={18} />Apply for leave</Link>
          </>
        )}
      />

      <div className="card">
        <div className="toolbar">
          <SelectInput
            aria-label="Filter by status"
            placeholder="All statuses"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(0);
            }}
          />
        </div>

        {body}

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

      <ConfirmDialog
        open={Boolean(target)}
        title="Cancel leave request?"
        message={target
          ? `Your ${target.leaveTypeName} request for ${formatDate(target.startDate)} will be cancelled and the days go back to your balance.`
          : ''}
        confirmLabel="Cancel request"
        variant="danger"
        loading={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setTarget(null)}
      />
    </>
  );
}