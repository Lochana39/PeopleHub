import { useState } from 'react';
import { CalendarDays, Pencil, Plus, Save, Settings2, Trash2 } from 'lucide-react';
import { fieldErrorsToMap } from '../api/client';
import { holidayApi } from '../api/holidayApi';
import { leaveTypeApi } from '../api/leaveTypeApi';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Checkbox from '../components/Checkbox';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import FormField from '../components/FormField';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import SelectInput from '../components/SelectInput';
import StatusBadge from '../components/StatusBadge';
import TableSkeleton from '../components/TableSkeleton';
import TextInput from '../components/TextInput';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { weekdayName } from '../utils/dates';
import { formatDate } from '../utils/format';

// ---------------------------------------------------------------- leave type form

function LeaveTypeModal({ leaveType, onClose, onSaved }) {
  const isEdit = Boolean(leaveType);
  const toast = useToast();

  const [name, setName] = useState(leaveType?.name ?? '');
  const [description, setDescription] = useState(leaveType?.description ?? '');
  const [requiresBalance, setRequiresBalance] = useState(leaveType?.requiresBalance ?? true);
  const [annualDays, setAnnualDays] = useState(String(leaveType?.annualDays || 10));
  const [active, setActive] = useState(leaveType?.active ?? true);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const found = {};
    if (!name.trim()) found.name = 'Name is required';
    else if (name.trim().length > 100) found.name = 'Name must be at most 100 characters';
    if (description.trim().length > 255) found.description = 'Description must be at most 255 characters';

    const days = Number(annualDays);
    if (requiresBalance && (!Number.isInteger(days) || days < 1 || days > 365)) {
      found.annualDays = 'Enter a whole number from 1 to 365';
    }

    setErrors(found);
    setServerError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const body = {
        name: name.trim(),
        description: description.trim() || null,
        annualDays: requiresBalance ? days : 0,
        requiresBalance,
        active,
      };
      if (isEdit) await leaveTypeApi.update(leaveType.id, body);
      else await leaveTypeApi.create(body);
      toast.success(isEdit ? 'Leave type updated.' : 'Leave type created.');
      onSaved();
    } catch (error) {
      if (error.code === 'DUPLICATE_RESOURCE') {
        setErrors({ name: error.message });
      } else {
        if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
        setServerError(error.message);
      }
      setSubmitting(false);
    }
  }

  const daysChanged = isEdit && requiresBalance && Number(annualDays) !== leaveType.annualDays;

  return (
    <Modal
      open
      title={isEdit ? 'Edit leave type' : 'Add leave type'}
      dismissible={!submitting}
      onClose={onClose}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" form="leave-type-form" icon={Save} loading={submitting}>
            {isEdit ? 'Save changes' : 'Create leave type'}
          </Button>
        </>
      )}
    >
      <form id="leave-type-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {serverError && <Alert type="error">{serverError}</Alert>}

        <FormField id="leaveTypeName" label="Name" required error={errors.name}>
          <TextInput
            id="leaveTypeName"
            value={name}
            invalid={Boolean(errors.name)}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>

        <FormField id="leaveTypeDescription" label="Description" error={errors.description}>
          <textarea
            id="leaveTypeDescription"
            className="input textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </FormField>

        <Checkbox
          id="requiresBalance"
          label="This leave type uses a yearly balance"
          hint="Turn it off for leave without a limit, such as unpaid leave."
          checked={requiresBalance}
          onChange={(event) => setRequiresBalance(event.target.checked)}
        />

        <FormField
          id="annualDays"
          label="Days per year"
          required={requiresBalance}
          error={errors.annualDays}
          hint={daysChanged
            ? 'This applies to balances created from now on (a new year or a new employee). Existing balances keep their amount.'
            : undefined}
        >
          <TextInput
            id="annualDays"
            type="number"
            min="1"
            max="365"
            value={requiresBalance ? annualDays : '0'}
            disabled={!requiresBalance}
            invalid={Boolean(errors.annualDays)}
            onChange={(event) => setAnnualDays(event.target.value)}
          />
        </FormField>

        <Checkbox
          id="leaveTypeActive"
          label="Active"
          hint="Employees can only apply with active leave types. Existing requests are not affected."
          checked={active}
          onChange={(event) => setActive(event.target.checked)}
        />
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- holiday form

function HolidayModal({ onClose, onSaved }) {
  const toast = useToast();
  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const found = {};
    if (!date) found.date = 'Date is required';
    if (!name.trim()) found.name = 'Name is required';
    else if (name.trim().length > 100) found.name = 'Name must be at most 100 characters';
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await holidayApi.create({ date, name: name.trim() });
      toast.success('Holiday added.');
      onSaved();
    } catch (error) {
      if (error.code === 'DUPLICATE_RESOURCE') {
        setErrors({ date: error.message });
      } else {
        if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
        setServerError(error.message);
      }
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open
      title="Add public holiday"
      size="sm"
      dismissible={!submitting}
      onClose={onClose}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" form="holiday-form" icon={Save} loading={submitting}>Add holiday</Button>
        </>
      )}
    >
      <form id="holiday-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {serverError && <Alert type="error">{serverError}</Alert>}

        <FormField id="holidayDate" label="Date" required error={errors.date}>
          <TextInput
            id="holidayDate"
            type="date"
            value={date}
            invalid={Boolean(errors.date)}
            onChange={(event) => setDate(event.target.value)}
          />
        </FormField>

        <FormField id="holidayName" label="Name" required error={errors.name}>
          <TextInput
            id="holidayName"
            value={name}
            invalid={Boolean(errors.name)}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>

        <p className="form-hint">Holidays are not counted as working days in leave requests and reports.</p>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- page

export default function LeaveTypesPage() {
  const toast = useToast();
  const thisYear = new Date().getFullYear();

  const types = useAsyncData(() => leaveTypeApi.list(true), []);
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = edit

  const [year, setYear] = useState(thisYear);
  const holidays = useAsyncData(() => holidayApi.list(year), [year]);
  const [addingHoliday, setAddingHoliday] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const yearOptions = [thisYear - 1, thisYear, thisYear + 1, thisYear + 2].map((value) => ({
    value: String(value),
    label: String(value),
  }));

  async function confirmDeleteHoliday() {
    setDeleting(true);
    try {
      await holidayApi.remove(removing.id);
      toast.success(`${removing.name} was removed.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeleting(false);
      setRemoving(null);
      holidays.reload();
    }
  }

  let typesBody;
  if (types.error && !types.data) {
    typesBody = <ErrorState message={types.error.message} onRetry={types.reload} />;
  } else if (!types.data) {
    typesBody = <TableSkeleton columns={4} rows={4} />;
  } else if (types.data.length === 0) {
    typesBody = <EmptyState icon={Settings2} title="No leave types yet" message="Add the first leave type so employees can apply for leave." />;
  } else {
    typesBody = (
      <div className={`table-wrap ${types.loading ? 'table-dim' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              <th>Leave type</th>
              <th>Days per year</th>
              <th className="hide-sm">Balance</th>
              <th>Status</th>
              <th className="actions-cell"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {types.data.map((type) => (
              <tr key={type.id}>
                <td>
                  <div className="cell-title">{type.name}</div>
                  {type.description && <div className="cell-sub">{type.description}</div>}
                </td>
                <td>{type.requiresBalance ? type.annualDays : 'No limit'}</td>
                <td className="hide-sm">{type.requiresBalance ? 'Uses a yearly balance' : 'No balance'}</td>
                <td><StatusBadge status={type.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                <td className="actions-cell">
                  <button
                    type="button"
                    className="icon-btn"
                    title="Edit"
                    aria-label={`Edit ${type.name}`}
                    onClick={() => setEditing(type)}
                  >
                    <Pencil size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  let holidayBody;
  if (holidays.error && !holidays.data) {
    holidayBody = <ErrorState message={holidays.error.message} onRetry={holidays.reload} />;
  } else if (!holidays.data) {
    holidayBody = <TableSkeleton columns={3} rows={3} />;
  } else if (holidays.data.length === 0) {
    holidayBody = <EmptyState icon={CalendarDays} title={`No holidays in ${year}`} message="Add public holidays so they are not counted as leave days." />;
  } else {
    holidayBody = (
      <div className={`table-wrap ${holidays.loading ? 'table-dim' : ''}`}>
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th className="hide-sm">Day</th>
              <th>Holiday</th>
              <th className="actions-cell"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {holidays.data.map((holiday) => (
              <tr key={holiday.id}>
                <td>{formatDate(holiday.date)}</td>
                <td className="hide-sm">{weekdayName(holiday.date)}</td>
                <td>{holiday.name}</td>
                <td className="actions-cell">
                  <button
                    type="button"
                    className="icon-btn"
                    title="Remove"
                    aria-label={`Remove ${holiday.name}`}
                    onClick={() => setRemoving(holiday)}
                  >
                    <Trash2 size={18} />
                  </button>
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
        title="Leave types and holidays"
        subtitle="Decide which leave exists, how many days each gives, and which days are public holidays."
        actions={<Button icon={Plus} onClick={() => setEditing(null)}>Add leave type</Button>}
      />

      <div className="stack">
        <div className="card">
          <h2 className="section-title">Leave types</h2>
          {typesBody}
          <p className="table-note">
            Changing days per year affects balances created from now on. Existing balances keep their amount.
            A leave type cannot be deleted, only made inactive.
          </p>
        </div>

        <div className="card">
          <div className="section-heading">
            <h2 className="section-title">Public holidays</h2>
            <div className="page-actions">
              <SelectInput
                aria-label="Year"
                options={yearOptions}
                value={String(year)}
                onChange={(event) => setYear(Number(event.target.value))}
              />
              <Button variant="secondary" icon={Plus} onClick={() => setAddingHoliday(true)}>Add holiday</Button>
            </div>
          </div>
          {holidayBody}
        </div>
      </div>

      {editing !== undefined && (
        <LeaveTypeModal
          key={editing?.id ?? 'new'}
          leaveType={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            types.reload();
          }}
        />
      )}

      {addingHoliday && (
        <HolidayModal
          onClose={() => setAddingHoliday(false)}
          onSaved={() => {
            setAddingHoliday(false);
            holidays.reload();
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="Remove holiday?"
        message={removing ? `Remove "${removing.name}" on ${formatDate(removing.date)}? That day will count as a working day again.` : ''}
        confirmLabel="Remove"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDeleteHoliday}
        onCancel={() => setRemoving(null)}
      />
    </>
  );
}