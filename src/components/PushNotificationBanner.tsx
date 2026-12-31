import React, { useCallback, useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, CheckCircle2, Loader2, Send, Smartphone, X } from 'lucide-react';
import {
  PushCounts,
  PushNotificationState,
  PushRole,
  disablePushNotifications,
  enablePushNotifications,
  getPushSubscriptionState,
  sendAdminPushNotification,
  sendTestPushNotification,
} from '../utils/pushNotifications';

interface PushNotificationBannerProps {
  role: PushRole;
  customerId?: string;
  adminToken?: string;
  compact?: boolean;
  onStatusMessage?: (msg: string) => void;
}

export const PushNotificationBanner: React.FC<PushNotificationBannerProps> = ({
  role,
  customerId,
  adminToken,
  compact = false,
  onStatusMessage,
}) => {
  const [state, setState] = useState<PushNotificationState | null>(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Admin custom push broadcast state
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [broadcastUrl, setBroadcastUrl] = useState('/hot-deals');
  const [broadcastSending, setBroadcastSending] = useState(false);

  const refreshState = useCallback(async () => {
    const next = await getPushSubscriptionState(role === 'admin');
    setState(next);
  }, [role]);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const handleEnable = async () => {
    setBusy(true);
    setFeedback(null);
    const result = await enablePushNotifications({
      role,
      customerId,
      adminToken,
    });
    setBusy(false);
    await refreshState();
    if (result.ok) {
      const msg = result.subscribed
        ? role === 'admin'
          ? 'Admin background push alerts enabled on this device!'
          : 'Push notifications enabled on this device!'
        : 'Browser alerts enabled on this device!';
      setFeedback({ type: 'ok', text: msg });
      onStatusMessage?.(msg);
    } else if (result.error) {
      setFeedback({ type: 'err', text: result.error });
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    setFeedback(null);
    const result = await disablePushNotifications();
    setBusy(false);
    await refreshState();
    if (result.ok) {
      const msg = 'Push alerts turned off on this device.';
      setFeedback({ type: 'ok', text: msg });
      onStatusMessage?.(msg);
    } else if (result.error) {
      setFeedback({ type: 'err', text: result.error });
    }
  };

  const handleTest = async (delaySec = 0) => {
    setTesting(true);
    if (delaySec > 0) {
      setFeedback({
        type: 'ok',
        text: `Scheduled! Switch apps or lock your screen now — alert pops up from background in ${delaySec}s...`,
      });
    } else {
      setFeedback(null);
    }
    const res = await sendTestPushNotification(role, delaySec);
    setTesting(false);
    if (res.ok) {
      const msg =
        res.via === 'web-push'
          ? 'Background Web Push delivered to this device!'
          : 'Service Worker notification triggered on this device!';
      setFeedback({ type: 'ok', text: msg });
      onStatusMessage?.(msg);
    } else {
      setFeedback({ type: 'err', text: res.error || 'Could not send test alert.' });
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastBody.trim()) {
      setFeedback({ type: 'err', text: 'Enter both a title and a message.' });
      return;
    }
    setBroadcastSending(true);
    setFeedback(null);
    const res = await sendAdminPushNotification(adminToken, {
      audience: 'customers',
      title: broadcastTitle.trim(),
      body: broadcastBody.trim(),
      url: broadcastUrl.trim() || '/hot-deals',
      tag: `admin-broadcast-${Date.now()}`,
    });
    setBroadcastSending(false);
    await refreshState();
    if (res.ok) {
      const msg =
        res.totalTargets === 0
          ? 'No customer devices subscribed yet. Shoppers who enable Push Alerts will receive broadcasts.'
          : `Push sent to ${res.sent} of ${res.totalTargets} customer ${
              res.totalTargets === 1 ? 'device' : 'devices'
            }!`;
      setFeedback({ type: 'ok', text: msg });
      onStatusMessage?.(msg);
      setBroadcastTitle('');
      setBroadcastBody('');
      setBroadcastOpen(false);
    } else {
      setFeedback({ type: 'err', text: res.error || 'Unable to send push broadcast.' });
    }
  };

  if (!state) return null;

  const isActive = state.permission === 'granted' && (state.subscribed || !state.pushManagerSupported);
  const counts: PushCounts | undefined = state.counts;

  return (
    <div
      className={`border-b border-slate-100 bg-gradient-to-r from-[#EFF6FF] via-white to-[#F8FAFF] ${
        compact ? 'px-4 py-2.5' : 'px-4 py-3'
      }`}
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isActive
                ? 'bg-emerald-100 text-emerald-700'
                : state.permission === 'denied'
                  ? 'bg-rose-100 text-rose-600'
                  : 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
            }`}
          >
            {isActive ? (
              <BellRing className="w-4 h-4" />
            ) : state.permission === 'denied' ? (
              <BellOff className="w-4 h-4" />
            ) : (
              <Bell className="w-4 h-4" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900 leading-tight flex items-center gap-1.5">
              <span className="truncate">
                {isActive
                  ? role === 'admin'
                    ? 'Admin Push Alerts Active'
                    : 'Push Alerts Active'
                  : role === 'admin'
                    ? 'Enable Admin Push Alerts'
                    : 'Get Instant Phone & Browser Alerts'}
              </span>
              {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
            </p>
            <p className="text-[10.5px] text-slate-500 mt-0.5 leading-snug">
              {state.isIosNeedsHomescreen && !state.supported
                ? 'On iPhone, tap Share → Add to Home Screen to unlock Push.'
                : state.permission === 'denied'
                  ? 'Blocked in browser settings — allow notifications to re-enable.'
                  : isActive
                    ? role === 'admin'
                      ? `${counts ? `${counts.admins} admin · ${counts.customers} customer devices` : 'Instant order alerts active even when closed'}`
                      : 'Order updates, restocks & hot deals via Service Worker.'
                    : role === 'admin'
                      ? 'Receive instant order notifications even when this tab is closed.'
                      : 'Get notified on order status, restocks & flash deals.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isActive ? (
            <>
              <button
                type="button"
                disabled={testing || busy}
                onClick={() => handleTest(0)}
                title="Send instant test notification"
                className="h-7 px-2 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-[11px] font-bold text-[#1D4ED8] transition-colors cursor-pointer disabled:opacity-50"
              >
                {testing ? '...' : 'Test'}
              </button>
              <button
                type="button"
                disabled={testing || busy}
                onClick={() => handleTest(5)}
                title="Sends a background push after 5 seconds so you can switch apps or lock your screen"
                className="h-7 px-2 rounded-lg bg-[#EFF6FF] hover:bg-blue-100 border border-blue-200 text-[11px] font-bold text-[#1D4ED8] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                5s BG
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDisable}
                className="h-7 px-2 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 text-[11px] font-semibold text-slate-600 hover:text-rose-600 transition-colors cursor-pointer disabled:opacity-50"
              >
                Off
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy || (!state.supported && !state.isIosNeedsHomescreen)}
              onClick={handleEnable}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Smartphone className="w-3.5 h-3.5" />
              )}
              <span>{busy ? 'Enabling...' : 'Enable'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Admin Broadcast Push Composer Toggle */}
      {role === 'admin' && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-200/60">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
              Subscribed shoppers: <strong className="text-slate-900">{counts?.customers ?? 0}</strong>
            </span>
            <button
              type="button"
              onClick={() => setBroadcastOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              <Send className="w-3 h-3" />
              <span>{broadcastOpen ? 'Hide Broadcast' : 'Send Push to Customers'}</span>
            </button>
          </div>

          {broadcastOpen && (
            <form onSubmit={handleSendBroadcast} className="mt-2.5 space-y-2">
              <input
                type="text"
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                placeholder="Alert title (e.g. Flash Sale: 20% OFF Today!)"
                maxLength={120}
                className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8]"
              />
              <textarea
                value={broadcastBody}
                onChange={(e) => setBroadcastBody(e.target.value)}
                placeholder="Message shown on customers' phones..."
                rows={2}
                maxLength={280}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] resize-none"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={broadcastUrl}
                  onChange={(e) => setBroadcastUrl(e.target.value)}
                  placeholder="/hot-deals"
                  className="flex-1 h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono text-slate-700 focus:outline-none focus:border-[#1D4ED8]"
                />
                <button
                  type="submit"
                  disabled={broadcastSending}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {broadcastSending ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Send className="w-3 h-3" />
                  )}
                  <span>{broadcastSending ? 'Sending...' : 'Send Push'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {feedback && (
        <p
          className={`mt-2 text-[11px] font-semibold leading-snug ${
            feedback.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
};

interface PushOptInPromptProps {
  role: PushRole;
  customerId?: string;
  adminToken?: string;
  onEnabled?: (msg: string) => void;
}

const OPT_IN_DISMISSED_PREFIX = 'gladyns_push_prompt_dismissed_v1_';

export const PushOptInPrompt: React.FC<PushOptInPromptProps> = ({
  role,
  customerId,
  adminToken,
  onEnabled,
}) => {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isIosTip, setIsIosTip] = useState(false);

  useEffect(() => {
    const dismissKey = `${OPT_IN_DISMISSED_PREFIX}${role}`;
    try {
      const dismissedAt = Number(localStorage.getItem(dismissKey) || 0);
      // Respect dismissal for 7 days on this device
      if (dismissedAt && Date.now() - dismissedAt < 7 * 24 * 60 * 60 * 1000) {
        return;
      }
    } catch {
      // Ignore storage errors
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const st = await getPushSubscriptionState(false);
      if (cancelled) return;
      if (st.permission === 'granted' && st.subscribed) return;
      if (st.permission === 'denied') return;
      if (!st.supported && !st.isIosNeedsHomescreen) return;
      setIsIosTip(st.isIosNeedsHomescreen && !st.supported);
      setVisible(true);
    }, role === 'admin' ? 1500 : 3800);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [role]);

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(`${OPT_IN_DISMISSED_PREFIX}${role}`, String(Date.now()));
    } catch {
      // Ignore
    }
  };

  const handleAllow = async () => {
    setBusy(true);
    setErrorMsg(null);
    const res = await enablePushNotifications({ role, customerId, adminToken });
    setBusy(false);
    if (res.ok) {
      setVisible(false);
      onEnabled?.(
        role === 'admin'
          ? 'Background order alerts enabled on this device!'
          : 'Background notifications enabled on this device!'
      );
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Enable background device notifications"
      className="fixed left-3 right-3 sm:left-5 sm:right-auto sm:w-[360px] bottom-[140px] md:bottom-[86px] z-[45] rounded-2xl bg-white/97 backdrop-blur-xl p-4 shadow-[0_22px_50px_-14px_rgba(11,31,77,0.34)] ring-1 ring-blue-200/80 animate-in fade-in"
    >
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1D4ED8] to-[#0B1F4D] text-white flex items-center justify-center shrink-0 shadow-sm">
          <BellRing className="w-5 h-5" />
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-[13px] font-extrabold text-slate-900 leading-snug">
              {role === 'admin'
                ? 'Receive Background Order Alerts'
                : 'Get Instant Alerts on This Device'}
            </h3>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss notification prompt"
              className="w-6 h-6 -mt-1 -mr-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[11.5px] text-slate-600 mt-1 leading-relaxed">
            {isIosTip
              ? 'On iPhone, tap Share → "Add to Home Screen" and open Gladyns from your Home Screen to get background notifications.'
              : role === 'admin'
                ? 'Allow notifications so new customer orders pop up on your phone or PC even when the browser is closed.'
                : 'Allow notifications so order updates, restocks, and hot deals pop up even when you leave the site.'}
          </p>

          {errorMsg && (
            <p className="mt-1.5 text-[11px] font-semibold text-rose-600 leading-snug">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-2 mt-3">
            {!isIosTip && (
              <button
                type="button"
                disabled={busy}
                onClick={handleAllow}
                className="flex-1 h-9 px-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Bell className="w-3.5 h-3.5" />
                )}
                <span>{busy ? 'Enabling...' : 'Allow Background Alerts'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDismiss}
              className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              {isIosTip ? 'Got it' : 'Later'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
