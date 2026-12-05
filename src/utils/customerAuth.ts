/**
 * Client-side cryptographic password hashing and input validation utilities
 * for customer registration and sign-in.
 *
 * Uses Web Crypto PBKDF2-SHA-256 with a unique 16-byte random salt per account
 * and 100,000 iterations so plaintext passwords are never stored.
 */

const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTE_LENGTH = 16;
const DERIVED_BITS = 256;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePbkdf2Hex(password: string, saltBytes: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Secure Web Crypto API is unavailable in this browser context.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    DERIVED_BITS
  );
  return bytesToHex(new Uint8Array(derived));
}

export async function hashCustomerPassword(
  password: string
): Promise<{ hash: string; salt: string }> {
  const saltBytes = new Uint8Array(SALT_BYTE_LENGTH);
  globalThis.crypto.getRandomValues(saltBytes);
  const hash = await derivePbkdf2Hex(password, saltBytes);
  return { hash, salt: bytesToHex(saltBytes) };
}

export async function verifyCustomerPassword(
  password: string,
  storedHash: string,
  storedSalt: string
): Promise<boolean> {
  if (!storedHash || !storedSalt) return false;
  try {
    const saltBytes = hexToBytes(storedSalt);
    const candidateHash = await derivePbkdf2Hex(password, saltBytes);
    return constantTimeEqualHex(candidateHash, storedHash);
  } catch {
    return false;
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  barClass: string;
  textClass: string;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return { score: 0, label: 'Enter a password', barClass: 'bg-slate-200', textClass: 'text-slate-400' };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  const clamped = Math.min(4, Math.max(1, score)) as 1 | 2 | 3 | 4;
  switch (clamped) {
    case 1:
      return { score: 1, label: 'Weak', barClass: 'bg-rose-500', textClass: 'text-rose-600' };
    case 2:
      return { score: 2, label: 'Fair', barClass: 'bg-amber-500', textClass: 'text-amber-600' };
    case 3:
      return { score: 3, label: 'Strong', barClass: 'bg-[#1D4ED8]', textClass: 'text-[#1D4ED8]' };
    case 4:
      return { score: 4, label: 'Very Strong', barClass: 'bg-emerald-500', textClass: 'text-emerald-600' };
  }
}
