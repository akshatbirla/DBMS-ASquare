export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^(\+91[\-\s]?)?[0-9]{10}$/;

export function validateEmail(email) {
  if (!email || !EMAIL_REGEX.test(email.trim())) {
    return 'Enter a valid email address';
  }
  return '';
}

export function validatePassword(password) {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  return '';
}

export function validatePhone(phone) {
  if (!phone) return '';
  if (!PHONE_REGEX.test(phone.trim())) {
    return 'Phone must be 10 digits (optional +91 prefix)';
  }
  return '';
}

export function validateDisplayName(name) {
  if (!name || name.trim().length < 3) {
    return 'Display name must be at least 3 characters';
  }
  return '';
}
