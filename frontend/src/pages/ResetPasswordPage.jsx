import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, KeyRound } from 'lucide-react';
import { authApi } from '../api/authApi';
import { fieldErrorsToMap } from '../api/client';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormField from '../components/FormField';
import PasswordInput from '../components/PasswordInput';
import { useToast } from '../context/useToast';
import { PASSWORD_HELP, validateNewPassword } from '../utils/validation';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // Read the token once, then remove it from the address bar and browser history.
  const [token] = useState(() => searchParams.get('token') ?? '');
  useEffect(() => {
    if (searchParams.has('token')) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    const passwordProblem = validateNewPassword(newPassword);
    if (passwordProblem) nextErrors.newPassword = passwordProblem;
    if (newPassword !== confirmPassword) nextErrors.confirmPassword = 'The two passwords do not match';

    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await authApi.resetPassword(token, newPassword);
      toast.success('Password updated. Please sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (error) {
      if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
      setServerError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-logo"><Building2 size={20} /></div>
          <span className="brand-text">PeopleHub</span>
        </div>

        <h1 className="auth-title">Choose a new password</h1>

        {!token ? (
          <div className="auth-form">
            <Alert type="error">This reset link is missing its token. Request a new link.</Alert>
            <Link className="link" to="/forgot-password">Request a new link</Link>
          </div>
        ) : (
          <>
            <p className="auth-subtitle">{PASSWORD_HELP}</p>
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {serverError && (
                <Alert type="error">
                  {serverError} <Link className="link" to="/forgot-password">Request a new link</Link>
                </Alert>
              )}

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

              <Button type="submit" icon={KeyRound} loading={submitting} className="btn-block">
                Update password
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}