import { useState } from 'react';
import { Save } from 'lucide-react';
import { fieldErrorsToMap } from '../api/client';
import { profileApi } from '../api/profileApi';
import Alert from '../components/Alert';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import ErrorState from '../components/ErrorState';
import FormField from '../components/FormField';
import LoadingBlock from '../components/LoadingBlock';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import TextInput from '../components/TextInput';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { useAsyncData } from '../hooks/useAsyncData';
import { formatDate } from '../utils/format';
import { PHONE_PATTERN } from '../utils/validation';

function ContactForm({ profile, onSaved }) {
  const toast = useToast();
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [address, setAddress] = useState(profile.address ?? '');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const found = {};
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) found.phone = 'Use 7 to 20 digits. It may start with +';
    if (address.trim().length > 255) found.address = 'Address must be at most 255 characters';
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const updated = await profileApi.update({
        phone: phone.trim() || null,
        address: address.trim() || null,
      });
      toast.success('Your contact details were saved.');
      onSaved(updated);
    } catch (error) {
      if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      {serverError && <Alert type="error">{serverError}</Alert>}

      <FormField id="phone" label="Phone" error={errors.phone}>
        <TextInput
          id="phone"
          type="tel"
          placeholder="+91 98765 43210"
          value={phone}
          invalid={Boolean(errors.phone)}
          onChange={(event) => setPhone(event.target.value)}
        />
      </FormField>

      <FormField id="address" label="Address" error={errors.address}>
        <textarea
          id="address"
          className={`input textarea ${errors.address ? 'input-invalid' : ''}`}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
        />
      </FormField>

      <div>
        <Button type="submit" icon={Save} loading={submitting}>Save changes</Button>
      </div>
    </form>
  );
}

export default function MyProfilePage() {
  const { user } = useAuth();
  const profile = useAsyncData(() => profileApi.get(), []);
  const [saved, setSaved] = useState(null);

  const current = saved ?? profile.data;

  let content;
  if (profile.error && !current) {
    content = <div className="card"><ErrorState message={profile.error.message} onRetry={profile.reload} /></div>;
  } else if (!current) {
    content = <div className="card"><LoadingBlock /></div>;
  } else {
    content = (
      <div className="stack">
        <div className="card">
          <div className="profile-header">
            <Avatar name={current.fullName} seed={current.id} size="lg" />
            <div>
              <h2>{current.fullName}</h2>
              <p className="page-subtitle">{current.designationTitle} · {current.departmentName}</p>
              <div style={{ marginTop: 8 }}><StatusBadge status={current.status} /></div>
            </div>
          </div>

          <hr style={{ border: 0, borderTop: '1px solid var(--color-border)', margin: '24px 0' }} />

          <dl className="details-list">
            <dt>Employee code</dt>
            <dd>{current.employeeCode}</dd>
            <dt>Work email</dt>
            <dd>{current.email}</dd>
            <dt>Role</dt>
            <dd>{user.role}</dd>
            <dt>Department</dt>
            <dd>{current.departmentName}</dd>
            <dt>Designation</dt>
            <dd>{current.designationTitle}</dd>
            <dt>Joining date</dt>
            <dd>{formatDate(current.joiningDate)}</dd>
          </dl>
          <p className="form-hint" style={{ marginTop: 16 }}>
            Your name, email, department and role are managed by HR. Ask HR if one of them needs to change.
          </p>
        </div>

        <div className="card form-card">
          <h2 className="section-title">Contact details</h2>
          <ContactForm profile={current} onSaved={setSaved} />
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="My profile" subtitle="Your details and how to reach you." />
      {content}
    </>
  );
}