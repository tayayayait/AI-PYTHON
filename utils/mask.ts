const NAME_LABEL_PATTERNS = [
  /이름/i,
  /성명/i,
  /성\s*\(/i,
  /given\s*name/i,
  /first\s*name/i,
  /last\s*name/i,
  /middle\s*name/i,
  /surname/i,
  /family\s*name/i,
  /name/i,
];

const EMAIL_LABEL_PATTERNS = [/이메일/i, /e-?mail/i, /email/i];
const PHONE_LABEL_PATTERNS = [/전화/i, /휴대폰/i, /mobile/i, /phone/i, /cell/i];
const ADDRESS_LABEL_PATTERNS = [/주소/i, /address/i, /zip/i, /postal/i, /우편번호/i];

const SENSITIVE_LABEL_PATTERNS = [
  /여권/i,
  /passport/i,
  /dob/i,
  /birth/i,
  /생년월일/i,
  /ssn/i,
  /social/i,
  /주민등록/i,
  /외국인등록/i,
  /resident\s*registration/i,
  /alien\s*registration/i,
  /a[-\s]?number/i,
  /uscis/i,
  /receipt\s*(no|number)/i,
  /i-?94/i,
  /sevis/i,
  /visa\s*number/i,
  /driver'?s\s*license/i,
  /license\s*no/i,
  /tax\s*id/i,
  /itin/i,
  /account/i,
  /routing/i,
  /bank/i,
  /card\s*number/i,
  ...EMAIL_LABEL_PATTERNS,
  ...PHONE_LABEL_PATTERNS,
  ...ADDRESS_LABEL_PATTERNS,
];

export const isNameLabel = (label: string) =>
  NAME_LABEL_PATTERNS.some((pattern) => pattern.test(label));

export const isSensitiveLabel = (label: string) =>
  SENSITIVE_LABEL_PATTERNS.some((pattern) => pattern.test(label));

const isEmailLabel = (label: string) => EMAIL_LABEL_PATTERNS.some((pattern) => pattern.test(label));
const isPhoneLabel = (label: string) => PHONE_LABEL_PATTERNS.some((pattern) => pattern.test(label));
const isAddressLabel = (label: string) => ADDRESS_LABEL_PATTERNS.some((pattern) => pattern.test(label));

export const maskValue = (value: string, visibleStart = 1, visibleEnd = 0) => {
  if (!value) return value;
  const trimmed = value.toString();
  if (trimmed.length <= visibleStart + visibleEnd) {
    return '*'.repeat(trimmed.length);
  }
  const maskedLength = trimmed.length - visibleStart - visibleEnd;
  return (
    trimmed.slice(0, visibleStart) +
    '*'.repeat(maskedLength) +
    trimmed.slice(trimmed.length - visibleEnd)
  );
};

export const maskName = (name: string) =>
  name
    .split(' ')
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return '';
      if (trimmed.length === 1) return '*';
      const visibleEnd = trimmed.length > 2 ? 1 : 0;
      return maskValue(trimmed, 1, visibleEnd);
    })
    .join(' ');

const maskEmail = (value: string) => {
  const [local, domain] = value.split('@');
  if (!domain) return maskValue(value, 1, 2);
  const safeLocal = local.length <= 1 ? '*' : local[0] + '*'.repeat(Math.max(1, local.length - 1));
  const domainParts = domain.split('.');
  const domainName = domainParts[0] ?? '';
  const domainTld = domainParts.slice(1).join('.') || '';
  const maskedDomain =
    domainName.length <= 1 ? '*' : domainName[0] + '*'.repeat(Math.max(1, domainName.length - 1));
  return `${safeLocal}@${maskedDomain}${domainTld ? `.${domainTld}` : ''}`;
};

const maskPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  if (digits.length <= 4) return '*'.repeat(digits.length);
  const masked = `${'*'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
  return value.replace(digits, masked);
};

export const maskSensitiveFieldValue = (label: string, value: string) => {
  if (!value) return value;
  if (isNameLabel(label)) return maskName(value);
  if (isEmailLabel(label)) return maskEmail(value);
  if (isPhoneLabel(label)) return maskPhone(value);
  if (isAddressLabel(label)) return maskValue(value, 3, 0);
  if (isSensitiveLabel(label)) return maskValue(value, 1, 2);
  return value;
};
