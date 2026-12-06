import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Mail } from 'lucide-react';
import { authApi } from '../api/authApi';
import { fieldErrorsToMap } from '../api/client';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormField from '../components/FormField';
import TextInput from '../components/TextInput';
import { validateEmail } from '../utils/validation';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const problem = validateEmail(email);
    setErrors(problem ? { email: problem } : {});
    setServerError('');
    if (problem) return;

    setSubmitting(true);
    try {
      const result = await authApi.forgotPassword(email.trim());
      setMessage(result.message);
    } catch (error) {
      if (error.code === 'VALIDATION_FAILED') setErrors(fieldErrorsToMap(error));
      setServerError(error.message);
    } finally {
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

        <h1 className="auth-title">Forgot your password?</h1>
        <p className="auth-subtitle">Enter your work email and we will send you a reset link.</p>

        {message ? (
          <div className="auth-form">
            <Alert type="success">{message}</Alert>
            {import.meta.env.DEV && (
              <Alert type="info">
                Development mode: no email is sent. The reset link is printed in the backend console.
              </Alert>
            )}
            <Link className="link" to="/login">Back to sign in</Link>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {serverError && <Alert type="error">{serverError}</Alert>}

            <FormField id="email" label="Email" required error={errors.email}>
              <TextInput
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                invalid={Boolean(errors.email)}
                onChange={(event) => setEmail(event.target.value)}
              />
            </FormField>

            <Button type="submit" icon={Mail} loading={submitting} className="btn-block">
              Send reset link
            </Button>
            <Link className="link" to="/login">Back to sign in</Link>
          </form>
        )}
      </div>
    </div>
  );
}