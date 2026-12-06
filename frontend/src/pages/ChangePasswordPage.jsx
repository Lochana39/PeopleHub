import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { authApi } from '../api/authApi';
import { fieldErrorsToMap } from '../api/client';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormField from '../components/FormField';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { PASSWORD_HELP, validateNewPassword } from '../utils/validation';

export default function ChangePasswordPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!currentPassword) nextErrors.currentPassword = 'Current password is required';
    const passwordProblem = validateNewPassword(newPassword);
    if (passwordProblem) nextErrors.newPassword = passwordProblem;
    if (newPassword !== confirmPassword) nextErrors.confirmPassword = 'The two passwords do not match';

    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      await refreshUser(); // the server no longer asks for a password change
      toast.success('Your password has been changed.');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
      setServerError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Change password</h1>
          <p className="page-subtitle">{PASSWORD_HELP}</p>
        </div>
      </div>

      <div className="card form-card">
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {user.mustChangePassword && (
            <Alert type="info">
              You are using a temporary password. Choose a new one to continue.
            </Alert>
          )}
          {serverError && <Alert type="error">{serverError}</Alert>}

          <FormField id="currentPassword" label="Current password" required error={errors.currentPassword}>
            <PasswordInput
              id="currentPassword"
              autoComplete="current-password"
              value={currentPassword}
              invalid={Boolean(errors.currentPassword)}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </FormField>

          <FormField id="newPassword" label="New password" required error={errors.newPassword}>
            <PasswordInput
              id="newPassword"
              autoComplete="new-password"
              value={newPassword}
              invalid={Boolean(errors.newPassword)}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </FormField>

          <FormField id="confirmPassword" label="Confirm new password" required error={errors.confirmPassword}>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              value={confirmPassword}
              invalid={Boolean(errors.confirmPassword)}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </FormField>

          <div>
            <Button type="submit" icon={KeyRound} loading={submitting}>
              Change password
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}