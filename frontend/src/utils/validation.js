const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{10,72}$/;
export const PASSWORD_HELP = 'Use 10 to 72 characters with at least one letter and one digit.';
export const EMPLOYEE_CODE_PATTERN = /^[A-Za-z0-9-]{3,20}$/;
export const PHONE_PATTERN = /^[+]?[0-9 -]{7,20}$/;

export function validateEmail(value) {
  if (!value.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(value.trim())) return 'Enter a valid email address';
  return '';
}

export function validateNewPassword(value) {
  if (!value) return 'New password is required';
  if (!PASSWORD_PATTERN.test(value)) return PASSWORD_HELP;
  return '';
}