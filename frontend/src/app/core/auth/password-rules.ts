/**
 * Password rules shared by register, profile and reset screens. They mirror the backend:
 * - Domain/ValueObject/Password.php: 8+ characters, a letter and a number;
 * - the Symfony PasswordStrength(minScore: 1) constraint on the request schemas,
 *   which needs an estimated entropy of at least 60 bits (see `passwordEntropy`).
 */
export interface PasswordRule {
  id: string;
  label: string;
  test: (value: string) => boolean;
}

/** Port of Symfony's PasswordStrengthValidator::estimateStrength entropy (byte based, like PHP). */
export function passwordEntropy(password: string): number {
  const bytes = new TextEncoder().encode(password);
  const length = bytes.length;
  if (!length) return 0;

  const counts = new Map<number, number>();
  for (const b of bytes) counts.set(b, (counts.get(b) ?? 0) + 1);
  const chars = counts.size;

  let control = 0, digit = 0, upper = 0, lower = 0, symbol = 0, other = 0;
  for (const chr of counts.keys()) {
    if (chr < 32 || chr === 127) control = 33;
    else if (chr >= 48 && chr <= 57) digit = 10;
    else if (chr >= 65 && chr <= 90) upper = 26;
    else if (chr >= 97 && chr <= 122) lower = 26;
    else if (chr >= 128) other = 128;
    else symbol = 33;
  }

  const pool = lower + upper + digit + symbol + control + other;
  return chars * Math.log2(pool) + (length - chars) * (chars > 1 ? Math.log2(chars) : 0);
}

/** Minimum entropy accepted by the API (Symfony STRENGTH_WEAK). */
export const MIN_ENTROPY = 60;

export const PASSWORD_RULES: PasswordRule[] = [
  { id: 'length', label: '8+ characters', test: (v) => v.length >= 8 },
  { id: 'letter', label: 'A letter', test: (v) => /[A-Za-z]/.test(v) },
  { id: 'number', label: 'A number', test: (v) => /\d/.test(v) },
  { id: 'strength', label: 'Hard to guess', test: (v) => passwordEntropy(v) >= MIN_ENTROPY },
];

export const PASSWORD_HINT = 'Tip: 12+ characters, or mix uppercase letters and symbols.';

export const isStrongPassword = (value: string) => PASSWORD_RULES.every((r) => r.test(value));
