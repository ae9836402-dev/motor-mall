// قواعد التحقق. دوال نقية من غير شبكة.
export function checkSignup({ name, email, phone, password }) {
  if (name.trim().length < 2) return 'errName';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'errEmail';
  if (!/^\+?\d{8,15}$/.test(phone.trim())) return 'errPhone';
  if (password.length < 8) return 'errPassword';
  return null;
}

export function errorKey(error) {
  const map = {
    'auth/email-already-in-use': 'errUsed',
    'auth/invalid-credential': 'errWrong',
    'auth/invalid-email': 'errEmail',
    'auth/too-many-requests': 'errMany',
    'auth/network-request-failed': 'errNetwork',
  };
  return map[error?.code] ?? 'errUnknown';
}
