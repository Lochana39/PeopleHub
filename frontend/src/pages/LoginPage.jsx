import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Building2, LogIn } from 'lucide-react';
import { fieldErrorsToMap } from '../api/client';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormField from '../components/FormField';
import FullPageLoader from '../components/FullPageLoader';
import PasswordInput from '../components/PasswordInput';
import TextInput from '../components/TextInput';
import { useAuth } from '../context/useAuth';
import { validateEmail } from '../utils/validation';

export default function LoginPage() {
  const { login, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <FullPageLoader />;

  // Already signed in (or just signed in): go where the user was heading.
  if (isAuthenticated) {
    const destination = location.state?.from?.pathname ?? '/dashboard';
    return <Navigate to={destination} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    const emailProblem = validateEmail(email);
    if (emailProblem) nextErrors.email = emailProblem;
    if (!password) nextErrors.password = 'Password is required';

    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      // On success the page re-renders and the <Navigate> above takes over.
    } catch (error) {
      if (error.code === 'VALIDATION_FAILED') {
        setErrors(fieldErrorsToMap(error));
      }
      setServerError(error.status === 401 ? 'Invalid email or password.' : error.message);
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

        <h1 className="auth-title">Sign in</h1>
        <p className="auth-subtitle">Use your work email and password.</p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {location.state?.reason === 'expired' && (
            <Alert type="info">Your session has expired. Please sign in again.</Alert>
          )}
          {serverError && <Alert type="error">{serverError}</Alert>}

          <FormField id="email" label="Email" required error={errors.email}>
            <TextInput
              id="email"
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
              value={email}
              invalid={Boolean(errors.email)}
              onChange={(event) => setEmail(event.target.value)}
            />
          </FormField>

          <FormField id="password" label="Password" required error={errors.password}>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              value={password}
              invalid={Boolean(errors.password)}
              onChange={(event) => setPassword(event.target.value)}
            />
          </FormField>

          <Button type="submit" icon={LogIn} loading={submitting} className="btn-block">
            {submitting ? 'Signing in...' : 'Sign in'}
          </Button>

          <div className="auth-links">
            <Link className="link" to="/forgot-password">Forgot your password?</Link>
          </div>
        </form>
      </div>
    </div>
  );
}