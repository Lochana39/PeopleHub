import { useState } from 'react';
import { CircleX } from 'lucide-react';
import { leaveApi } from '../api/leaveApi';
import { useToast } from '../context/useToast';
import { summarize } from '../utils/leaveText';
import Alert from './Alert';
import Button from './Button';
import FormField from './FormField';
import Modal from './Modal';

/** Asks for the reason, then rejects the request. The server refuses a rejection without one. */
export default function RejectLeaveModal({ request, onClose, onRejected }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const text = reason.trim();
    if (!text) {
      setError('A reason is required');
      return;
    }
    if (text.length > 255) {
      setError('Reason must be at most 255 characters');
      return;
    }

    setError('');
    setServerError('');
    setSubmitting(true);
    try {
      await leaveApi.reject(request.id, text);
      toast.success(`The request from ${request.employeeName} was rejected.`);
      onRejected();
    } catch (apiError) {
      setServerError(apiError.message);
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open
      title="Reject leave request"
      dismissible={!submitting}
      onClose={onClose}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" form="reject-form" variant="danger" icon={CircleX} loading={submitting}>
            Reject request
          </Button>
        </>
      )}
    >
      <form id="reject-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <p>
          <strong>{request.employeeName}</strong>: {summarize(request)}
        </p>
        {serverError && <Alert type="error">{serverError}</Alert>}

        <FormField
          id="rejectReason"
          label="Reason (the employee will see it)"
          required
          error={error}
          hint={`${reason.trim().length} / 255`}
        >
          <textarea
            id="rejectReason"
            className={`input textarea ${error ? 'input-invalid' : ''}`}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError('');
            }}
          />
        </FormField>
      </form>
    </Modal>
  );
}