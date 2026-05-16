const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (value) => emailPattern.test(String(value || '').trim());

export const isValidDateInput = (value) => {
  if (!value) {
    return true;
  }

  const date = new Date(value);
  return !Number.isNaN(date.getTime());
};

export const isPdfFile = (file) => {
  if (!file) {
    return false;
  }

  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
};

export const validateName = (value) => {
  if (!value || !value.trim()) {
    return 'Name is required';
  }

  if (value.trim().length < 2) {
    return 'Name must be at least 2 characters';
  }

  return '';
};

export const validatePassword = (value, { required = true } = {}) => {
  if (!value || !value.trim()) {
    return required ? 'Password is required' : '';
  }

  if (value.trim().length < 6) {
    return 'Password must be at least 6 characters';
  }

  return '';
};
