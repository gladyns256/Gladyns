import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  ShoppingBag,
} from 'lucide-react';
import { CustomerAccount, SiteSettings } from '../types/marketplace';
import {
  evaluatePasswordStrength,
  hashCustomerPassword,
  isValidEmail,
  isValidPhone,
  verifyCustomerPassword,
} from '../utils/customerAuth';

interface CustomerAuthPagesProps {
  mode: 'login' | 'register';
  customers: CustomerAccount[];
  siteSettings?: SiteSettings;
  checkoutRedirect?: boolean;
  cartCount?: number;
  googleBusy?: boolean;
  googleError?: string | null;
  onStartGoogleAuth?: (mode: 'login' | 'register') => void;
  onClearGoogleError?: () => void;
  onSwitchMode: (mode: 'login' | 'register') => void;
  onLoginSuccess: (customerId: string) => void;
  onSetLegacyPasswordAndLogin: (
    customerId: string,
    passwordHash: string,
    passwordSalt: string
  ) => void;
  onRegisterSuccess: (input: {
    fullName: string;
    email: string;
    phone: string;
    passwordHash: string;
    passwordSalt: string;
  }) => void;
  onBackHome: () => void;
  onOpenTerms: () => void;
}

export const CustomerAuthPages: React.FC<CustomerAuthPagesProps> = ({
  mode,
  customers,
  siteSettings,
  checkoutRedirect = false,
  cartCount = 0,
  googleBusy = false,
  googleError = null,
  onStartGoogleAuth,
  onClearGoogleError,
  onSwitchMode,
  onLoginSuccess,
  onSetLegacyPasswordAndLogin,
  onRegisterSuccess,
  onBackHome,
  onOpenTerms,
}) => {
  const storeName =
    (siteSettings?.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const brandInitial = storeName.charAt(0).toUpperCase() || 'G';

  // Login Form State
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  // Legacy Account One-Time Password Setup State
  const [legacyAccount, setLegacyAccount] = useState<CustomerAccount | null>(null);
  const [legacyNewPassword, setLegacyNewPassword] = useState('');
  const [legacyConfirmPassword, setLegacyConfirmPassword] = useState('');

  // Register Form State
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [regError, setRegError] = useState<string | null>(null);
  const [regBusy, setRegBusy] = useState(false);

  useEffect(() => {
    setLoginError(null);
    setRegError(null);
    setLegacyAccount(null);
    setLegacyNewPassword('');
    setLegacyConfirmPassword('');
  }, [mode]);

  const regStrength = evaluatePasswordStrength(regPassword);
  const legacyStrength = evaluatePasswordStrength(legacyNewPassword);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const identifier = loginIdentifier.trim();
    if (!identifier) {
      setLoginError('Please enter your email address or Customer ID.');
      return;
    }

    const matched = customers.find(
      (c) =>
        c.email.toLowerCase() === identifier.toLowerCase() ||
        c.id.toLowerCase() === identifier.toLowerCase()
    );

    if (!matched) {
      setLoginError('No account found with that email or Customer ID.');
      return;
    }

    if (!matched.passwordHash || !matched.passwordSalt) {
      if (matched.googleId || matched.authProvider === 'google') {
        setLoginError(
          'This account uses Google Sign-In. Click "Continue with Google" above to sign in.'
        );
        return;
      }
      setLegacyAccount(matched);
      setLoginError(null);
      return;
    }

    if (!loginPassword) {
      setLoginError('Please enter your password.');
      return;
    }

    setLoginBusy(true);
    try {
      const ok = await verifyCustomerPassword(
        loginPassword,
        matched.passwordHash,
        matched.passwordSalt
      );
      if (!ok) {
        setLoginError('Incorrect password. Please try again.');
        return;
      }
      setLoginPassword('');
      onLoginSuccess(matched.id);
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLegacySetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!legacyAccount) return;
    setLoginError(null);

    if (legacyNewPassword.length < 8) {
      setLoginError('Password must be at least 8 characters long.');
      return;
    }
    if (legacyNewPassword !== legacyConfirmPassword) {
      setLoginError('Passwords do not match.');
      return;
    }

    setLoginBusy(true);
    try {
      const { hash, salt } = await hashCustomerPassword(legacyNewPassword);
      setLegacyNewPassword('');
      setLegacyConfirmPassword('');
      setLegacyAccount(null);
      onSetLegacyPasswordAndLogin(legacyAccount.id, hash, salt);
    } catch {
      setLoginError('Unable to save your password. Please try again.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    const cleanName = regName.trim();
    const cleanEmail = regEmail.trim().toLowerCase();
    const cleanPhone = regPhone.trim();

    if (cleanName.length < 2) {
      setRegError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setRegError('Please enter a valid email address.');
      return;
    }
    if (!isValidPhone(cleanPhone)) {
      setRegError('Please enter a valid phone number.');
      return;
    }
    if (customers.some((c) => c.email.toLowerCase() === cleanEmail)) {
      setRegError('An account with this email already exists. Please sign in instead.');
      return;
    }
    if (regPassword.length < 8) {
      setRegError('Password must be at least 8 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }
    if (!acceptTerms) {
      setRegError('Please accept the Terms & Conditions to continue.');
      return;
    }

    setRegBusy(true);
    try {
      const { hash, salt } = await hashCustomerPassword(regPassword);
      setRegPassword('');
      setRegConfirmPassword('');
      onRegisterSuccess({
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        passwordHash: hash,
        passwordSalt: salt,
      });
    } catch {
      setRegError('Unable to create your account right now. Please try again.');
    } finally {
      setRegBusy(false);
    }
  };

  const inputBaseClass =
    'w-full h-12 px-4 rounded-xl bg-slate-50/80 border border-slate-200/90 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-4 focus:ring-[#1D4ED8]/10 transition-all';

  return (
    <div className="w-full min-h-[calc(100vh-140px)] bg-gradient-to-b from-[#F8FAFF] via-white to-white flex flex-col justify-center py-8 sm:py-14 px-4">
      <div className="w-full max-w-[430px] mx-auto">
        {/* Minimal Back Navigation */}
        <div className="mb-6">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1D4ED8] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>
        </div>

        {/* Clean Centered Brand + Heading */}
        <div className="text-center mb-7">
          <div className="w-11 h-11 rounded-2xl bg-[#1D4ED8] text-white font-display font-extrabold text-lg flex items-center justify-center mx-auto mb-4 shadow-[0_12px_28px_-10px_rgba(29,78,216,0.55)]">
            {brandInitial}
          </div>
          <h1 className="font-display text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight">
            {legacyAccount
              ? 'Set your password'
              : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
          </h1>
          <p className="text-sm text-slate-500 mt-1.5">
            {legacyAccount
              ? `Secure your account for ${legacyAccount.fullName}`
              : mode === 'login'
                ? `Welcome back to ${storeName}`
                : `Join ${storeName} in seconds`}
          </p>
        </div>

        {/* Subtle Checkout Notice (Only when redirected from Checkout / Buy Now) */}
        {checkoutRedirect && (
          <div className="mb-5 rounded-2xl bg-blue-50/80 border border-blue-100 px-4 py-3 flex items-center gap-3">
            <span className="w-8 h-8 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </span>
            <p className="text-xs text-slate-700 leading-snug">
              <span className="font-bold text-slate-900">Sign in to finish checkout.</span>{' '}
              {cartCount > 0
                ? `Your ${cartCount} ${cartCount === 1 ? 'item is' : 'items are'} saved and ready.`
                : 'Your cart stays saved.'}
            </p>
          </div>
        )}

        {/* Calm, Airy Centered Form Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_24px_60px_-30px_rgba(15,23,42,0.12)] p-6 sm:p-8">
          {/* Minimal Mode Switcher */}
          {!legacyAccount && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100/80 mb-5">
              <button
                type="button"
                onClick={() => {
                  onClearGoogleError?.();
                  onSwitchMode('login');
                }}
                className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearGoogleError?.();
                  onSwitchMode('register');
                }}
                className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Google OAuth 2.0 One-Tap Sign-In / Sign-Up */}
          {!legacyAccount && onStartGoogleAuth && (
            <div className="mb-5 space-y-3">
              {googleError && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200/80 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{googleError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={googleBusy || loginBusy || regBusy}
                onClick={() => onStartGoogleAuth(mode)}
                className="w-full h-12 rounded-xl bg-white hover:bg-slate-50 active:scale-[0.99] disabled:opacity-60 border border-slate-200/90 hover:border-slate-300 shadow-[0_2px_8px_-4px_rgba(15,23,42,0.12)] text-slate-800 text-sm font-bold inline-flex items-center justify-center gap-3 transition-all cursor-pointer"
              >
                <svg
                  className="w-[18px] h-[18px] shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                <span>
                  {googleBusy
                    ? 'Connecting to Google...'
                    : mode === 'register'
                      ? 'Sign up with Google'
                      : 'Continue with Google'}
                </span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-slate-200/80" />
                <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  or with email
                </span>
                <div className="flex-1 border-t border-slate-200/80" />
              </div>
            </div>
          )}

          {/* ===================== SIGN IN FORM ===================== */}
          {mode === 'login' && !legacyAccount && (
            <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
              {loginError && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200/80 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="customer-login-id"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email or Customer ID
                </label>
                <input
                  id="customer-login-id"
                  type="text"
                  autoComplete="username"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="you@example.com"
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label
                  htmlFor="customer-login-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="customer-login-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`${inputBaseClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginBusy}
                className="w-full h-12 mt-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-10px_rgba(29,78,216,0.65)] transition-all cursor-pointer"
              >
                <span>{loginBusy ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* ========== ONE-TIME PASSWORD SETUP FOR EXISTING ACCOUNT ========== */}
          {mode === 'login' && legacyAccount && (
            <form onSubmit={handleLegacySetupSubmit} className="space-y-4" noValidate>
              <div className="rounded-xl bg-blue-50/70 border border-blue-100 px-3.5 py-3 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600 leading-relaxed">
                  Choose a password for{' '}
                  <span className="font-semibold text-slate-900">{legacyAccount.email}</span> to
                  finish signing in.
                </p>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200/80 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  value={legacyNewPassword}
                  onChange={(e) => setLegacyNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={inputBaseClass}
                />
                {legacyNewPassword && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={`h-1 rounded-full transition-colors ${
                            legacyStrength.score >= step
                              ? legacyStrength.barClass
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <span className={`text-[11px] font-semibold ${legacyStrength.textClass}`}>
                      {legacyStrength.label}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  value={legacyConfirmPassword}
                  onChange={(e) => setLegacyConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className={inputBaseClass}
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={loginBusy}
                  className="flex-1 h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{loginBusy ? 'Saving...' : 'Save & Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLegacyAccount(null);
                    setLoginError(null);
                  }}
                  className="h-12 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* ===================== REGISTER FORM ===================== */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
              {regError && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200/80 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{regError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="customer-reg-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="customer-reg-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Kouassi Jean-Marc"
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label
                  htmlFor="customer-reg-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="customer-reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label
                  htmlFor="customer-reg-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Phone / WhatsApp
                </label>
                <input
                  id="customer-reg-phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+225 07 00 00 00 00"
                  className={inputBaseClass}
                />
              </div>

              <div>
                <label
                  htmlFor="customer-reg-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="customer-reg-password"
                    type={showRegPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className={`${inputBaseClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {regPassword && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={`h-1 rounded-full transition-colors ${
                            regStrength.score >= step ? regStrength.barClass : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <span className={`text-[11px] font-semibold ${regStrength.textClass}`}>
                      {regStrength.label}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="customer-reg-confirm"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="customer-reg-confirm"
                  type={showRegPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className={inputBaseClass}
                />
              </div>

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                <span className="text-xs text-slate-500 leading-relaxed">
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={onOpenTerms}
                    className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Terms &amp; Conditions
                  </button>
                </span>
              </label>

              <button
                type="submit"
                disabled={regBusy}
                className="w-full h-12 mt-1 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-10px_rgba(29,78,216,0.65)] transition-all cursor-pointer"
              >
                <span>{regBusy ? 'Creating account...' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Simple Single-Line Footer Prompt */}
        {!legacyAccount && (
          <p className="text-center text-xs text-slate-500 mt-6">
            {mode === 'login' ? (
              <>
                New to {storeName}?{' '}
                <button
                  type="button"
                  onClick={() => onSwitchMode('register')}
                  className="font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => onSwitchMode('login')}
                  className="font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
};
