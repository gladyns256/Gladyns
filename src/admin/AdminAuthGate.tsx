import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { evaluatePasswordStrength, isValidEmail } from '../utils/customerAuth';
import {
  AdminAuthSession,
  AdminAuthStatus,
  BiometricSupportInfo,
  bootstrapAdminAccount,
  checkBiometricSupport,
  fetchAdminAuthStatus,
  formatBiometricError,
  isMobileFingerprintDevice,
  loginAdminWithFingerprint,
  loginAdminWithPassword,
  registerAdminFingerprint,
} from '../utils/adminAuth';
import { LanguageToggle } from '../utils/i18n';
import { PwaInstallButton } from '../components/PwaInstallPrompt';
import { getStorefrontBaseUrl } from '../utils/urlRouting';

interface AdminAuthGateProps {
  storeName: string;
  lockReason?: string | null;
  onAuthenticated: (session: AdminAuthSession) => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  storeName,
  lockReason,
  onAuthenticated,
}) => {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [biometricInfo, setBiometricInfo] = useState<BiometricSupportInfo | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() => isMobileFingerprintDevice());
  const [unlockSuccess, setUnlockSuccess] = useState(false);

  // Sign-in method selector: 'password' | 'fingerprint' (fingerprint strictly on mobile)
  const [authTab, setAuthTab] = useState<'password' | 'fingerprint'>('password');

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [securityPin, setSecurityPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [iframeBlocked, setIframeBlocked] = useState(false);

  // One-time legacy email -> Vault domain migration step
  const [migrationStep, setMigrationStep] = useState(false);
  const [migrateEmail, setMigrateEmail] = useState('');
  const [migratePin, setMigratePin] = useState('');

  // First-run setup state
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupPin, setSetupPin] = useState('');
  const [showSetupPassword, setShowSetupPassword] = useState(false);
  const [setupWantFingerprint, setSetupWantFingerprint] = useState(true);

  // Optional step 2 right after first-run setup: enroll fingerprint before entering dashboard
  const [pendingSession, setPendingSession] = useState<AdminAuthSession | null>(null);
  const [enrollDeviceLabel, setEnrollDeviceLabel] = useState('');
  const [enrollSuccess, setEnrollSuccess] = useState(false);

  const loadInitialState = async () => {
    setLoadingStatus(true);
    setStatusError(null);
    try {
      const [authStatus, bio] = await Promise.all([
        fetchAdminAuthStatus(),
        checkBiometricSupport(),
      ]);
      setStatus(authStatus);
      setBiometricInfo(bio);
      setIsMobile(bio.isMobile);
      setEnrollDeviceLabel(bio.suggestedDeviceLabel);
      setSetupWantFingerprint(bio.mobileFingerprintReady);
      if (bio.isMobile && authStatus.configured && authStatus.hasFingerprint && bio.supported) {
        setAuthTab('fingerprint');
      } else {
        setAuthTab('password');
      }
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Unable to reach Admin security server.'
      );
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void loadInitialState();
  }, []);

  useEffect(() => {
    const syncViewport = () => {
      const mobile = isMobileFingerprintDevice();
      setIsMobile(mobile);
      if (!mobile) {
        setAuthTab('password');
      }
    };
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  const showMobileFingerprint = isMobile;

  const setupStrength = evaluatePasswordStrength(setupPassword);

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIframeBlocked(false);

    const cleanEmail = setupEmail.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setErrorMsg('Please enter a valid authorized admin email address.');
      return;
    }
    if (setupPassword.length < 10) {
      setErrorMsg('Choose a strong password with at least 10 characters.');
      return;
    }
    if (setupPassword !== setupConfirm) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (setupPin.trim() && !/^\d{4,6}$/.test(setupPin.trim())) {
      setErrorMsg('Confirmation PIN must be 4 to 6 digits (or leave blank).');
      return;
    }

    setBusy(true);
    try {
      const session = await bootstrapAdminAccount(
        cleanEmail,
        setupPassword,
        setupPin.trim() || undefined
      );
      setSetupPassword('');
      setSetupConfirm('');
      if (showMobileFingerprint && setupWantFingerprint && biometricInfo?.supported) {
        setPendingSession(session);
      } else {
        onAuthenticated(session);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save admin credentials.');
    } finally {
      setBusy(false);
    }
  };

  const handleEnrollDuringSetup = async () => {
    if (!pendingSession) return;
    setErrorMsg(null);
    setIframeBlocked(false);
    setBusy(true);
    try {
      const updatedFingerprints = await registerAdminFingerprint(
        pendingSession.token,
        enrollDeviceLabel || biometricInfo?.suggestedDeviceLabel
      );
      setEnrollSuccess(true);
      const nextSession: AdminAuthSession = {
        ...pendingSession,
        fingerprints: updatedFingerprints,
      };
      window.setTimeout(() => {
        onAuthenticated(nextSession);
      }, 650);
    } catch (err) {
      const formatted = formatBiometricError(err);
      setErrorMsg(formatted.message);
      setIframeBlocked(formatted.iframeBlocked);
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIframeBlocked(false);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg('Please enter your admin email and password.');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setErrorMsg('Invalid admin credentials.');
      return;
    }
    if (status?.hasSecurityPin && !/^\d{4,6}$/.test(securityPin.trim())) {
      setErrorMsg('Please enter your Admin Vault Confirmation PIN.');
      return;
    }
    if (migrationStep) {
      if (!isValidEmail(migrateEmail.trim().toLowerCase())) {
        setErrorMsg('Please enter a valid authorized admin email address.');
        return;
      }
      if (migratePin.trim() && !/^\d{4,6}$/.test(migratePin.trim())) {
        setErrorMsg('Confirmation PIN must be 4 to 6 digits (or leave blank).');
        return;
      }
    }

    setBusy(true);
    try {
      const result = await loginAdminWithPassword(cleanEmail, password, {
        securityPin: securityPin.trim() || undefined,
        migrateEmail: migrationStep ? migrateEmail.trim().toLowerCase() : undefined,
        newSecurityPin: migrationStep && migratePin.trim() ? migratePin.trim() : undefined,
      });
      if ('requiresDomainMigration' in result && result.requiresDomainMigration) {
        setMigrationStep(true);
        setErrorMsg(null);
        return;
      }
      setPassword('');
      setSecurityPin('');
      onAuthenticated(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid admin credentials.');
    } finally {
      setBusy(false);
    }
  };

  const handleFingerprintLogin = async () => {
    if (!showMobileFingerprint) return;
    setErrorMsg(null);
    setIframeBlocked(false);
    setBusy(true);
    try {
      navigator.vibrate?.(30);
      const session = await loginAdminWithFingerprint();
      setUnlockSuccess(true);
      navigator.vibrate?.([25, 40, 25]);
      window.setTimeout(() => {
        onAuthenticated(session);
      }, 450);
    } catch (err) {
      const formatted = formatBiometricError(err);
      setErrorMsg(formatted.message);
      setIframeBlocked(formatted.iframeBlocked);
    } finally {
      setBusy(false);
    }
  };

  const inputBaseClass =
    'w-full h-12 px-4 rounded-xl bg-[#F8FAFF] border border-slate-200/90 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-4 focus:ring-[#1D4ED8]/10 transition-all';

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#F4F8FF] via-white to-white flex flex-col">
      {/* Top Minimal Navigation Bar */}
      <header className="w-full max-w-5xl mx-auto px-5 py-5 flex items-center justify-between gap-4">
        <a
          href={getStorefrontBaseUrl()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1D4ED8] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Storefront</span>
        </a>
        <LanguageToggle />
      </header>

      {/* Main Centered Auth Stage */}
      <main className="flex-1 flex flex-col justify-center px-4 pb-14 pt-2">
        <div className="w-full max-w-[440px] mx-auto">
          {/* Brand Emblem & Heading */}
          <div className="text-center mb-7">
            <div className="w-12 h-12 rounded-2xl bg-[#1D4ED8] text-white flex items-center justify-center mx-auto mb-4 shadow-[0_14px_30px_-10px_rgba(29,78,216,0.55)]">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#1D4ED8]">
              {storeName} · Admin
            </p>
            <h1 className="font-display text-2xl sm:text-[27px] font-extrabold text-slate-900 tracking-tight mt-1.5">
              {pendingSession
                ? 'Add Fingerprint Unlock'
                : status && !status.configured
                  ? 'Set Up Admin Security'
                  : 'Admin Sign In'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
              {pendingSession
                ? 'Enroll your mobile fingerprint now so you can unlock the Admin Portal with a single touch.'
                : status && !status.configured
                  ? 'Create your admin email and password to protect orders, pricing, and store settings.'
                  : showMobileFingerprint
                    ? 'Unlock your operations console with Email & Password or your mobile Fingerprint.'
                    : 'Sign in with your Admin Email & Password to access your operations console.'}
            </p>
          </div>

          {/* Lock Notice Banner */}
          {lockReason && !pendingSession && (
            <div className="mb-4 rounded-2xl bg-blue-50/90 border border-blue-200/80 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700">
              <Lock className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <span className="font-medium">{lockReason}</span>
            </div>
          )}

          {/* Main Elevated White Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.14)] p-6 sm:p-7">
            {loadingStatus ? (
              <div className="space-y-4 py-4">
                <div className="h-11 rounded-xl skeleton-shimmer" />
                <div className="h-12 rounded-xl skeleton-shimmer skeleton-delay-1" />
                <div className="h-12 rounded-xl skeleton-shimmer skeleton-delay-2" />
                <div className="h-12 rounded-xl skeleton-shimmer skeleton-delay-3" />
              </div>
            ) : statusError ? (
              <div className="text-center py-4 space-y-4">
                <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900">Connection Error</p>
                  <p className="text-xs text-slate-500">{statusError}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadInitialState()}
                  className="h-11 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Retry Connection
                </button>
              </div>
            ) : pendingSession ? (
              /* STEP 2 OF FIRST-RUN SETUP: ENROLL FINGERPRINT */
              <div className="space-y-5">
                <div className="rounded-2xl bg-[#F4F8FF] border border-blue-100 p-5 text-center space-y-3">
                  <div
                    className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center transition-all ${
                      enrollSuccess
                        ? 'bg-emerald-500 text-white shadow-[0_12px_28px_-8px_rgba(16,185,129,0.55)]'
                        : 'bg-white text-[#1D4ED8] border-2 border-[#1D4ED8]/25 shadow-[0_10px_28px_-10px_rgba(29,78,216,0.35)]'
                    }`}
                  >
                    {enrollSuccess ? (
                      <CheckCircle2 className="w-8 h-8" />
                    ) : (
                      <Fingerprint className={`w-8 h-8 ${busy ? 'animate-pulse' : ''}`} />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">
                      {enrollSuccess
                        ? 'Fingerprint Registered!'
                        : 'Place Your Finger on the Sensor'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {enrollSuccess
                        ? 'Opening your Admin Portal now...'
                        : 'Works with Phone Fingerprint, Touch ID, Face ID, and Windows Hello.'}
                    </p>
                  </div>
                </div>

                {!enrollSuccess && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Device Label
                      </label>
                      <div className="relative">
                        <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={enrollDeviceLabel}
                          onChange={(e) => setEnrollDeviceLabel(e.target.value)}
                          placeholder="e.g. My Phone Fingerprint or MacBook Touch ID"
                          maxLength={48}
                          className={`${inputBaseClass} pl-10`}
                        />
                      </div>
                    </div>

                    {errorMsg && (
                      <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-700 space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                          <span className="font-medium leading-relaxed">{errorMsg}</span>
                        </div>
                        {iframeBlocked && (
                          <a
                            href="/admin.html"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-bold text-[#1D4ED8] hover:underline ml-6"
                          >
                            <span>Open Admin Portal in Full Tab</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}

                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleEnrollDuringSetup()}
                        className="w-full h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_12px_26px_-10px_rgba(29,78,216,0.6)] transition-all cursor-pointer"
                      >
                        <Fingerprint className="w-4.5 h-4.5" />
                        <span>{busy ? 'Waiting for Sensor...' : 'Register My Fingerprint'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onAuthenticated(pendingSession)}
                        className="w-full h-11 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                      >
                        Skip for Now — Open Admin Dashboard
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : status && !status.configured ? (
              /* FIRST-RUN ADMIN SETUP / CLAIM FORM */
              <form onSubmit={handleBootstrapSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Admin Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      autoComplete="username"
                      value={setupEmail}
                      onChange={(e) => setSetupEmail(e.target.value)}
                      placeholder="Enter authorized admin email"
                      className={`${inputBaseClass} pl-10`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Create Admin Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showSetupPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className={`${inputBaseClass} pl-10 pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSetupPassword((v) => !v)}
                      aria-label={showSetupPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    >
                      {showSetupPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {setupPassword && (
                    <div className="mt-2 space-y-1">
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((seg) => (
                          <div
                            key={seg}
                            className={`h-1.5 rounded-full transition-colors ${
                              setupStrength.score >= seg ? setupStrength.barClass : 'bg-slate-100'
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-[11px] font-semibold ${setupStrength.textClass}`}>
                        Strength: {setupStrength.label}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Confirm Admin Password
                  </label>
                  <input
                    type={showSetupPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    placeholder="Re-enter your password"
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Vault Confirmation PIN (4–6 digits)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={setupPin}
                      onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="4 to 6 digit confirmation PIN"
                      className={`${inputBaseClass} pl-10 font-mono tracking-[0.28em]`}
                    />
                  </div>
                </div>

                {/* Optional Mobile-Only Fingerprint Step Toggle */}
                {showMobileFingerprint && (
                  <label className="flex items-start gap-3 rounded-2xl bg-gradient-to-br from-[#EFF6FF] to-[#F8FAFF] border border-blue-200/80 p-3.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={setupWantFingerprint}
                      onChange={(e) => setSetupWantFingerprint(e.target.checked)}
                      disabled={!biometricInfo?.supported}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Fingerprint className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        <span>Enable Mobile Fingerprint Unlock next</span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        {biometricInfo?.supported
                          ? 'Enroll your phone fingerprint right after saving your password for instant one-touch sign-in.'
                          : 'Biometric sensor is unavailable in this mobile browser.'}
                      </p>
                    </div>
                  </label>
                )}

                {errorMsg && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-medium text-rose-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_12px_26px_-10px_rgba(29,78,216,0.55)] transition-all cursor-pointer"
                >
                  <span>{busy ? 'Securing Admin Portal...' : 'Save Security & Continue'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              /* STANDARD ADMIN SIGN-IN (Email & Password on Desktop; Email & Password + Polished Fingerprint on Mobile) */
              <div className="space-y-5">
                {/* Method Chooser Segmented Control — Mobile Only */}
                {showMobileFingerprint && (
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F4F8FF] border border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('password');
                        setErrorMsg(null);
                        setIframeBlocked(false);
                      }}
                      className={`h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        authTab === 'password'
                          ? 'bg-white text-[#1D4ED8] shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Email &amp; Password</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('fingerprint');
                        setErrorMsg(null);
                        setIframeBlocked(false);
                      }}
                      className={`h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        authTab === 'fingerprint'
                          ? 'bg-white text-[#1D4ED8] shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Fingerprint className="w-3.5 h-3.5" />
                      <span>Fingerprint</span>
                      {status?.hasFingerprint && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      )}
                    </button>
                  </div>
                )}

                {!showMobileFingerprint || authTab === 'password' ? (
                  <form onSubmit={handlePasswordLogin} className="space-y-4">
                    {/* Private Vault Notice */}
                    <div className="rounded-xl bg-[#0B1F4D] text-white px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Private Vault Lock</span>
                      </span>
                      <span className="font-mono font-bold text-blue-200">
                        Restricted Access
                      </span>
                    </div>

                    {migrationStep ? (
                      <div className="space-y-3.5 rounded-2xl bg-amber-50 border border-amber-200 p-4">
                        <div>
                          <p className="text-xs font-extrabold text-amber-950">
                            Upgrade Your Owner Admin Login
                          </p>
                          <p className="text-[11px] text-amber-900 mt-1 leading-relaxed">
                            Your current password is verified. Set your permanent authorized owner
                            email below to lock your Admin Vault.
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            New Authorized Admin Email
                          </label>
                          <input
                            type="email"
                            required
                            value={migrateEmail}
                            onChange={(e) => setMigrateEmail(e.target.value)}
                            placeholder="Enter authorized admin email"
                            className={`${inputBaseClass}`}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            Vault Confirmation PIN (4–6 digits)
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={6}
                            value={migratePin}
                            onChange={(e) => setMigratePin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="4 to 6 digit PIN"
                            className={`${inputBaseClass} font-mono tracking-[0.25em]`}
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Authorized Admin Email
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="email"
                              required
                              autoComplete="username"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="Enter your admin email"
                              className={`${inputBaseClass} pl-10`}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Vault Password
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              autoComplete="current-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Enter your admin password"
                              className={`${inputBaseClass} pl-10 pr-11`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {status?.hasSecurityPin && (
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              Vault Confirmation PIN
                            </label>
                            <div className="relative">
                              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="password"
                                inputMode="numeric"
                                required
                                maxLength={6}
                                value={securityPin}
                                onChange={(e) =>
                                  setSecurityPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                                }
                                placeholder="••••"
                                className={`${inputBaseClass} pl-10 font-mono tracking-[0.35em] text-base`}
                              />
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {errorMsg && (
                      <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-medium text-rose-700">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full h-12 rounded-xl bg-[#0B1F4D] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_12px_26px_-10px_rgba(11,31,77,0.55)] transition-all cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        {busy
                          ? 'Verifying Vault...'
                          : migrationStep
                            ? 'Lock Admin Vault & Sign In'
                            : 'Unlock Admin Vault'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {showMobileFingerprint && status?.hasFingerprint && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('fingerprint');
                          setErrorMsg(null);
                        }}
                        className="w-full h-11 rounded-xl border border-blue-200 bg-[#F4F8FF] hover:bg-blue-50 text-[#1D4ED8] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Fingerprint className="w-4 h-4" />
                        <span>Unlock Instantly with Fingerprint</span>
                      </button>
                    )}
                  </form>
                ) : (
                  /* POLISHED MOBILE FINGERPRINT UNLOCK TAB */
                  <div className="space-y-4">
                    {status?.hasFingerprint ? (
                      <>
                        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#EFF6FF] via-[#F8FAFF] to-white border border-blue-200/75 px-5 py-8 text-center space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-blue-100 shadow-2xs text-[10.5px] font-bold text-[#1D4ED8]">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>
                              {biometricInfo?.suggestedDeviceLabel || 'Mobile Biometric Sensor'} Active
                            </span>
                          </div>

                          <div className="relative flex items-center justify-center py-2">
                            {busy && !unlockSuccess && (
                              <span
                                aria-hidden="true"
                                className="absolute w-28 h-28 rounded-full bg-[#1D4ED8]/15 animate-ping"
                              />
                            )}
                            <span
                              aria-hidden="true"
                              className={`absolute w-28 h-28 rounded-full border transition-all duration-300 ${
                                unlockSuccess
                                  ? 'border-emerald-400/40 scale-105'
                                  : busy
                                    ? 'border-[#1D4ED8]/35 scale-105'
                                    : 'border-[#1D4ED8]/15'
                              }`}
                            />
                            <button
                              type="button"
                              disabled={busy || unlockSuccess}
                              onClick={() => void handleFingerprintLogin()}
                              aria-label="Unlock admin with fingerprint"
                              className={`group relative w-22 h-22 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer disabled:opacity-80 ${
                                unlockSuccess
                                  ? 'bg-emerald-500 text-white shadow-[0_18px_36px_-10px_rgba(16,185,129,0.65)]'
                                  : 'bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white shadow-[0_18px_38px_-10px_rgba(29,78,216,0.65)] ring-4 ring-white'
                              }`}
                            >
                              {unlockSuccess ? (
                                <CheckCircle2 className="w-10 h-10" />
                              ) : (
                                <Fingerprint
                                  className={`w-10 h-10 transition-transform group-hover:scale-105 ${
                                    busy ? 'animate-pulse' : ''
                                  }`}
                                />
                              )}
                            </button>
                          </div>

                          <div className="space-y-1">
                            <p className="font-display text-base font-extrabold text-slate-900">
                              {unlockSuccess
                                ? 'Fingerprint Verified!'
                                : busy
                                  ? 'Touch Your Phone Sensor...'
                                  : 'Tap Sensor to Unlock Admin'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {unlockSuccess
                                ? 'Opening your operations dashboard now...'
                                : `${status.fingerprintCount} ${
                                    status.fingerprintCount === 1
                                      ? 'mobile fingerprint'
                                      : 'mobile fingerprints'
                                  } active · Hardware encrypted`}
                            </p>
                          </div>
                        </div>

                        {errorMsg && (
                          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-700 space-y-2">
                            <div className="flex items-start gap-2">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                              <span className="font-medium leading-relaxed">{errorMsg}</span>
                            </div>
                            {iframeBlocked && (
                              <a
                                href="/admin.html"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 font-bold text-[#1D4ED8] hover:underline ml-6"
                              >
                                <span>Open Admin Portal in Full Tab</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={busy || unlockSuccess}
                          onClick={() => void handleFingerprintLogin()}
                          className="w-full h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_14px_28px_-10px_rgba(29,78,216,0.6)] transition-all active:scale-[0.99] cursor-pointer"
                        >
                          <Fingerprint className="w-4.5 h-4.5" />
                          <span>
                            {unlockSuccess
                              ? 'Unlocked!'
                              : busy
                                ? 'Waiting for Sensor...'
                                : 'Unlock with Fingerprint'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setAuthTab('password');
                            setErrorMsg(null);
                          }}
                          className="w-full text-center text-xs font-semibold text-slate-500 hover:text-[#1D4ED8] transition-colors cursor-pointer py-1"
                        >
                          Use Email &amp; Password instead
                        </button>
                      </>
                    ) : (
                      <div className="rounded-3xl bg-gradient-to-b from-[#EFF6FF] to-white border border-blue-200/70 p-6 text-center space-y-4">
                        <div className="w-16 h-16 rounded-full bg-white border-2 border-[#1D4ED8]/20 text-[#1D4ED8] mx-auto flex items-center justify-center shadow-[0_12px_26px_-10px_rgba(29,78,216,0.35)]">
                          <Fingerprint className="w-8 h-8" />
                        </div>
                        <div className="space-y-1">
                          <p className="font-display text-sm font-extrabold text-slate-900">
                            Activate Mobile Fingerprint
                          </p>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Sign in once with your Email &amp; Password on this phone, then open{' '}
                            <span className="font-bold text-slate-700">
                              Settings → Admin Security
                            </span>{' '}
                            to register your fingerprint for 1-tap login.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAuthTab('password')}
                          className="h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Sign In with Email &amp; Password</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Standalone Admin PWA Install CTA */}
          <div className="mt-4 flex flex-col items-center gap-1.5">
            <PwaInstallButton variant="admin" layout="pill" />
          </div>

          {/* Quiet Footer Note */}
          <p className="text-center text-[11px] text-slate-400 mt-4">
            {showMobileFingerprint
              ? 'Protected with server-verified encryption & mobile hardware biometric keys.'
              : 'Protected with server-verified scrypt encryption & session auto-lock.'}
          </p>
        </div>
      </main>
    </div>
  );
};
