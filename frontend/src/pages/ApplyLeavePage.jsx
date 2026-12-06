import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import { fieldErrorsToMap } from '../api/client';
import { holidayApi } from '../api/holidayApi';
import { leaveApi } from '../api/leaveApi';
import { leaveTypeApi } from '../api/leaveTypeApi';
import Alert from '../components/Alert';
import Button from '../components/Button';
import ErrorState from '../components/ErrorState';
import FormField from '../components/FormField';
import LoadingBlock from '../components/LoadingBlock';
import PageHeader from '../components/PageHeader';
import SelectInput from '../components/SelectInput';
import TextInput from '../components/TextInput';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { addDays, todayIso } from '../utils/dates';
import { countWorkingDays } from '../utils/leaveDays';

const MAX_BACKDATED_DAYS = 7;
const MAX_FUTURE_DAYS = 365;

function validate(form, workingDays) {
  const errors = {};
  const today = todayIso();

  if (!form.leaveTypeId) errors.leaveTypeId = 'Choose a leave type';
  if (!form.startDate) errors.startDate = 'Start date is required';
  if (!form.endDate) errors.endDate = 'End date is required';

  if (form.startDate && form.endDate) {
    if (form.startDate > form.endDate) {
      errors.endDate = 'End date cannot be before the start date';
    } else if (form.startDate.slice(0, 4) !== form.endDate.slice(0, 4)) {
      errors.endDate = 'A request cannot cross two years. Submit one request for each year.';
    } else if (workingDays === 0) {
      errors.endDate = 'These dates contain no working days (weekends and holidays are not counted).';
    }
  }
  if (form.startDate && form.startDate < addDays(today, -MAX_BACKDATED_DAYS)) {
    errors.startDate = `Leave cannot start more than ${MAX_BACKDATED_DAYS} days in the past`;
  }
  if (form.endDate && form.endDate > addDays(today, MAX_FUTURE_DAYS)) {
    errors.endDate = `Leave cannot end more than ${MAX_FUTURE_DAYS} days ahead`;
  }

  if (!form.reason.trim()) errors.reason = 'A reason is required';
  else if (form.reason.trim().length > 500) errors.reason = 'Reason must be at most 500 characters';
  return errors;
}

export default function ApplyLeavePage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({ leaveTypeId: '', startDate: '', endDate: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // The balance and holidays belong to the year of the start date.
  const typedYear = Number(form.startDate.slice(0, 4));
  const year = typedYear >= 2000 && typedYear <= 2100 ? typedYear : new Date().getFullYear();

  const types = useAsyncData(() => leaveTypeApi.list(), []);
  const balances = useAsyncData(() => leaveApi.balances(year), [year]);
  const holidays = useAsyncData(() => holidayApi.list(year), [year]);

  const holidayDates = (holidays.data ?? []).map((holiday) => holiday.date);
  const datesReady = Boolean(form.startDate && form.endDate && form.startDate <= form.endDate
    && form.startDate.slice(0, 4) === form.endDate.slice(0, 4));
  const workingDays = datesReady ? countWorkingDays(form.startDate, form.endDate, holidayDates) : null;

  const selectedBalance = balances.data?.find((entry) => String(entry.leaveTypeId) === form.leaveTypeId);
  const notEnough = Boolean(selectedBalance?.requiresBalance && workingDays !== null
    && workingDays > selectedBalance.availableDays);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const found = validate(form, workingDays);
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const result = await leaveApi.apply({
        leaveTypeId: Number(form.leaveTypeId),
        startDate: form.startDate,
        endDate: form.endDate,
        reason: form.reason.trim(),
      });
      toast.success(`Leave request submitted (${result.days} working day${result.days === 1 ? '' : 's'}).`);
      navigate('/my/leaves');
    } catch (error) {
      if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
      setServerError(error.message);
      setSubmitting(false);
    }
  }

  const typeOptions = (types.data ?? []).map((type) => ({ value: String(type.id), label: type.name }));
  const today = todayIso();

  let content;
  if (types.error && !types.data) {
    content = <div className="card"><ErrorState message={types.error.message} onRetry={types.reload} /></div>;
  } else if (!types.data) {
    content = <div className="card"><LoadingBlock /></div>;
  } else if (types.data.length === 0) {
    content = (
      <div className="card">
        <Alert type="info">No leave types are available yet. Ask an administrator to set them up.</Alert>
      </div>
    );
  } else {
    content = (
      <div className="card form-wide">
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {serverError && <Alert type="error">{serverError}</Alert>}

          <FormField id="leaveTypeId" label="Leave type" required error={errors.leaveTypeId}>
            <SelectInput
              id="leaveTypeId"
              placeholder="Choose a leave type"
              options={typeOptions}
              value={form.leaveTypeId}
              invalid={Boolean(errors.leaveTypeId)}
              onChange={(event) => setField('leaveTypeId', event.target.value)}
            />
          </FormField>

          <div className="form-grid">
            <FormField id="startDate" label="Start date" required error={errors.startDate}>
              <TextInput
                id="startDate"
                type="date"
                min={addDays(today, -MAX_BACKDATED_DAYS)}
                value={form.startDate}
                invalid={Boolean(errors.startDate)}
                onChange={(event) => setField('startDate', event.target.value)}
              />
            </FormField>

            <FormField id="endDate" label="End date" required error={errors.endDate}>
              <TextInput
                id="endDate"
                type="date"
                min={form.startDate || addDays(today, -MAX_BACKDATED_DAYS)}
                value={form.endDate}
                invalid={Boolean(errors.endDate)}
                onChange={(event) => setField('endDate', event.target.value)}
              />
            </FormField>
          </div>

          {form.leaveTypeId && datesReady && workingDays !== null && !holidays.loading && (
            <div className={`summary-box ${notEnough ? 'is-warning' : ''}`} role="status">
              <span>
                Working days: <strong>{workingDays}</strong> (weekends and public holidays are not counted)
              </span>
              {selectedBalance?.requiresBalance && (
                <span>
                  Available in {year}: <strong>{selectedBalance.availableDays}</strong>
                  {' · '}after this request: <strong>{selectedBalance.availableDays - workingDays}</strong>
                </span>
              )}
              {selectedBalance && !selectedBalance.requiresBalance && (
                <span>This leave type has no balance limit.</span>
              )}
              {notEnough && <span>You do not have enough days. The server will refuse this request.</span>}
            </div>
          )}

          <FormField
            id="reason"
            label="Reason"
            required
            error={errors.reason}
            hint={`${form.reason.trim().length} / 500`}
          >
            <textarea
              id="reason"
              className={`input textarea ${errors.reason ? 'input-invalid' : ''}`}
              value={form.reason}
              onChange={(event) => setField('reason', event.target.value)}
            />
          </FormField>

          <div className="form-actions">
            <Link className="btn btn-secondary" to="/my/leaves">Cancel</Link>
            <Button type="submit" icon={FilePlus2} loading={submitting}>Submit request</Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Apply for leave" subtitle="Your request goes to HR for approval." />
      {content}
    </>
  );
}