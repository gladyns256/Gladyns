/**
 * Client-side Admin Authentication & WebAuthn Fingerprint (Passkey) helper.
 *
 * Security design:
 * - Session Bearer tokens live strictly in React / JS memory (never written to
 *   localStorage or sessionStorage).
 * - Password verification and WebAuthn cryptographic signature verification happen
 *   exclusively on the Express server (/api/admin/auth/*).
 */

export interface AdminFingerprintDevice {
  id: string;
  label: string;
  createdAt: number;
  lastUsedAt: number | null;
}

export interface AdminLoginRecord {
  id: string;
  at: number;
  ip: string;
  device: string;
  method: 'password' | 'fingerprint';
}

export const ADMIN_ALLOWED_DOMAIN = '@gladyns.mom';

export function isAllowedAdminEmail(email: string): boolean {
  return /^[^\s@]+@gladyns\.mom$/i.test((email || '').trim().toLowerCase());
}

export interface AdminAuthStatus {
  configured: boolean;
  envOverride: boolean;
  emailHint: string;
  allowedDomain?: string;
  hasSecurityPin?: boolean;
  requiresDomainMigration?: boolean;
  hasFingerprint: boolean;
  fingerprintCount: number;
  autoLockMinutes: number;
}

export interface AdminAuthSession {
  token: string;
  email: string;
  method: 'password' | 'fingerprint';
  expiresAt: number;
  autoLockMinutes: number;
  hasSecurityPin?: boolean;
  envOverride: boolean;
  fingerprints: AdminFingerprintDevice[];
  recentLogins?: AdminLoginRecord[];
}

export interface BiometricSupportInfo {
  supported: boolean;
  platformAvailable: boolean;
  isEmbeddedIframe: boolean;
  isMobile: boolean;
  mobileFingerprintReady: boolean;
  suggestedDeviceLabel: string;
}

/**
 * Returns true strictly on mobile / touch smartphone & tablet viewports so Fingerprint
 * unlock is exclusively visible and active on mobile devices.
 */
export function isMobileFingerprintDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const narrowViewport = window.innerWidth < 768;
  return mobileUa || narrowViewport || (coarsePointer && window.innerWidth < 1024);
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToUint8Array(base64url: string): Uint8Array {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLen);
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function detectSuggestedDeviceLabel(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/iPhone/i.test(ua)) return 'iPhone Touch ID / Face ID';
  if (/iPad/i.test(ua)) return 'iPad Biometric Unlock';
  if (/Android/i.test(ua)) return 'Android Fingerprint';
  return 'Mobile Fingerprint';
}

export async function checkBiometricSupport(): Promise<BiometricSupportInfo> {
  const suggestedDeviceLabel = detectSuggestedDeviceLabel();
  const isMobile = isMobileFingerprintDevice();
  let isEmbeddedIframe = false;
  try {
    isEmbeddedIframe = window.self !== window.top;
  } catch {
    isEmbeddedIframe = true;
  }

  const supported =
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials !== 'undefined';

  if (!supported) {
    return {
      supported: false,
      platformAvailable: false,
      isEmbeddedIframe,
      isMobile,
      mobileFingerprintReady: false,
      suggestedDeviceLabel,
    };
  }

  let platformAvailable = false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      platformAvailable =
        await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
  } catch {
    platformAvailable = false;
  }

  return {
    supported,
    platformAvailable,
    isEmbeddedIframe,
    isMobile,
    mobileFingerprintReady: isMobile && supported,
    suggestedDeviceLabel,
  };
}

async function parseApiJson<T>(res: Response): Promise<T> {
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    // non-JSON response
  }
  if (!res.ok) {
    const msg =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return payload as T;
}

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  const res = await fetch('/api/admin/auth/status', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  return parseApiJson<AdminAuthStatus>(res);
}

export async function bootstrapAdminAccount(
  email: string,
  password: string,
  securityPin?: string
): Promise<AdminAuthSession> {
  const res = await fetch('/api/admin/auth/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, password, securityPin }),
  });
  return parseApiJson<AdminAuthSession>(res);
}

export type AdminPasswordLoginResult =
  | (AdminAuthSession & { requiresDomainMigration?: false })
  | { requiresDomainMigration: true; message: string };

export async function loginAdminWithPassword(
  email: string,
  password: string,
  options?: { securityPin?: string; migrateEmail?: string; newSecurityPin?: string }
): Promise<AdminPasswordLoginResult> {
  const res = await fetch('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      email,
      password,
      securityPin: options?.securityPin,
      migrateEmail: options?.migrateEmail,
      newSecurityPin: options?.newSecurityPin,
    }),
  });
  return parseApiJson<AdminPasswordLoginResult>(res);
}

export async function updateAdminSecurityPin(
  token: string,
  input: { currentPassword: string; pin?: string; disable?: boolean }
): Promise<{ ok: boolean; hasSecurityPin: boolean; token?: string; expiresAt?: number }> {
  const res = await fetch('/api/admin/auth/security-pin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  return parseApiJson<{ ok: boolean; hasSecurityPin: boolean; token?: string; expiresAt?: number }>(
    res
  );
}

export async function logoutAdminSession(token: string): Promise<void> {
  try {
    await fetch('/api/admin/auth/logout', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
  } catch {
    // ignore network errors on logout
  }
}

export async function verifyAdminSession(token: string): Promise<{
  ok: boolean;
  revoked: boolean;
  hasSecurityPin?: boolean;
  recentLogins?: AdminLoginRecord[];
  fingerprints?: AdminFingerprintDevice[];
  autoLockMinutes?: number;
}> {
  try {
    const res = await fetch('/api/admin/auth/me', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
    if (res.status === 401 || res.status === 403) {
      return { ok: false, revoked: true };
    }
    if (!res.ok) {
      return { ok: false, revoked: false };
    }
    const data = (await res.json()) as {
      authenticated?: boolean;
      hasSecurityPin?: boolean;
      recentLogins?: AdminLoginRecord[];
      fingerprints?: AdminFingerprintDevice[];
      autoLockMinutes?: number;
    };
    return {
      ok: Boolean(data.authenticated),
      revoked: data.authenticated === false,
      hasSecurityPin: data.hasSecurityPin,
      recentLogins: data.recentLogins,
      fingerprints: data.fingerprints,
      autoLockMinutes: data.autoLockMinutes,
    };
  } catch {
    return { ok: false, revoked: false };
  }
}

export async function logoutOtherAdminDevices(token: string): Promise<{
  ok: boolean;
  token: string;
  expiresAt: number;
  credentialVersion: number;
  message: string;
}> {
  const res = await fetch('/api/admin/auth/logout-others', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });
  return parseApiJson<{
    ok: boolean;
    token: string;
    expiresAt: number;
    credentialVersion: number;
    message: string;
  }>(res);
}

export async function logoutAllAdminDevices(token: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const res = await fetch('/api/admin/auth/logout-all', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });
  return parseApiJson<{ ok: boolean; message: string }>(res);
}

export async function updateAdminCredentials(
  token: string,
  input: { currentPassword: string; email?: string; newPassword?: string }
): Promise<{ ok: boolean; email: string; token?: string; expiresAt?: number }> {
  const res = await fetch('/api/admin/auth/update-credentials', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  return parseApiJson<{ ok: boolean; email: string; token?: string; expiresAt?: number }>(res);
}

export async function updateAdminAutoLock(
  token: string,
  autoLockMinutes: number
): Promise<{ ok: boolean; autoLockMinutes: number }> {
  const res = await fetch('/api/admin/auth/preferences', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ autoLockMinutes }),
  });
  return parseApiJson<{ ok: boolean; autoLockMinutes: number }>(res);
}

export async function revokeAdminFingerprint(
  token: string,
  credentialId: string
): Promise<{ ok: boolean; fingerprints: AdminFingerprintDevice[] }> {
  const res = await fetch(
    `/api/admin/auth/webauthn/credentials/${encodeURIComponent(credentialId)}`,
    {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return parseApiJson<{ ok: boolean; fingerprints: AdminFingerprintDevice[] }>(res);
}

export function formatBiometricError(err: unknown): {
  message: string;
  iframeBlocked: boolean;
} {
  if (err instanceof DOMException) {
    const raw = (err.message || '').toLowerCase();
    if (
      raw.includes('publickey-credentials') ||
      raw.includes('feature is not enabled') ||
      raw.includes('permissions policy') ||
      err.name === 'SecurityError'
    ) {
      return {
        iframeBlocked: true,
        message:
          'Device fingerprint sensors are blocked inside embedded preview frames. Open the Admin Portal in a full browser tab to register or unlock with your fingerprint.',
      };
    }
    if (err.name === 'NotAllowedError') {
      return {
        iframeBlocked: false,
        message:
          'Fingerprint prompt was canceled or timed out. Place your finger on your device sensor when prompted, or sign in with Email & Password.',
      };
    }
    if (err.name === 'InvalidStateError') {
      return {
        iframeBlocked: false,
        message: 'This device fingerprint is already registered for your Admin account.',
      };
    }
  }
  if (err instanceof Error && err.message) {
    const lower = err.message.toLowerCase();
    if (lower.includes('publickey-credentials') || lower.includes('permissions policy')) {
      return {
        iframeBlocked: true,
        message:
          'Device fingerprint sensors are blocked inside embedded preview frames. Open the Admin Portal in a full browser tab to register or unlock with your fingerprint.',
      };
    }
    return { iframeBlocked: false, message: err.message };
  }
  return {
    iframeBlocked: false,
    message: 'Could not complete fingerprint verification. Please try again or use Email & Password.',
  };
}

/**
 * Enrolls the user's device Fingerprint / Touch ID / Windows Hello via WebAuthn.
 */
export async function registerAdminFingerprint(
  token: string,
  deviceName?: string
): Promise<AdminFingerprintDevice[]> {
  if (!isMobileFingerprintDevice()) {
    throw new Error('Fingerprint enrollment is only available on mobile devices.');
  }
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) {
    throw new Error('This mobile browser does not support WebAuthn fingerprint authentication.');
  }

  const optionsRes = await fetch('/api/admin/auth/webauthn/register/options', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({}),
  });

  const optionsData = await parseApiJson<{
    challengeId: string;
    publicKey: {
      challenge: string;
      rp: { name: string; id: string };
      user: { id: string; name: string; displayName: string };
      pubKeyCredParams: PublicKeyCredentialParameters[];
      excludeCredentials: { id: string; type: 'public-key'; transports?: AuthenticatorTransport[] }[];
      authenticatorSelection: AuthenticatorSelectionCriteria;
      timeout: number;
      attestation: AttestationConveyancePreference;
    };
  }>(optionsRes);

  const publicKeyOptions: PublicKeyCredentialCreationOptions = {
    challenge: base64UrlToUint8Array(optionsData.publicKey.challenge) as BufferSource,
    rp: optionsData.publicKey.rp,
    user: {
      id: base64UrlToUint8Array(optionsData.publicKey.user.id) as BufferSource,
      name: optionsData.publicKey.user.name,
      displayName: optionsData.publicKey.user.displayName,
    },
    pubKeyCredParams: optionsData.publicKey.pubKeyCredParams,
    excludeCredentials: (optionsData.publicKey.excludeCredentials || []).map((cred) => ({
      id: base64UrlToUint8Array(cred.id) as BufferSource,
      type: 'public-key' as const,
      transports: cred.transports,
    })),
    authenticatorSelection: optionsData.publicKey.authenticatorSelection,
    timeout: optionsData.publicKey.timeout,
    attestation: optionsData.publicKey.attestation,
  };

  const credential = (await navigator.credentials.create({
    publicKey: publicKeyOptions,
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error('No fingerprint credential was returned by your device.');
  }

  const attestationResponse = credential.response as AuthenticatorAttestationResponse;
  if (typeof attestationResponse.getPublicKey !== 'function') {
    throw new Error(
      'Your browser version does not expose WebAuthn SPKI public keys. Please use a modern Chrome, Safari, Edge, or Firefox browser.'
    );
  }

  const spkiKeyBuffer = attestationResponse.getPublicKey();
  const algorithm =
    typeof attestationResponse.getPublicKeyAlgorithm === 'function'
      ? attestationResponse.getPublicKeyAlgorithm()
      : -7;

  if (!spkiKeyBuffer) {
    throw new Error('Could not extract biometric public key from your device.');
  }

  const transports =
    typeof attestationResponse.getTransports === 'function'
      ? attestationResponse.getTransports()
      : ['internal'];

  const verifyRes = await fetch('/api/admin/auth/webauthn/register/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      challengeId: optionsData.challengeId,
      credentialId: bufferToBase64Url(credential.rawId),
      publicKeySpki: bufferToBase64Url(spkiKeyBuffer),
      publicKeyAlgorithm: algorithm,
      clientDataJSON: bufferToBase64Url(attestationResponse.clientDataJSON),
      deviceName: (deviceName || detectSuggestedDeviceLabel()).trim(),
      transports,
    }),
  });

  const verified = await parseApiJson<{
    ok: boolean;
    fingerprints: AdminFingerprintDevice[];
  }>(verifyRes);

  return verified.fingerprints;
}

/**
 * Unlocks the Admin Portal using a previously registered Fingerprint / Touch ID / Windows Hello.
 */
export async function loginAdminWithFingerprint(): Promise<AdminAuthSession> {
  if (!isMobileFingerprintDevice()) {
    throw new Error('Fingerprint unlock is only available on mobile devices.');
  }
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) {
    throw new Error('This mobile browser does not support WebAuthn fingerprint unlock.');
  }

  const optionsRes = await fetch('/api/admin/auth/webauthn/login/options', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({}),
  });

  const optionsData = await parseApiJson<{
    challengeId: string;
    publicKey: {
      challenge: string;
      rpId: string;
      allowCredentials: { id: string; type: 'public-key'; transports?: AuthenticatorTransport[] }[];
      userVerification: UserVerificationRequirement;
      timeout: number;
    };
  }>(optionsRes);

  const requestOptions: PublicKeyCredentialRequestOptions = {
    challenge: base64UrlToUint8Array(optionsData.publicKey.challenge) as BufferSource,
    rpId: optionsData.publicKey.rpId,
    allowCredentials: (optionsData.publicKey.allowCredentials || []).map((cred) => ({
      id: base64UrlToUint8Array(cred.id) as BufferSource,
      type: 'public-key' as const,
      transports: cred.transports,
    })),
    userVerification: optionsData.publicKey.userVerification,
    timeout: optionsData.publicKey.timeout,
  };

  const assertion = (await navigator.credentials.get({
    publicKey: requestOptions,
  })) as PublicKeyCredential | null;

  if (!assertion) {
    throw new Error('Fingerprint unlock was canceled.');
  }

  const assertionResponse = assertion.response as AuthenticatorAssertionResponse;

  const verifyRes = await fetch('/api/admin/auth/webauthn/login/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      challengeId: optionsData.challengeId,
      credentialId: bufferToBase64Url(assertion.rawId),
      authenticatorData: bufferToBase64Url(assertionResponse.authenticatorData),
      clientDataJSON: bufferToBase64Url(assertionResponse.clientDataJSON),
      signature: bufferToBase64Url(assertionResponse.signature),
    }),
  });

  return parseApiJson<AdminAuthSession>(verifyRes);
}
