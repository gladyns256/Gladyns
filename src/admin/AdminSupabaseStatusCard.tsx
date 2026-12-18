import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Database,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { SUPABASE_SETUP_SQL } from '../utils/supabaseClient';
import {
  SupabaseCloudStatus,
  checkSupabaseCloudStatus,
  forcePushAllLocalToSupabase,
  hydrateStoreFromSupabase,
} from '../utils/supabaseSync';
import { copyTextToClipboard } from '../utils/urlRouting';

export const AdminSupabaseStatusCard: React.FC<{ onNotify?: (msg: string) => void }> = ({
  onNotify,
}) => {
  const [status, setStatus] = useState<SupabaseCloudStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  const loadStatus = async () => {
    setChecking(true);
    try {
      const result = await checkSupabaseCloudStatus();
      setStatus(result);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const pushRes = await forcePushAllLocalToSupabase();
      if (pushRes.ok) {
        await hydrateStoreFromSupabase();
        onNotify?.(`Synced ${pushRes.pushedCount} store datasets via secure RPC`);
      } else if (pushRes.error) {
        onNotify?.(pushRes.error);
      }
      await loadStatus();
    } finally {
      setSyncing(false);
    }
  };

  const handleCopySql = async () => {
    const ok = await copyTextToClipboard(SUPABASE_SETUP_SQL);
    if (ok) {
      setSqlCopied(true);
      onNotify?.(
        'Hardened RPC + RLS Security SQL copied — paste into Supabase SQL Editor & click Run'
      );
      window.setTimeout(() => setSqlCopied(false), 2400);
    }
  };

  const badge = !status
    ? { text: 'Checking...', cls: 'bg-slate-100 text-slate-600' }
    : status.tableReady
      ? { text: 'Cloud Sync Live', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' }
      : status.reachable
        ? { text: 'Connected · Run SQL Setup', cls: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' }
        : { text: 'Offline / Local Mode', cls: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' };

  const rpcHardened = Boolean(status?.rpcActive && status?.rlsAdminAuthHidden);

  return (
    <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-2xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-extrabold text-slate-900">
                Supabase Cloud Sync &amp; RPC Security
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badge.cls}`}
              >
                {status?.tableReady ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <AlertCircle className="w-3 h-3" />
                )}
                {badge.text}
              </span>
              {status?.tableReady && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    rpcHardened
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                  }`}
                >
                  {rpcHardened ? (
                    <ShieldCheck className="w-3 h-3" />
                  ) : (
                    <ShieldAlert className="w-3 h-3" />
                  )}
                  {rpcHardened ? 'RPC + RLS Hardened' : 'Run RPC Security SQL'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Syncs products, stock, orders, unlimited activity stats, and settings securely through
              server-verified RPC &amp; strict Row-Level Security (RLS).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSyncNow()}
            disabled={syncing || checking}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing || checking ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopySql()}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#F4F8FF] hover:bg-blue-100/70 text-[#1D4ED8] text-xs font-bold transition-colors cursor-pointer"
          >
            {sqlCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{sqlCopied ? 'Security SQL Copied!' : 'Copy RPC Security SQL'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-2xl bg-[#F4F8FF] px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Project ID
          </p>
          <p className="font-mono font-bold text-slate-900 mt-0.5 truncate">
            {status?.projectId || 'zfuqksqhbnkexjxrajvf'}
          </p>
        </div>
        <div className="rounded-2xl bg-[#F4F8FF] px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            RPC Write Guard
          </p>
          <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
            {status?.rpcActive ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="text-emerald-700">Active (SECURITY DEFINER)</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="text-amber-800">Ready — Run SQL once</span>
              </>
            )}
          </p>
        </div>
        <div className="rounded-2xl bg-[#F4F8FF] px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Cloud State &amp; RLS
          </p>
          <p className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
            <span>
              {status?.tableReady
                ? `${status.syncedKeysCount} synced keys · ${
                    status.rlsAdminAuthHidden ? 'Auth Hidden' : 'RLS Pending'
                  }`
                : status?.reachable
                  ? 'Waiting for 1-time SQL run'
                  : 'Local fallback active'}
            </span>
          </p>
        </div>
      </div>

      {status && (!status.tableReady || !rpcHardened) && (
        <div className="rounded-2xl bg-amber-50/90 border border-amber-200/80 px-4 py-3 text-xs text-amber-900 leading-relaxed">
          <strong>Enable Hardened RPC + RLS Security:</strong> Click{' '}
          <strong>Copy RPC Security SQL</strong> above (also saved in{' '}
          <code className="font-mono">supabase/schema.sql</code>), paste it into your Supabase
          Dashboard <strong>SQL Editor → Run</strong>, then click <strong>Sync Now</strong>. This
          blocks anonymous product/price tampering, hides admin auth credentials from public reads,
          and routes all writes through validated PostgreSQL RPC functions.
        </div>
      )}
    </div>
  );
};
