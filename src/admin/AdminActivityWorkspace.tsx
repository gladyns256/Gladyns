import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  Compass,
  Crosshair,
  Download,
  ExternalLink,
  Globe,
  Laptop,
  Loader2,
  LogIn,
  MapPin,
  MessageSquare,
  Monitor,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Tablet,
  Trash2,
  User,
} from 'lucide-react';
import { ActivityCategory, ActivityLogEntry, LocationAccuracySource } from '../types/marketplace';
import { CustomSelect } from '../components/CustomSelect';
import {
  ACTIVITY_UPDATED_EVENT,
  ActivityLifetimeStats,
  LOCATION_UPDATED_EVENT,
  detectClientEnvironment,
  exportActivityLogsToCsv,
  formatActivityDate,
  formatActivityTime,
  initAccurateLocation,
  loadActivityStats,
  requestGpsLocation,
} from '../utils/activityTracker';

interface AdminActivityWorkspaceProps {
  logs: ActivityLogEntry[];
  onRefresh: () => void;
  onClearLogs: () => void;
}

const CATEGORY_META: Record<
  ActivityCategory,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  auth: { label: 'Auth', badgeClass: 'bg-blue-50 text-[#1D4ED8]', icon: LogIn },
  navigation: { label: 'Navigation', badgeClass: 'bg-slate-100 text-slate-700', icon: Compass },
  product: { label: 'Product', badgeClass: 'bg-indigo-50 text-indigo-700', icon: Package },
  cart: { label: 'Cart', badgeClass: 'bg-amber-50 text-amber-700', icon: ShoppingCart },
  order: { label: 'Order', badgeClass: 'bg-emerald-50 text-emerald-700', icon: Package },
  review: { label: 'Review', badgeClass: 'bg-rose-50 text-[#E11D48]', icon: MessageSquare },
  search: { label: 'Search', badgeClass: 'bg-cyan-50 text-cyan-700', icon: Search },
  admin: { label: 'Admin', badgeClass: 'bg-slate-900 text-white', icon: ShieldCheck },
};

function DeviceIcon({ type, className = 'w-4 h-4' }: { type: ActivityLogEntry['deviceType']; className?: string }) {
  if (type === 'Mobile') return <Smartphone className={className} />;
  if (type === 'Tablet') return <Tablet className={className} />;
  return <Monitor className={className} />;
}

function LocationSourceBadge({
  source,
  accuracyMeters,
}: {
  source?: LocationAccuracySource;
  accuracyMeters?: number;
}) {
  if (source === 'gps') {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9.5px] font-bold uppercase tracking-wide tabular-nums">
        GPS{typeof accuracyMeters === 'number' ? ` ±${accuracyMeters}m` : ''}
      </span>
    );
  }
  if (source === 'manual') {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9.5px] font-bold uppercase tracking-wide">
        Commune
      </span>
    );
  }
  if (source === 'ip' || source === 'proxy') {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-[#1D4ED8] text-[9.5px] font-bold uppercase tracking-wide">
        IP
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[9.5px] font-bold uppercase tracking-wide">
      TZ Est.
    </span>
  );
}

export const AdminActivityWorkspace: React.FC<AdminActivityWorkspaceProps> = ({
  logs,
  onRefresh,
  onClearLogs,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'storefront' | 'admin'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategory>('all');
  const [deviceFilter, setDeviceFilter] = useState<'all' | 'Desktop' | 'Mobile' | 'Tablet'>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [communeFilter, setCommuneFilter] = useState<string>('all');
  const [visitorFilter, setVisitorFilter] = useState<string>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [currentEnv, setCurrentEnv] = useState(() => detectClientEnvironment());
  const [pinpointingGps, setPinpointingGps] = useState(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string | null>(null);
  const [lifetimeStats, setLifetimeStats] = useState<ActivityLifetimeStats>(() => loadActivityStats());
  const [visibleLimit, setVisibleLimit] = useState(100);

  useEffect(() => {
    setLifetimeStats(loadActivityStats());
  }, [logs]);

  useEffect(() => {
    const syncStats = () => setLifetimeStats(loadActivityStats());
    window.addEventListener(ACTIVITY_UPDATED_EVENT, syncStats);
    return () => window.removeEventListener(ACTIVITY_UPDATED_EVENT, syncStats);
  }, []);

  useEffect(() => {
    let active = true;
    const syncEnv = () => {
      if (active) setCurrentEnv(detectClientEnvironment());
    };
    window.addEventListener(LOCATION_UPDATED_EVENT, syncEnv);
    void initAccurateLocation().then((resolved) => {
      if (active && resolved) {
        setCurrentEnv(detectClientEnvironment());
      }
    });
    return () => {
      active = false;
      window.removeEventListener(LOCATION_UPDATED_EVENT, syncEnv);
    };
  }, []);

  const handlePinpointGps = async () => {
    setPinpointingGps(true);
    setGpsStatusMsg(null);
    const result = await requestGpsLocation();
    setPinpointingGps(false);
    if (result.ok && result.location) {
      setCurrentEnv(detectClientEnvironment());
      onRefresh();
      setGpsStatusMsg(
        `GPS locked: ${result.location.neighborhood ? `${result.location.neighborhood}, ` : ''}${result.location.city}, ${result.location.country}`
      );
    } else if (result.error) {
      setGpsStatusMsg(result.error);
    }
  };

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayDate = formatActivityDate(nowMs);

  const metrics = useMemo(() => {
    const logsTodayCount = logs.filter((l) => l.dateLabel === todayDate).length;
    const todayCount = Math.max(lifetimeStats.byDate[todayDate] || 0, logsTodayCount);
    const logsStorefront = logs.filter((l) => l.source === 'storefront').length;
    const logsAdmin = logs.filter((l) => l.source === 'admin').length;
    const storefrontCount = Math.max(lifetimeStats.storefrontEvents, logsStorefront);
    const adminCount = Math.max(lifetimeStats.adminEvents, logsAdmin);
    const total = Math.max(lifetimeStats.totalEvents, logs.length, storefrontCount + adminCount);

    const countryCounts = new Map<string, { country: string; code: string; count: number }>();
    const areaCounts = new Map<string, { area: string; count: number }>();

    for (const [k, v] of Object.entries(lifetimeStats.byCountry)) {
      countryCounts.set(k, { country: v.country || k, code: v.code || '—', count: v.count });
    }
    for (const [k, v] of Object.entries(lifetimeStats.byArea)) {
      areaCounts.set(k, { area: k, count: v });
    }

    if (countryCounts.size === 0) {
      for (const l of logs) {
        const key = l.country || 'Unknown';
        const prev = countryCounts.get(key);
        if (prev) prev.count += 1;
        else countryCounts.set(key, { country: key, code: l.countryCode || '—', count: 1 });
      }
    }
    if (areaCounts.size === 0) {
      for (const l of logs) {
        const areaKey = l.commune || l.location || 'Unknown';
        const prevArea = areaCounts.get(areaKey);
        if (prevArea) prevArea.count += 1;
        else areaCounts.set(areaKey, { area: areaKey, count: 1 });
      }
    }

    const deviceCounts: Record<'Desktop' | 'Mobile' | 'Tablet', number> = {
      Desktop: Math.max(
        lifetimeStats.byDevice.Desktop || 0,
        logs.filter((l) => l.deviceType === 'Desktop').length
      ),
      Mobile: Math.max(
        lifetimeStats.byDevice.Mobile || 0,
        logs.filter((l) => l.deviceType === 'Mobile').length
      ),
      Tablet: Math.max(
        lifetimeStats.byDevice.Tablet || 0,
        logs.filter((l) => l.deviceType === 'Tablet').length
      ),
    };

    const topCountries = Array.from(countryCounts.values()).sort((a, b) => b.count - a.count);
    const topAreas = Array.from(areaCounts.values()).sort((a, b) => b.count - a.count);

    return {
      total,
      todayCount,
      storefrontCount,
      adminCount,
      uniqueCountries: countryCounts.size,
      topCountries,
      topAreas,
      deviceCounts,
    };
  }, [logs, todayDate, lifetimeStats]);

  const countryOptions = useMemo(() => {
    const unique = Array.from(new Set(logs.map((l) => l.country).filter(Boolean))).sort();
    return [
      { value: 'all', label: 'All Countries' },
      ...unique.map((c) => ({ value: c, label: c })),
    ];
  }, [logs]);

  const communeOptions = useMemo(() => {
    const unique = Array.from(
      new Set(logs.map((l) => l.commune || l.location).filter(Boolean))
    ).sort();
    return [
      { value: 'all', label: 'All Communes / Areas' },
      ...unique.map((a) => ({ value: a, label: a })),
    ];
  }, [logs]);

  const visitorProfiles = useMemo(() => {
    const map = new Map<
      string,
      {
        visitorKey: string;
        actorName: string;
        actorId?: string;
        eventsCount: number;
        maxVisitNumber: number;
        isReturning: boolean;
        lastSeenAt: number;
        lastDateLabel: string;
        lastTimeLabel: string;
        location: string;
        commune?: string;
        quartier?: string;
        country: string;
        locationSource?: LocationAccuracySource;
        deviceType: ActivityLogEntry['deviceType'];
        ipAddress?: string;
      }
    >();

    for (const l of logs) {
      if (l.source === 'admin') continue;
      const key =
        l.visitorId ||
        (l.actorId && l.actorId !== 'ADMIN' ? l.actorId : '') ||
        (l.ipAddress ? `IP-${l.ipAddress}` : '');
      if (!key) continue;
      const existing = map.get(key);
      const visitNum = l.visitNumber || 1;
      if (!existing) {
        map.set(key, {
          visitorKey: key,
          actorName: l.actorName || 'Guest Shopper',
          actorId: l.actorId,
          eventsCount: 1,
          maxVisitNumber: visitNum,
          isReturning: Boolean(l.isReturningVisitor || visitNum > 1),
          lastSeenAt: l.timestamp,
          lastDateLabel: l.dateLabel,
          lastTimeLabel: l.timeLabel,
          location: l.location,
          commune: l.commune,
          quartier: l.quartier,
          country: l.country,
          locationSource: l.locationSource,
          deviceType: l.deviceType,
          ipAddress: l.ipAddress,
        });
      } else {
        existing.eventsCount += 1;
        if (visitNum > existing.maxVisitNumber) existing.maxVisitNumber = visitNum;
        if (l.isReturningVisitor || visitNum > 1) existing.isReturning = true;
        if (existing.actorName === 'Guest Shopper' && l.actorName && l.actorName !== 'Guest Shopper') {
          existing.actorName = l.actorName;
        }
        if (l.timestamp > existing.lastSeenAt) {
          existing.lastSeenAt = l.timestamp;
          existing.lastDateLabel = l.dateLabel;
          existing.lastTimeLabel = l.timeLabel;
        }
        if (!existing.commune && l.commune) {
          existing.commune = l.commune;
          existing.location = l.location;
          existing.locationSource = l.locationSource;
        }
        if (!existing.quartier && l.quartier) existing.quartier = l.quartier;
      }
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        (b.isReturning ? 1 : 0) - (a.isReturning ? 1 : 0) ||
        b.maxVisitNumber - a.maxVisitNumber ||
        b.lastSeenAt - a.lastSeenAt
    );
  }, [logs]);

  const returningVisitorCount = useMemo(
    () => visitorProfiles.filter((v) => v.isReturning).length,
    [visitorProfiles]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (sourceFilter !== 'all' && l.source !== sourceFilter) return false;
      if (categoryFilter !== 'all' && l.category !== categoryFilter) return false;
      if (deviceFilter !== 'all' && l.deviceType !== deviceFilter) return false;
      if (countryFilter !== 'all' && l.country !== countryFilter) return false;
      if (communeFilter !== 'all' && (l.commune || l.location) !== communeFilter) return false;
      if (visitorFilter !== 'all') {
        const logKey =
          l.visitorId ||
          (l.actorId && l.actorId !== 'ADMIN' ? l.actorId : '') ||
          (l.ipAddress ? `IP-${l.ipAddress}` : '');
        if (logKey !== visitorFilter) return false;
      }
      if (q) {
        const haystack =
          `${l.action} ${l.details} ${l.actorName} ${l.actorId || ''} ${l.visitorId || ''} ${l.deviceType} ${l.os} ${l.browser} ${l.location} ${l.commune || ''} ${l.quartier || ''} ${l.country} ${l.dateLabel} ${l.timeLabel} ${l.pageUrl}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    logs,
    searchQuery,
    sourceFilter,
    categoryFilter,
    deviceFilter,
    countryFilter,
    communeFilter,
    visitorFilter,
  ]);

  return (
    <div className="space-y-6">
      {/* Live Current Session Telemetry Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-extrabold text-slate-900">
                Real-Time Activity Monitor Active
              </p>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live Recording</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 mt-1">
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>
                  {formatActivityDate(nowMs)} · {formatActivityTime(nowMs)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Laptop className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {currentEnv.deviceType} · {currentEnv.os} · {currentEnv.browser} (
                  {currentEnv.screenSize})
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {currentEnv.location}
                  {currentEnv.region &&
                  !currentEnv.location.toLowerCase().includes(currentEnv.region.toLowerCase())
                    ? `, ${currentEnv.region}`
                    : ''}
                  , {currentEnv.country} ({currentEnv.countryCode})
                </span>
                <LocationSourceBadge
                  source={currentEnv.locationSource}
                  accuracyMeters={currentEnv.accuracyMeters}
                />
                {typeof currentEnv.latitude === 'number' &&
                  typeof currentEnv.longitude === 'number' && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${currentEnv.latitude},${currentEnv.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[10px] text-[#1D4ED8] hover:underline tabular-nums"
                    >
                      <span>
                        {currentEnv.latitude.toFixed(5)}, {currentEnv.longitude.toFixed(5)}
                      </span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
              </span>
            </div>
            {gpsStatusMsg && (
              <p className="text-[11px] font-medium text-[#1D4ED8] mt-1">{gpsStatusMsg}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={pinpointingGps}
            onClick={handlePinpointGps}
            className="h-9 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 text-xs font-bold text-emerald-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {pinpointingGps ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" />
            )}
            <span>{pinpointingGps ? 'Locating...' : 'Pinpoint GPS'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              void initAccurateLocation(true).then(() => {
                setCurrentEnv(detectClientEnvironment());
                onRefresh();
              });
            }}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-[#F4F8FF] hover:bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={filteredLogs.length === 0}
            onClick={() => exportActivityLogsToCsv(filteredLogs)}
            className="h-9 px-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          {confirmClear ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearLogs();
                  setConfirmClear(false);
                }}
                className="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={logs.length === 0}
              onClick={() => setConfirmClear(true)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 disabled:opacity-40 text-slate-600 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Log</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Recorded Events
          </p>
          <p className="font-display text-2xl font-extrabold text-slate-900 tabular-nums mt-1.5">
            {metrics.total.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {metrics.todayCount.toLocaleString()} logged today ({todayDate}) · Unlimited lifetime counter
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Storefront vs Admin
          </p>
          <p className="font-display text-2xl font-extrabold text-[#1D4ED8] tabular-nums mt-1.5">
            {metrics.storefrontCount}{' '}
            <span className="text-sm font-semibold text-slate-400">/ {metrics.adminCount}</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Shopper actions vs Admin actions</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Countries &amp; Regions
          </p>
          <p className="font-display text-2xl font-extrabold text-emerald-600 tabular-nums mt-1.5">
            {metrics.uniqueCountries}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 truncate">
            Top: {metrics.topCountries[0]?.country || currentEnv.country}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Device Breakdown
          </p>
          <p className="font-display text-2xl font-extrabold text-slate-900 tabular-nums mt-1.5">
            {metrics.deviceCounts.Desktop}{' '}
            <span className="text-xs font-semibold text-slate-400">
              D · {metrics.deviceCounts.Mobile} M · {metrics.deviceCounts.Tablet} T
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Desktop · Mobile · Tablet</p>
        </div>
      </div>

      {/* Geo Country + Commune/Area + Device Summary Cards */}
      {metrics.topCountries.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#1D4ED8]" />
                <span>Activity by Country</span>
              </h3>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {metrics.uniqueCountries} detected
              </span>
            </div>
            <div className="space-y-2.5">
              {metrics.topCountries.slice(0, 5).map((item) => {
                const pct = metrics.total > 0 ? Math.round((item.count / metrics.total) * 100) : 0;
                return (
                  <div key={item.country} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        {item.country}{' '}
                        <span className="font-mono text-[10px] text-slate-400">({item.code})</span>
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#1D4ED8]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#1D4ED8]" />
                <span>Communes &amp; Areas</span>
              </h3>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {metrics.topAreas.length} active
              </span>
            </div>
            <div className="space-y-2">
              {metrics.topAreas.slice(0, 5).map((item) => {
                const pct = metrics.total > 0 ? Math.round((item.count / metrics.total) * 100) : 0;
                const active = communeFilter === item.area;
                return (
                  <button
                    key={item.area}
                    type="button"
                    onClick={() => setCommuneFilter((prev) => (prev === item.area ? 'all' : item.area))}
                    className={`w-full text-left space-y-1 p-1.5 -mx-1.5 rounded-lg transition-colors cursor-pointer ${
                      active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-bold ${active ? 'text-[#1D4ED8]' : 'text-slate-800'}`}>
                        {item.area}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Monitor className="w-4 h-4 text-[#1D4ED8]" />
                <span>Activity by Device</span>
              </h3>
              <span className="text-[11px] text-slate-400">Live breakdown</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(['Desktop', 'Mobile', 'Tablet'] as const).map((dev) => {
                const count = metrics.deviceCounts[dev];
                const pct = metrics.total > 0 ? Math.round((count / metrics.total) * 100) : 0;
                const active = deviceFilter === dev;
                return (
                  <button
                    key={dev}
                    type="button"
                    onClick={() => setDeviceFilter((prev) => (prev === dev ? 'all' : dev))}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#1D4ED8] bg-blue-50/70 ring-2 ring-[#1D4ED8]/15'
                        : 'border-slate-200 bg-[#F4F8FF] hover:bg-white'
                    }`}
                  >
                    <DeviceIcon type={dev} className="w-4 h-4 text-[#1D4ED8] mb-2" />
                    <p className="font-display text-lg font-extrabold text-slate-900 tabular-nums leading-none">
                      {count}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500 mt-1">
                      {dev} ({pct}%)
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Multi-Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search action, user, date, device, city, country, or page..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <CustomSelect
            value={sourceFilter}
            onChange={(v) => setSourceFilter(v as 'all' | 'storefront' | 'admin')}
            options={[
              { value: 'all', label: 'All Sources' },
              { value: 'storefront', label: 'Storefront' },
              { value: 'admin', label: 'Admin Portal' },
            ]}
            ariaLabel="Filter by source"
            sheetTitle="Filter by Source"
            className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
          />

          <CustomSelect
            value={categoryFilter}
            onChange={(v) => setCategoryFilter(v as 'all' | ActivityCategory)}
            options={[
              { value: 'all', label: 'All Actions' },
              { value: 'navigation', label: 'Navigation' },
              { value: 'product', label: 'Product Views' },
              { value: 'cart', label: 'Cart & Wishlist' },
              { value: 'order', label: 'Orders' },
              { value: 'review', label: 'Reviews' },
              { value: 'auth', label: 'Login & Register' },
              { value: 'search', label: 'Search' },
              { value: 'admin', label: 'Admin Ops' },
            ]}
            ariaLabel="Filter by category"
            sheetTitle="Filter by Category"
            className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
          />

          <CustomSelect
            value={deviceFilter}
            onChange={(v) => setDeviceFilter(v as 'all' | 'Desktop' | 'Mobile' | 'Tablet')}
            options={[
              { value: 'all', label: 'All Devices' },
              { value: 'Desktop', label: 'Desktop' },
              { value: 'Mobile', label: 'Mobile' },
              { value: 'Tablet', label: 'Tablet' },
            ]}
            ariaLabel="Filter by device"
            sheetTitle="Filter by Device"
            className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
          />

          <CustomSelect
            value={countryFilter}
            onChange={setCountryFilter}
            options={countryOptions}
            ariaLabel="Filter by country"
            sheetTitle="Filter by Country"
            className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
          />

          <CustomSelect
            value={communeFilter}
            onChange={setCommuneFilter}
            options={communeOptions}
            ariaLabel="Filter by commune or area"
            sheetTitle="Filter by Commune / Area"
            className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
          />
        </div>
      </div>

      {/* Tracked Unique & Returning Visitors Directory (Guests + Signed-In) */}
      {visitorProfiles.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-extrabold text-slate-900">
                Tracked Visitors &amp; Returning Guests ({visitorProfiles.length} Unique ·{' '}
                {returningVisitorCount} Returning)
              </h3>
              <p className="text-[11px] text-slate-500">
                Every guest &amp; customer gets a permanent Visitor ID (VIS-...) with commune/quartier location. Click any visitor to inspect all their visits.
              </p>
            </div>
            {visitorFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setVisitorFilter('all')}
                className="h-8 px-3 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] text-xs font-bold cursor-pointer"
              >
                Clear Visitor Filter ({visitorFilter})
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {visitorProfiles.slice(0, 8).map((v) => {
              const isSelected = visitorFilter === v.visitorKey;
              return (
                <button
                  key={v.visitorKey}
                  type="button"
                  onClick={() => setVisitorFilter(isSelected ? 'all' : v.visitorKey)}
                  className={`text-left rounded-xl p-3 border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#1D4ED8] bg-blue-50/70 ring-2 ring-[#1D4ED8]/20'
                      : 'border-slate-200 bg-[#F8FAFF] hover:border-[#1D4ED8]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-mono text-[11px] font-extrabold text-[#1D4ED8] truncate">
                      {v.visitorKey}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase shrink-0 ${
                        v.isReturning
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {v.isReturning ? `Returning · #${v.maxVisitNumber}` : 'Visit #1'}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 truncate mt-1">{v.actorName}</p>
                  <p className="text-[11px] font-semibold text-slate-700 truncate mt-0.5 inline-flex items-center gap-1 max-w-full">
                    <MapPin className="w-3 h-3 text-[#1D4ED8] shrink-0" />
                    <span className="truncate">
                      {v.commune
                        ? `${v.commune}${v.quartier ? ` · ${v.quartier}` : ''}, Abidjan`
                        : v.location}
                    </span>
                  </p>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 mt-1">
                    <span>
                      {v.eventsCount} action{v.eventsCount === 1 ? '' : 's'} · {v.deviceType}
                    </span>
                    <span className="font-mono tabular-nums">{v.lastDateLabel}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Full Activity Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold tabular-nums">
            Showing {filteredLogs.length} of {logs.length} tracked activities
          </span>
          <span className="hidden sm:inline">
            Date · Time · Device · OS · Browser · Location · Country
          </span>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center">
            <Activity className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <p className="font-display text-base font-bold text-slate-900">
              No matching activities recorded yet
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Browse products, sign in, submit a review, or update orders to see real-time events
              appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8FF] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 whitespace-nowrap">Date &amp; Time</th>
                  <th className="px-4 py-3">Activity &amp; Details</th>
                  <th className="px-4 py-3 whitespace-nowrap">User / Actor</th>
                  <th className="px-4 py-3 whitespace-nowrap">Device &amp; Browser</th>
                  <th className="px-4 py-3 whitespace-nowrap">Location &amp; Country</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredLogs.slice(0, visibleLimit).map((log) => {
                  const catMeta = CATEGORY_META[log.category] || CATEGORY_META.navigation;
                  const CatIcon = catMeta.icon;
                  return (
                    <tr key={log.id} className="hover:bg-[#F4F8FF]/80 transition-colors align-top">
                      {/* Date & Time */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-mono font-bold text-slate-900 tabular-nums">
                          {log.dateLabel}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {log.timeLabel}
                        </p>
                      </td>

                      {/* Activity & Details */}
                      <td className="px-4 py-3.5 min-w-[240px]">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${catMeta.badgeClass}`}
                          >
                            <CatIcon className="w-3 h-3" />
                            <span>{catMeta.label}</span>
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                              log.source === 'admin'
                                ? 'bg-slate-100 text-slate-700'
                                : 'bg-blue-50 text-[#1D4ED8]'
                            }`}
                          >
                            {log.source}
                          </span>
                        </div>
                        <p className="font-bold text-slate-900">{log.action}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                          {log.details}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400 mt-1 truncate max-w-[340px]">
                          {log.pageUrl}
                        </p>
                      </td>

                      {/* User / Actor */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-[#F4F8FF] border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
                            {log.source === 'admin' ? (
                              <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            ) : (
                              <User className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-bold text-slate-900">{log.actorName}</p>
                              {log.isReturningVisitor && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9.5px] font-extrabold uppercase">
                                  Returning{log.visitNumber ? ` #${log.visitNumber}` : ''}
                                </span>
                              )}
                              {!log.isReturningVisitor && log.visitorId && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9.5px] font-bold uppercase">
                                  Visit #{log.visitNumber || 1}
                                </span>
                              )}
                            </div>
                            {(log.visitorId || log.actorId) && (
                              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                {log.visitorId && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setVisitorFilter((prev) =>
                                        prev === log.visitorId ? 'all' : log.visitorId || 'all'
                                      )
                                    }
                                    title="Click to filter all visits by this user ID"
                                    className="font-mono text-[10.5px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                                  >
                                    {log.visitorId}
                                  </button>
                                )}
                                {log.actorId && log.actorId !== log.visitorId && (
                                  <span className="font-mono text-[10px] text-slate-400">
                                    · {log.actorId}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Device & Browser */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                          <DeviceIcon type={log.deviceType} className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          <span>{log.deviceType}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {log.os} · {log.browser}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400 mt-0.5 tabular-nums">
                          {log.screenSize}
                        </p>
                      </td>

                      {/* Location & Country */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                          <span>{log.location}</span>
                          <LocationSourceBadge
                            source={log.locationSource}
                            accuracyMeters={log.accuracyMeters}
                          />
                        </div>
                        <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                          {log.commune &&
                          !log.location.toLowerCase().includes(log.commune.toLowerCase())
                            ? `${log.commune} · `
                            : ''}
                          {log.country}{' '}
                          <span className="font-mono text-[10px] text-slate-400">
                            ({log.countryCode})
                          </span>
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {typeof log.latitude === 'number' && typeof log.longitude === 'number' ? (
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${log.latitude},${log.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#1D4ED8] hover:underline tabular-nums"
                            >
                              <span>
                                {log.latitude.toFixed(5)}, {log.longitude.toFixed(5)}
                              </span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ) : (
                            <span className="font-mono text-[10px] text-slate-400">
                              {log.timezone}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredLogs.length > visibleLimit && (
              <div className="p-4 border-t border-slate-100 bg-[#F8FAFF] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  Showing {Math.min(visibleLimit, filteredLogs.length).toLocaleString()} of{' '}
                  {filteredLogs.length.toLocaleString()} recent events (Lifetime total:{' '}
                  {metrics.total.toLocaleString()})
                </span>
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 100)}
                  className="h-9 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Load 100 More Events
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
