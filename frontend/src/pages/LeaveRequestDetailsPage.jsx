import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, X } from 'lucide-react';
import { leaveApi } from '../api/leaveApi';
import Avatar from '../components/Avatar';
import Alert from '../components/Alert';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import ErrorState from '../components/ErrorState';
import LoadingBlock from '../components/LoadingBlock';
import RejectLeaveModal from '../components/RejectLeaveModal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { formatDate } from '../utils/format';
import { formatRange, summarize } from '../utils/leaveText';

export default function LeaveRequestDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const state = useAsyncData(() => leaveApi.get(id), [id]);
  const [approving, setApproving] = useState(false);
  const [deciding, setDeciding] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  // Ignore data that belongs to a previously opened request.
  const request = state.data && String(state.data.id) === String(id) ? state.data : null;

  if (!request && state.error) {
    return (
      <div className="card">
        <ErrorState
          title={state.error.status === 404 ? 'Leave request not found' : 'Could not load this request'}
          message={state.error.message}
          onRetry={state.error.status === 404 ? undefined : state.reload}
        />
        <p style={{ textAlign: 'center' }}>
          <Link className="btn btn-secondary" to="/leaves"><ArrowLeft size={18} />Back to leave requests</Link>
        </p>
      </div>
    );
  }
  if (!request) {
    return <div className="card"><LoadingBlock /></div>;
  }

  const own = request.employeeId === user.employeeId;
  const pending = request.status === 'PENDING';

  async function confirmApprove() {
    setDeciding(true);
    try {
      await leaveApi.approve(request.id);
      toast.success(`Approved the request from ${request.employeeName}.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeciding(false);
      setApproving(false);
      state.reload();
    }
  }

  return (
    <div className="stack">
      <div>
        <Link className="link" to="/leaves">
          <ArrowLeft size={16} style={{ verticalAlign: 'middle' }} /> Back to leave requests
        </Link>
      </div>

      <div className="card">
        <div className="profile-header">
          <Avatar name={request.employeeName} seed={request.employeeId} size="lg" />
          <div>
            <h2>{request.employeeName}</h2>
            <p className="page-subtitle">{request.employeeCode} · {request.departmentName}</p>
            <div style={{ marginTop: 8 }}><StatusBadge status={request.status} /></div>
          </div>
          {pending && !own && (
            <div className="profile-actions">
              <Button icon={Check} onClick={() => setApproving(true)}>Approve</Button>
              <Button variant="danger" icon={X} onClick={() => setRejecting(true)}>Reject</Button>
            </div>
          )}
        </div>

        {pending && own && (
          <div style={{ marginTop: 16 }}>
            <Alert type="info">This is your own request. Another HR user or an administrator must decide it.</Alert>
          </div>
        )}

        <hr style={{ border: 0, borderTop: '1px solid var(--color-border)', margin: '24px 0' }} />

        <dl className="details-list">
          <dt>Employee</dt>
          <dd><Link className="link" to={`/employees/${request.employeeId}`}>{request.employeeName}</Link></dd>
          <dt>Leave type</dt>
          <dd>{request.leaveTypeName}</dd>
          <dt>Dates</dt>
          <dd>{formatRange(request.startDate, request.endDate)}</dd>
          <dt>Working days</dt>
          <dd>{request.days}</dd>
          <dt>Reason</dt>
          <dd>{request.reason}</dd>
          <dt>Applied on</dt>
          <dd>{formatDate(request.createdAt)}</dd>
          {request.status !== 'PENDING' && request.status !== 'CANCELLED' && (
            <>
              <dt>Decided by</dt>
              <dd>{request.decidedByName ?? '—'}</dd>
              <dt>Decided on</dt>
              <dd>{formatDate(request.decidedAt)}</dd>
            </>
          )}
          {request.status === 'REJECTED' && (
            <>
              <dt>Rejection reason</dt>
              <dd>{request.rejectionReason ?? '—'}</dd>
            </>
          )}
        </dl>
      </div>

      <ConfirmDialog
        open={approving}
        title="Approve leave request?"
        message={`${request.employeeName}: ${summarize(request)}. The days are taken from their balance.`}
        confirmLabel="Approve"
        loading={deciding}
        onConfirm={confirmApprove}
        onCancel={() => setApproving(false)}
      />

      {rejecting && (
        <RejectLeaveModal
          request={request}
          onClose={() => setRejecting(false)}
          onRejected={() => {
            setRejecting(false);
            state.reload();
          }}
        />
      )}
    </div>
  );
}