import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Copy, Save } from 'lucide-react';
import { departmentApi } from '../api/departmentApi';
import { designationApi } from '../api/designationApi';
import { employeeApi } from '../api/employeeApi';
import { fieldErrorsToMap } from '../api/client';
import Alert from '../components/Alert';
import Button from '../components/Button';
import ErrorState from '../components/ErrorState';
import FormField from '../components/FormField';
import LoadingBlock from '../components/LoadingBlock';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import SelectInput from '../components/SelectInput';
import TextInput from '../components/TextInput';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { EMPLOYEE_CODE_PATTERN, PHONE_PATTERN, validateEmail } from '../utils/validation';

const EMPTY_FORM = {
  employeeCode: '', firstName: '', lastName: '', email: '', phone: '', address: '',
  joiningDate: '', departmentId: '', designationId: '', role: 'EMPLOYEE',
};

function toForm(employee) {
  if (!employee) return EMPTY_FORM;
  return {
    employeeCode: employee.employeeCode,
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    phone: employee.phone ?? '',
    address: employee.address ?? '',
    joiningDate: employee.joiningDate,
    departmentId: String(employee.departmentId),
    designationId: String(employee.designationId),
    role: 'EMPLOYEE',
  };
}

function validate(form, isEdit) {
  const errors = {};

  if (!isEdit) {
    const code = form.employeeCode.trim();
    if (!code) errors.employeeCode = 'Employee code is required';
    else if (!EMPLOYEE_CODE_PATTERN.test(code)) errors.employeeCode = 'Use 3 to 20 letters, digits or hyphens';
  }
  if (!form.firstName.trim()) errors.firstName = 'First name is required';
  else if (form.firstName.trim().length > 80) errors.firstName = 'First name must be at most 80 characters';

  if (!form.lastName.trim()) errors.lastName = 'Last name is required';
  else if (form.lastName.trim().length > 80) errors.lastName = 'Last name must be at most 80 characters';

  const emailProblem = validateEmail(form.email);
  if (emailProblem) errors.email = emailProblem;
  else if (form.email.trim().length > 150) errors.email = 'Email must be at most 150 characters';

  if (form.phone.trim() && !PHONE_PATTERN.test(form.phone.trim())) {
    errors.phone = 'Use 7 to 20 digits. It may start with +';
  }
  if (form.address.trim().length > 255) errors.address = 'Address must be at most 255 characters';
  if (!form.joiningDate) errors.joiningDate = 'Joining date is required';
  if (!form.departmentId) errors.departmentId = 'Department is required';
  if (!form.designationId) errors.designationId = 'Designation is required';
  return errors;
}

function buildBody(form, isEdit) {
  const body = {
    employeeCode: form.employeeCode.trim(),
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim(),
    phone: form.phone.trim() || null,
    address: form.address.trim() || null,
    joiningDate: form.joiningDate,
    departmentId: Number(form.departmentId),
    designationId: Number(form.designationId),
  };
  if (!isEdit) body.role = form.role;
  return body;
}

/** Shown once after creating an employee: the temporary password cannot be read again. */
function CreatedModal({ result, onDone }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(result.account.temporaryPassword);
      setCopied(true);
    } catch {
      toast.error('Could not copy. Select the password and copy it by hand.');
    }
  }

  return (
    <Modal
      open
      dismissible={false}
      title="Employee created"
      footer={<Button onClick={onDone}>Done</Button>}
    >
      <div className="stack" style={{ gap: 16 }}>
        <dl className="details-list">
          <dt>Name</dt>
          <dd>{result.employee.fullName}</dd>
          <dt>Employee code</dt>
          <dd>{result.employee.employeeCode}</dd>
          <dt>Login email</dt>
          <dd>{result.account.email}</dd>
          <dt>Role</dt>
          <dd>{result.account.role}</dd>
        </dl>

        <div>
          <p className="form-label" style={{ marginBottom: 8 }}>Temporary password</p>
          <div className="copy-box">
            <span className="mono">{result.account.temporaryPassword}</span>
            <Button variant="secondary" icon={copied ? Check : Copy} onClick={copyPassword}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        </div>

        <Alert type="info">
          Copy this password now. It is shown only once and cannot be recovered. The employee must
          choose a new password the first time they sign in.
        </Alert>
      </div>
    </Modal>
  );
}

function EmployeeForm({ initial, isEdit, departments, designations }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();

  const [form, setForm] = useState(() => toForm(initial));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  // Only an admin can create HR or admin accounts. The server enforces this too.
  const roleOptions = user.role === 'ADMIN'
    ? [
        { value: 'EMPLOYEE', label: 'Employee' },
        { value: 'HR', label: 'HR' },
        { value: 'ADMIN', label: 'Administrator' },
      ]
    : [{ value: 'EMPLOYEE', label: 'Employee' }];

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

    const found = validate(form, isEdit);
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const body = buildBody(form, isEdit);
      if (isEdit) {
        const updated = await employeeApi.update(initial.id, body);
        toast.success('Employee updated.');
        navigate(`/employees/${updated.id}`);
      } else {
        setCreated(await employeeApi.create(body));
        setSubmitting(false);
      }
    } catch (error) {
      if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
      setServerError(error.message);
      setSubmitting(false);
    }
  }

  const departmentOptions = departments.map((d) => ({ value: String(d.id), label: d.name }));
  const designationOptions = designations.map((d) => ({ value: String(d.id), label: d.title }));
  const backPath = isEdit ? `/employees/${initial.id}` : '/employees';

  return (
    <>
      <div className="card form-wide">
        <form onSubmit={handleSubmit} noValidate>
          {serverError && (
            <div style={{ marginBottom: 16 }}>
              <Alert type="error">{serverError}</Alert>
            </div>
          )}

          <div className="form-grid">
            <FormField
              id="employeeCode"
              label="Employee code"
              required
              error={errors.employeeCode}
              hint={isEdit ? 'The employee code cannot be changed.' : 'For example EMP-050'}
            >
              <TextInput
                id="employeeCode"
                value={form.employeeCode}
                disabled={isEdit}
                invalid={Boolean(errors.employeeCode)}
                onChange={(event) => setField('employeeCode', event.target.value)}
              />
            </FormField>

            <FormField id="joiningDate" label="Joining date" required error={errors.joiningDate}>
              <TextInput
                id="joiningDate"
                type="date"
                value={form.joiningDate}
                invalid={Boolean(errors.joiningDate)}
                onChange={(event) => setField('joiningDate', event.target.value)}
              />
            </FormField>

            <FormField id="firstName" label="First name" required error={errors.firstName}>
              <TextInput
                id="firstName"
                value={form.firstName}
                invalid={Boolean(errors.firstName)}
                onChange={(event) => setField('firstName', event.target.value)}
              />
            </FormField>

            <FormField id="lastName" label="Last name" required error={errors.lastName}>
              <TextInput
                id="lastName"
                value={form.lastName}
                invalid={Boolean(errors.lastName)}
                onChange={(event) => setField('lastName', event.target.value)}
              />
            </FormField>

            <FormField
              id="email"
              label="Work email"
              required
              error={errors.email}
              hint={isEdit ? 'Changing it also changes the sign-in email.' : 'This is also the sign-in email.'}
            >
              <TextInput
                id="email"
                type="email"
                value={form.email}
                invalid={Boolean(errors.email)}
                onChange={(event) => setField('email', event.target.value)}
              />
            </FormField>

            <FormField id="phone" label="Phone" error={errors.phone}>
              <TextInput
                id="phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={form.phone}
                invalid={Boolean(errors.phone)}
                onChange={(event) => setField('phone', event.target.value)}
              />
            </FormField>

            <FormField id="departmentId" label="Department" required error={errors.departmentId}>
              <SelectInput
                id="departmentId"
                placeholder="Select a department"
                options={departmentOptions}
                value={form.departmentId}
                invalid={Boolean(errors.departmentId)}
                onChange={(event) => setField('departmentId', event.target.value)}
              />
            </FormField>

            <FormField id="designationId" label="Designation" required error={errors.designationId}>
              <SelectInput
                id="designationId"
                placeholder="Select a designation"
                options={designationOptions}
                value={form.designationId}
                invalid={Boolean(errors.designationId)}
                onChange={(event) => setField('designationId', event.target.value)}
              />
            </FormField>

            {!isEdit && (
              <FormField
                id="role"
                label="Account role"
                required
                error={errors.role}
                hint={user.role === 'ADMIN' ? 'Controls what this person can open.' : 'HR can only create employee accounts.'}
              >
                <SelectInput
                  id="role"
                  options={roleOptions}
                  value={form.role}
                  disabled={roleOptions.length === 1}
                  onChange={(event) => setField('role', event.target.value)}
                />
              </FormField>
            )}

            <div className="span-2">
              <FormField id="address" label="Address" error={errors.address}>
                <textarea
                  id="address"
                  className="input textarea"
                  value={form.address}
                  onChange={(event) => setField('address', event.target.value)}
                />
              </FormField>
            </div>
          </div>

          <div className="form-actions">
            <Link className="btn btn-secondary" to={backPath}>Cancel</Link>
            <Button type="submit" icon={Save} loading={submitting}>
              {isEdit ? 'Save changes' : 'Create employee'}
            </Button>
          </div>
        </form>
      </div>

      {created && (
        <CreatedModal result={created} onDone={() => navigate(`/employees/${created.employee.id}`)} />
      )}
    </>
  );
}

export default function EmployeeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);

  const departments = useAsyncData(() => departmentApi.listAll(), []);
  const designations = useAsyncData(() => designationApi.list(), []);
  const employee = useAsyncData(() => (isEdit ? employeeApi.get(id) : Promise.resolve(null)), [id]);

  const title = isEdit ? 'Edit employee' : 'Add employee';
  const failure = employee.error ?? departments.error ?? designations.error;
  const ready = !departments.loading && !designations.loading && !employee.loading
    && departments.data && designations.data && (!isEdit || employee.data);

  let content;
  if (failure) {
    content = (
      <div className="card">
        <ErrorState
          title={failure.status === 404 ? 'Employee not found' : 'Could not load the form'}
          message={failure.message}
          onRetry={failure.status === 404 ? undefined : () => window.location.reload()}
        />
      </div>
    );
  } else if (!ready) {
    content = <div className="card"><LoadingBlock /></div>;
  } else {
    content = (
      <EmployeeForm
        key={employee.data?.id ?? 'new'}
        initial={employee.data}
        isEdit={isEdit}
        departments={departments.data}
        designations={designations.data}
      />
    );
  }

  return (
    <>
      <PageHeader
        title={title}
        subtitle={isEdit ? 'Update the details of this employee.' : 'Create the employee and their sign-in account.'}
      />
      {content}
    </>
  );
}