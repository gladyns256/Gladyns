import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { evaluatePasswordStrength, isValidEmail } from '../utils/customerAuth';
import {
  ADMIN_ALLOWED_DOMAIN,
  AdminAuthSession,
  AdminFingerprintDevice,
  AdminLoginRecord,
  BiometricSupportInfo,
  checkBiometricSupport,
  formatBiometricError,
  isAllowedAdminEmail,
  isMobileFingerprintDevice,
  logoutAllAdminDevices,
  logoutOtherAdminDevices,
  registerAdminFingerprint,
  revokeAdminFingerprint,
  updateAdminAutoLock,
  updateAdminCredentials,
  updateAdminSecurityPin,
  verifyAdminSession,
} from '../utils/adminAuth';

interface AdminSecuritySettingsPanelProps {
  session: AdminAuthSession;
  onUpdateSession: (patch: Partial<AdminAuthSession>) => void;
  onLockAdmin: (reason?: string) => void;
  onShowToast: (msg: string) => void;
}

const AUTO_LOCK_OPTIONS = [
  { minutes: 15, label: '15 min' },
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 hour' },
  { minutes: 0, label: 'Never' },
];

function formatDateLabel(ts: number | null): string {
  if (!ts) return 'Not used yet';
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recorded';
  }
}

export const AdminSecuritySettingsPanel: React.FC<AdminSecuritySettingsPanelProps> = ({
  session,
  onUpdateSession,
  onLockAdmin,
  onShowToast,
}) => {
  const [biometricInfo, setBiometricInfo] = useState<BiometricSupportInfo | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() => isMobileFingerprintDevice());
  const [deviceLabel, setDeviceLabel] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [fingerprintError, setFingerprintError] = useState<string | null>(null);
  const [iframeBlocked, setIframeBlocked] = useState(false);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  // Email & Password update form
  const [nextEmail, setNextEmail] = useState(session.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingCreds, setSavingCreds] = useState(false);
  const [credsError, setCredsError] = useState<string | null>(null);
  const [credsSuccess, setCredsSuccess] = useState<string | null>(null);

  // Auto-lock, Vault PIN & remote device session control state
  const [savingAutoLock, setSavingAutoLock] = useState(false);
  const [loggingOutOthers, setLoggingOutOthers] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [hasSecurityPin, setHasSecurityPin] = useState<boolean>(Boolean(session.hasSecurityPin));
  const [pinPassword, setPinPassword] = useState('');
  const [newVaultPin, setNewVaultPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [recentLogins, setRecentLogins] = useState<AdminLoginRecord[]>(
    () => session.recentLogins ?? []
  );

  useEffect(() => {
    let active = true;
    void verifyAdminSession(session.token).then((res) => {
      if (!active) return;
      if (res.revoked) {
        onLockAdmin('Your Admin session was signed out from another device. Please sign in again.');
        return;
      }
      if (res.recentLogins) {
        setRecentLogins(res.recentLogins);
      }
      if (typeof res.hasSecurityPin === 'boolean') {
        setHasSecurityPin(res.hasSecurityPin);
      }
    });
    return () => {
      active = false;
    };
  }, [session.token, onLockAdmin]);

  const handleSaveVaultPin = async (e: React.FormEvent, disable = false) => {
    e.preventDefault();
    setPinError(null);
    if (!pinPassword) {
      setPinError('Enter your current Admin password to confirm.');
      return;
    }
    if (!disable && !/^\d{6}$/.test(newVaultPin.trim())) {
      setPinError('Vault Security PIN must be exactly 6 digits.');
      return;
    }
    setSavingPin(true);
    try {
      const res = await updateAdminSecurityPin(session.token, {
        currentPassword: pinPassword,
        pin: disable ? undefined : newVaultPin.trim(),
        disable,
      });
      setHasSecurityPin(res.hasSecurityPin);
      setPinPassword('');
      setNewVaultPin('');
      onUpdateSession({
        hasSecurityPin: res.hasSecurityPin,
        ...(res.token ? { token: res.token } : {}),
        ...(typeof res.expiresAt === 'number' ? { expiresAt: res.expiresAt } : {}),
      });
      onShowToast(
        disable
          ? '6-Digit Vault Security PIN disabled'
          : '6-Digit Vault Security PIN enabled & other devices logged out!'
      );
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Unable to update Vault PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleLogoutOtherDevices = async () => {
    setLoggingOutOthers(true);
    try {
      const res = await logoutOtherAdminDevices(session.token);
      if (res.ok && res.token) {
        onUpdateSession({ token: res.token, expiresAt: res.expiresAt });
        onShowToast('All other devices have been logged out immediately!');
      }
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : 'Unable to log out other devices right now.'
      );
    } finally {
      setLoggingOutOthers(false);
    }
  };

  const handleLogoutEveryDevice = async () => {
    setLoggingOutAll(true);
    try {
      await logoutAllAdminDevices(session.token);
      onLockAdmin('All Admin sessions on every device were revoked. Sign in again to continue.');
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : 'Unable to revoke all sessions right now.'
      );
      setLoggingOutAll(false);
    }
  };

  useEffect(() => {
    setNextEmail(session.email);
  }, [session.email]);

  useEffect(() => {
    let active = true;
    const syncViewport = () => setIsMobile(isMobileFingerprintDevice());
    window.addEventListener('resize', syncViewport);
    void checkBiometricSupport().then((info) => {
      if (!active) return;
      setBiometricInfo(info);
      setIsMobile(info.isMobile);
      setDeviceLabel(info.suggestedDeviceLabel);
    });
    return () => {
      active = false;
      window.removeEventListener('resize', syncViewport);
    };
  }, []);

  const strength = evaluatePasswordStrength(newPassword);

  const handleEnrollFingerprint = async (e: React.FormEvent) => {
    e.preventDefault();
    setFingerprintError(null);
    setIframeBlocked(false);
    setEnrolling(true);
    try {
      const updatedList: AdminFingerprintDevice[] = await registerAdminFingerprint(
        session.token,
        deviceLabel.trim() || biometricInfo?.suggestedDeviceLabel
      );
      onUpdateSession({ fingerprints: updatedList });
      onShowToast('Fingerprint registered — you can now unlock Admin with your finger!');
    } catch (err) {
      const formatted = formatBiometricError(err);
      setFingerprintError(formatted.message);
      setIframeBlocked(formatted.iframeBlocked);
    } finally {
      setEnrolling(false);
    }
  };

  const handleRevokeFingerprint = async (id: string) => {
    setRevokingId(id);
    setFingerprintError(null);
    try {
      const res = await revokeAdminFingerprint(session.token, id);
      onUpdateSession({ fingerprints: res.fingerprints });
      setConfirmRevokeId(null);
      onShowToast('Removed enrolled fingerprint device');
    } catch (err) {
      setFingerprintError(
        err instanceof Error ? err.message : 'Unable to remove fingerprint device.'
      );
    } finally {
      setRevokingId(null);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredsError(null);
    setCredsSuccess(null);

    const cleanEmail = nextEmail.trim().toLowerCase();
    if (!isAllowedAdminEmail(cleanEmail)) {
      setCredsError(
        `Admin email MUST end with ${ADMIN_ALLOWED_DOMAIN} (for example: owner@gladyns.mom).`
      );
      return;
    }
    if (!currentPassword) {
      setCredsError('Enter your current admin password to save changes.');
      return;
    }
    if (newPassword && newPassword.length < 10) {
      setCredsError('New password must be at least 10 characters long.');
      return;
    }
    if (newPassword && newPassword !== confirmNewPassword) {
      setCredsError('New passwords do not match.');
      return;
    }

    setSavingCreds(true);
    try {
      const result = await updateAdminCredentials(session.token, {
        currentPassword,
        email: cleanEmail,
        newPassword: newPassword || undefined,
      });
      onUpdateSession({
        email: result.email,
        ...(result.token ? { token: result.token } : {}),
        ...(typeof result.expiresAt === 'number' ? { expiresAt: result.expiresAt } : {}),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setCredsSuccess(
        newPassword
          ? 'Admin email and password updated successfully.'
          : 'Admin email updated successfully.'
      );
      onShowToast('Admin login credentials updated');
    } catch (err) {
      setCredsError(err instanceof Error ? err.message : 'Could not update credentials.');
    } finally {
      setSavingCreds(false);
    }
  };

  const handleSelectAutoLock = async (minutes: number) => {
    setSavingAutoLock(true);
    try {
      const res = await updateAdminAutoLock(session.token, minutes);
      onUpdateSession({ autoLockMinutes: res.autoLockMinutes });
      onShowToast(
        minutes === 0
          ? 'Admin auto-lock disabled'
          : `Admin auto-lock set to ${minutes} minutes`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to update auto-lock setting');
    } finally {
      setSavingAutoLock(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Security Status Overview Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#EFF6FF] via-[#F8FAFF] to-white border border-blue-200/80 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_12px_32px_-20px_rgba(29,78,216,0.2)]">
        <div className="flex items-start gap-3.5">
          <span className="w-11 h-11 rounded-2xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-extrabold text-slate-900">
                Admin Access Protection Active
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 rounded-lg">
                <CheckCircle2 className="w-3 h-3" />
                <span>
                  Unlocked via {session.method === 'fingerprint' ? 'Fingerprint' : 'Email & Password'}
                </span>
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Signed in as <span className="font-bold text-slate-900">{session.email}</span>
              {isMobile && (
                <>
                  {' '}
                  · {session.fingerprints.length}{' '}
                  {session.fingerprints.length === 1 ? 'mobile fingerprint' : 'mobile fingerprints'}{' '}
                  active
                </>
              )}
              .
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={loggingOutOthers}
            onClick={() => void handleLogoutOtherDevices()}
            className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer shadow-sm"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{loggingOutOthers ? 'Logging Out...' : 'Log Out Other Devices'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onLockAdmin(
                isMobile
                  ? 'Admin Portal locked. Sign in with Email & Password or Fingerprint.'
                  : 'Admin Portal locked. Sign in with your Admin Email & Password.'
              )
            }
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock This Device</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* MOBILE-ONLY: POLISHED FINGERPRINT / BIOMETRIC UNLOCK CARD */}
        {isMobile && (
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 shadow-[0_14px_34px_-18px_rgba(29,78,216,0.18)] border border-blue-100 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-[0_10px_22px_-8px_rgba(29,78,216,0.55)]">
                <Fingerprint className="w-5 h-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    Mobile Fingerprint Unlock
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[10px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{biometricInfo?.supported ? 'Active' : 'Checking'}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Enroll your phone&apos;s Touch ID, Face ID, or Android Fingerprint for instant 1-tap admin sign-in.
                </p>
              </div>
            </div>
          </div>

          {/* Enroll New Fingerprint Form */}
          <form
            onSubmit={handleEnrollFingerprint}
            className="rounded-2xl bg-gradient-to-b from-[#EFF6FF] to-[#F8FAFF] border border-blue-100 p-4 space-y-3"
          >
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Mobile Device Label
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={deviceLabel}
                  onChange={(e) => setDeviceLabel(e.target.value)}
                  placeholder="e.g. My Android Phone or iPhone Touch ID"
                  maxLength={48}
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200/80 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={enrolling || biometricInfo?.supported === false}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-[0_12px_24px_-10px_rgba(29,78,216,0.6)] transition-all active:scale-[0.99] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <Fingerprint className={`w-4 h-4 ${enrolling ? 'animate-pulse' : ''}`} />
              <span>
                {enrolling ? 'Touch Your Phone Sensor...' : 'Add Mobile Fingerprint Now'}
              </span>
            </button>

            {biometricInfo?.isEmbeddedIframe && !fingerprintError && (
              <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                <span>Using an embedded preview? Open in a full tab for sensor access.</span>
                <a
                  href="/admin.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#1D4ED8] hover:underline shrink-0"
                >
                  <span>Full Tab</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </form>

          {fingerprintError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-700 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span className="font-medium leading-relaxed">{fingerprintError}</span>
              </div>
              {iframeBlocked && (
                <a
                  href="/admin.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-[#1D4ED8] hover:underline ml-6"
                >
                  <span>Open Admin Portal in Full Browser Tab</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Enrolled Fingerprints List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800">
                Registered Fingerprints ({session.fingerprints.length})
              </h4>
              {session.fingerprints.length > 0 && (
                <span className="text-[11px] font-semibold text-emerald-600">
                  Ready on Lock Screen
                </span>
              )}
            </div>

            {session.fingerprints.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-6 text-center space-y-1.5">
                <Fingerprint className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No fingerprints added yet</p>
                <p className="text-[11px] text-slate-500">
                  Click &ldquo;Add My Fingerprint Now&rdquo; above and touch your device sensor to enable biometric unlock.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {session.fingerprints.map((fp) => {
                  const isConfirming = confirmRevokeId === fp.id;
                  const isRemoving = revokingId === fp.id;
                  return (
                    <div
                      key={fp.id}
                      className="rounded-2xl bg-[#F8FAFF] border border-slate-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white border border-blue-100 text-[#1D4ED8] flex items-center justify-center shrink-0">
                          <Fingerprint className="w-4.5 h-4.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{fp.label}</p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            Added {formatDateLabel(fp.createdAt)} · Last used:{' '}
                            {formatDateLabel(fp.lastUsedAt)}
                          </p>
                        </div>
                      </div>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isRemoving}
                            onClick={() => void handleRevokeFingerprint(fp.id)}
                            className="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            {isRemoving ? 'Removing...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeId(null)}
                            className="h-8 px-2.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-[11px] font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRevokeId(fp.id)}
                          className="h-8 px-2.5 rounded-lg text-rose-600 hover:bg-rose-50 text-[11px] font-bold inline-flex items-center gap-1 self-end sm:self-center transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        )}

        {/* EMAIL & PASSWORD + AUTO-LOCK (Expands cleanly into 2 balanced columns on Desktop) */}
        <div
          className={
            isMobile
              ? 'lg:col-span-6 space-y-6'
              : 'lg:col-span-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
          }
        >
          {/* Email & Password Card */}
          <div
            className={`${
              isMobile ? '' : 'lg:col-span-7'
            } bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] border border-slate-100 space-y-5`}
          >
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#F4F8FF] border border-blue-100 text-[#1D4ED8] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Admin Email &amp; Password
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update the administrator email or rotate your password anytime.
                </p>
              </div>
            </div>

            {session.envOverride ? (
              <div className="rounded-2xl bg-blue-50/80 border border-blue-200/70 p-4 text-xs text-slate-700 leading-relaxed">
                <p className="font-bold text-slate-900 mb-1">
                  Managed by Server Environment Secrets
                </p>
                <p>
                  Your Admin login password is currently locked to your configured{' '}
                  <span className="font-mono font-bold text-[#1D4ED8]">ADMIN_PASSWORD</span>{' '}
                  environment secret. To change it, update the secret in your hosting settings.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveCredentials} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Admin Login Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={nextEmail}
                      onChange={(e) => setNextEmail(e.target.value)}
                      className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F4F8FF] text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Current Password (Required)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Confirm with your current password"
                      className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#F4F8FF] text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords((v) => !v)}
                      aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      New Password (Optional)
                    </label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F4F8FF] text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Confirm New Password
                    </label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F4F8FF] text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                  </div>
                </div>

                {newPassword && (
                  <div className="space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((seg) => (
                        <div
                          key={seg}
                          className={`h-1.5 rounded-full ${
                            strength.score >= seg ? strength.barClass : 'bg-slate-100'
                          }`}
                        />
                      ))}
                    </div>
                    <p className={`text-[11px] font-semibold ${strength.textClass}`}>
                      Password Strength: {strength.label}
                    </p>
                  </div>
                )}

                {credsError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-medium text-rose-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{credsError}</span>
                  </div>
                )}

                {credsSuccess && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{credsSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingCreds}
                  className="h-11 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{savingCreds ? 'Updating...' : 'Save Admin Credentials'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Auto-Lock Timeout Card */}
          <div
            className={`${
              isMobile ? '' : 'lg:col-span-5'
            } bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] border border-slate-100 space-y-4`}
          >
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#F4F8FF] border border-blue-100 text-[#1D4ED8] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Inactivity Auto-Lock
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automatically lock the Admin Portal after a period of inactivity.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {AUTO_LOCK_OPTIONS.map((opt) => {
                const active = session.autoLockMinutes === opt.minutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    disabled={savingAutoLock}
                    onClick={() => void handleSelectAutoLock(opt.minutes)}
                    className={`h-10 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1D4ED8] text-white shadow-[0_8px_18px_-8px_rgba(29,78,216,0.5)]'
                        : 'bg-[#F4F8FF] text-slate-700 hover:bg-blue-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 6-DIGIT VAULT SECURITY PIN (2ND LOCK LAYER) */}
      <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] border border-blue-100 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-2xl bg-[#0B1F4D] text-white flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  6-Digit Vault Security PIN
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                    hasSecurityPin
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                  }`}
                >
                  {hasSecurityPin ? '2nd Lock Active' : 'Recommended'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Require a secret 6-digit PIN in addition to your <strong>@gladyns.mom</strong> email
                and password. Stored hashed inside the hidden <code>private_gladyns.admin_vault</code>{' '}
                table.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={(e) => void handleSaveVaultPin(e, false)} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Current Admin Password
            </label>
            <input
              type="password"
              value={pinPassword}
              onChange={(e) => setPinPassword(e.target.value)}
              placeholder="Confirm password"
              className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200/80 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              {hasSecurityPin ? 'New 6-Digit PIN' : 'Set 6-Digit PIN'}
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newVaultPin}
              onChange={(e) => setNewVaultPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6 digits (e.g. 482910)"
              className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200/80 text-xs font-mono tracking-[0.25em] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={savingPin}
              className="flex-1 h-10 px-4 rounded-xl bg-[#0B1F4D] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {savingPin ? 'Saving...' : hasSecurityPin ? 'Update PIN' : 'Enable 6-Digit PIN'}
            </button>
            {hasSecurityPin && (
              <button
                type="button"
                disabled={savingPin}
                onClick={(e) => void handleSaveVaultPin(e, true)}
                className="h-10 px-3 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-bold cursor-pointer transition-colors"
              >
                Off
              </button>
            )}
          </div>
        </form>

        {pinError && (
          <p className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{pinError}</span>
          </p>
        )}
      </div>

      {/* REMOTE SESSION CONTROL & RECENT ADMIN SIGN-INS AUDIT */}
      <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] border border-rose-100/90 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">
                Active Devices &amp; Remote Sign-Out
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Think someone else opened your Admin? Kick every other phone, computer, and browser
                tab out instantly — only this device stays signed in.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loggingOutOthers}
              onClick={() => void handleLogoutOtherDevices()}
              className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{loggingOutOthers ? 'Revoking Others...' : 'Log Out All Other Devices'}</span>
            </button>
            <button
              type="button"
              disabled={loggingOutAll}
              onClick={() => void handleLogoutEveryDevice()}
              className="h-10 px-3.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{loggingOutAll ? 'Locking All...' : 'Lock Every Device'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Recent Admin Sign-Ins ({recentLogins.length})
          </p>
          {recentLogins.length === 0 ? (
            <div className="rounded-2xl bg-[#F8FAFF] border border-slate-100 p-4 text-xs text-slate-500">
              Your latest sign-in devices and IP addresses will appear here automatically on each
              Admin login.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 overflow-hidden">
              {recentLogins.map((item, index) => (
                <div
                  key={item.id}
                  className="px-4 py-3 bg-white hover:bg-[#F8FAFF] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        index === 0 ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {item.device}
                        {index === 0 && (
                          <span className="ml-2 text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                            Latest
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono truncate">
                        IP: {item.ip || 'unknown'} ·{' '}
                        {item.method === 'fingerprint' ? 'Fingerprint' : 'Password'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums shrink-0">
                    {formatDateLabel(item.at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
