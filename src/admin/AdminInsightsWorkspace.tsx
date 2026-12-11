import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Flame,
  Globe,
  MapPin,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  Smartphone,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { Product } from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { formatFCFA } from '../utils/marketplaceStorage';
import {
  ProductViewRecord,
  SearchAnalyticRecord,
  SiteTrafficStats,
} from '../utils/storeAnalytics';

interface AdminInsightsWorkspaceProps {
  products: Product[];
  productViews: Record<string, ProductViewRecord>;
  searchAnalytics: SearchAnalyticRecord[];
  siteTraffic?: SiteTrafficStats;
  fcfaRate: number;
  onRefresh: () => void;
  onDismissMissingSearch: (key: string) => void;
  onDeleteSearchEntry: (key: string) => void;
  onClearAnalytics: () => void;
  onAddMissingProduct: (suggestedName: string) => void;
  onInspectProduct: (productId: string) => void;
}

type InsightsTab = 'all' | 'traffic' | 'views' | 'searches' | 'not-found';

function formatRelativeTime(ts?: number): string {
  if (!ts) return 'Never';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days < 30) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
}

export const AdminInsightsWorkspace: React.FC<AdminInsightsWorkspaceProps> = ({
  products,
  productViews,
  searchAnalytics,
  siteTraffic,
  fcfaRate,
  onRefresh,
  onDismissMissingSearch,
  onDeleteSearchEntry,
  onClearAnalytics,
  onAddMissingProduct,
  onInspectProduct,
}) => {
  const [activeTab, setActiveTab] = useState<InsightsTab>('all');
  const [filterQuery, setFilterQuery] = useState('');
  const [showZeroViewProducts, setShowZeroViewProducts] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const normalizedFilter = filterQuery.trim().toLowerCase();

  // Ranked Products by Live Views
  const rankedProducts = useMemo(() => {
    return products
      .map((product) => {
        const rec = productViews[product.id];
        return {
          product,
          views: rec?.views ?? 0,
          lastViewedAt: rec?.lastViewedAt ?? 0,
        };
      })
      .sort((a, b) => {
        if (b.views !== a.views) return b.views - a.views;
        return b.lastViewedAt - a.lastViewedAt;
      });
  }, [products, productViews]);

  const viewedProductsOnly = useMemo(
    () => rankedProducts.filter((row) => row.views > 0),
    [rankedProducts]
  );

  const displayedProducts = useMemo(() => {
    const base = showZeroViewProducts || viewedProductsOnly.length === 0 ? rankedProducts : viewedProductsOnly;
    if (!normalizedFilter) return base;
    return base.filter(
      ({ product }) =>
        product.name.toLowerCase().includes(normalizedFilter) ||
        product.brand.toLowerCase().includes(normalizedFilter) ||
        product.categoryName.toLowerCase().includes(normalizedFilter)
    );
  }, [rankedProducts, viewedProductsOnly, showZeroViewProducts, normalizedFilter]);

  const sortedSearches = useMemo(() => {
    const base = [...searchAnalytics].sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.lastSearchedAt - a.lastSearchedAt;
    });
    if (!normalizedFilter) return base;
    return base.filter((s) => s.query.toLowerCase().includes(normalizedFilter));
  }, [searchAnalytics, normalizedFilter]);

  const missingSearches = useMemo(
    () => sortedSearches.filter((s) => !s.found && !s.dismissed),
    [sortedSearches]
  );

  const foundSearches = useMemo(
    () => sortedSearches.filter((s) => s.found),
    [sortedSearches]
  );

  // Executive Summary Metrics
  const totalProductViews = useMemo(
    () => viewedProductsOnly.reduce((sum, item) => sum + item.views, 0),
    [viewedProductsOnly]
  );

  const topViewedItem = viewedProductsOnly[0] ?? null;
  const maxProductViews = Math.max(1, topViewedItem?.views ?? 1);

  const totalSearchVolume = useMemo(
    () => searchAnalytics.reduce((sum, item) => sum + item.count, 0),
    [searchAnalytics]
  );

  const totalNotFoundVolume = useMemo(
    () =>
      searchAnalytics
        .filter((item) => !item.found && !item.dismissed)
        .reduce((sum, item) => sum + item.count, 0),
    [searchAnalytics]
  );

  const foundRatePercent = useMemo(() => {
    if (totalSearchVolume === 0) return 100;
    const foundCount = searchAnalytics
      .filter((s) => s.found)
      .reduce((sum, s) => sum + s.count, 0);
    return Math.round((foundCount / totalSearchVolume) * 100);
  }, [searchAnalytics, totalSearchVolume]);

  const maxSearchCount = useMemo(
    () => Math.max(1, ...searchAnalytics.map((s) => s.count)),
    [searchAnalytics]
  );

  // Live Website Traffic & "Where From" Breakdown
  const totalWebsiteViews = siteTraffic?.totalViews ?? 0;

  const rankedSources = useMemo(() => {
    const entries = Object.entries(siteTraffic?.bySource ?? {}).map(([source, count]) => ({
      source,
      count,
    }));
    entries.sort((a, b) => b.count - a.count);
    return entries;
  }, [siteTraffic?.bySource]);

  const rankedLocations = useMemo(() => {
    const entries = Object.entries(siteTraffic?.byLocation ?? {}).map(([location, count]) => ({
      location,
      count,
    }));
    entries.sort((a, b) => b.count - a.count);
    return entries;
  }, [siteTraffic?.byLocation]);

  const rankedDevices = useMemo(() => {
    const entries = Object.entries(siteTraffic?.byDevice ?? {}).map(([device, count]) => ({
      device,
      count,
    }));
    entries.sort((a, b) => b.count - a.count);
    return entries;
  }, [siteTraffic?.byDevice]);

  const recentVisits = siteTraffic?.recentVisits ?? [];
  const topSource = rankedSources[0] ?? null;
  const topLocation = rankedLocations[0] ?? null;

  const handleExportCsv = () => {
    const lines: string[] = [
      'Type,Name / Query,Brand / Status,Count,Matches / Stock,Last Activity',
    ];
    for (const row of viewedProductsOnly) {
      lines.push(
        [
          'Product View',
          `"${row.product.name.replace(/"/g, '""')}"`,
          `"${row.product.brand}"`,
          row.views,
          row.product.stockCount,
          row.lastViewedAt ? new Date(row.lastViewedAt).toISOString() : '',
        ].join(',')
      );
    }
    for (const s of sortedSearches) {
      lines.push(
        [
          s.found ? 'Search Found' : 'Search Not Found',
          `"${s.query.replace(/"/g, '""')}"`,
          s.found ? 'In Catalog' : 'Missing / Not Found',
          s.count,
          s.matchCount,
          s.lastSearchedAt ? new Date(s.lastSearchedAt).toISOString() : '',
        ].join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gladyns-views-search-insights-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const TABS: { id: InsightsTab; label: string; count?: number; urgent?: boolean }[] = [
    { id: 'all', label: 'All Insights' },
    { id: 'traffic', label: 'Website Views & Sources', count: totalWebsiteViews },
    { id: 'views', label: 'Most Viewed', count: viewedProductsOnly.length },
    { id: 'searches', label: 'Most Searched', count: searchAnalytics.length },
    { id: 'not-found', label: 'Not Found', count: missingSearches.length, urgent: missingSearches.length > 0 },
  ];

  return (
    <div className="space-y-6">
      {/* 5 Clean Executive KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('traffic')}
          className="bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-white rounded-2xl p-5 text-left shadow-sm hover:brightness-105 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
              Total Website Views
            </span>
            <span className="w-9 h-9 rounded-xl bg-white/15 text-white flex items-center justify-center shrink-0">
              <Globe className="w-4.5 h-4.5" />
            </span>
          </div>
          <p className="font-display text-2xl font-extrabold text-white mt-3 tabular-nums">
            {totalWebsiteViews.toLocaleString()}
          </p>
          <p className="text-xs text-blue-100 mt-1.5 truncate">
            {topSource
              ? `Top: ${topSource.source}${topLocation ? ` · ${topLocation.location}` : ''}`
              : 'Live storefront visits tracked'}
          </p>
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Product Views
            </span>
            <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
              <Eye className="w-4.5 h-4.5" />
            </span>
          </div>
          <p className="font-display text-2xl font-extrabold text-slate-900 mt-3 tabular-nums">
            {totalProductViews.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {viewedProductsOnly.length} of {products.length} products viewed
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Most Viewed Product
            </span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Flame className="w-4.5 h-4.5" />
            </span>
          </div>
          {topViewedItem ? (
            <>
              <p className="font-display text-base font-extrabold text-slate-900 mt-3 truncate">
                {topViewedItem.product.name}
              </p>
              <p className="text-xs text-[#1D4ED8] font-semibold mt-1.5 tabular-nums">
                {topViewedItem.views.toLocaleString()} {topViewedItem.views === 1 ? 'view' : 'views'} · {topViewedItem.product.brand}
              </p>
            </>
          ) : (
            <>
              <p className="font-display text-base font-bold text-slate-400 mt-3">
                Waiting for views
              </p>
              <p className="text-xs text-slate-500 mt-1.5">
                Live storefront visits appear here
              </p>
            </>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Store Searches
            </span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Search className="w-4.5 h-4.5" />
            </span>
          </div>
          <p className="font-display text-2xl font-extrabold text-slate-900 mt-3 tabular-nums">
            {totalSearchVolume.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {searchAnalytics.length} unique terms · {foundRatePercent}% matched
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('not-found')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-[#E11D48]/40 p-5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Searched &amp; Not Found
            </span>
            <span className="w-9 h-9 rounded-xl bg-rose-50 text-[#E11D48] flex items-center justify-center shrink-0">
              <SearchX className="w-4.5 h-4.5" />
            </span>
          </div>
          <p
            className={`font-display text-2xl font-extrabold mt-3 tabular-nums ${
              missingSearches.length > 0 ? 'text-[#E11D48]' : 'text-slate-900'
            }`}
          >
            {missingSearches.length}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {totalNotFoundVolume > 0
              ? `${totalNotFoundVolume} missed searches · Add to catalog`
              : 'All customer searches matched'}
          </p>
        </button>
      </div>

      {/* Controls Bar: Segmented Tabs + Search Filter + Export / Refresh / Clear */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F8FF] overflow-x-auto">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      tab.urgent && !active
                        ? 'text-[#E11D48] font-extrabold'
                        : active
                          ? 'text-[#1D4ED8]'
                          : 'text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filter products or queries..."
              className="w-full h-9 pl-8.5 pr-7 rounded-xl border border-slate-200 bg-[#F8FAFF] text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Export CSV</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:border-rose-200 hover:bg-rose-50 hover:text-[#E11D48] text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-xl px-2.5 h-9">
              <span className="text-[11px] font-bold text-[#E11D48]">Reset stats?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAnalytics();
                  setConfirmClear(false);
                }}
                className="px-2 py-0.5 rounded-lg bg-[#E11D48] text-white text-[11px] font-bold cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 0: WEBSITE VIEWS & WHERE VISITORS COME FROM (Sources + Locations + Recent Visits) */}
      {(activeTab === 'all' || activeTab === 'traffic') && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Traffic Sources (Google, WhatsApp, Facebook, Instagram, Direct, etc.) */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#1D4ED8]" />
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                    Where Visitors Come From (Sources)
                  </h2>
                </div>
                <span className="text-xs font-mono font-bold text-[#1D4ED8] tabular-nums">
                  {totalWebsiteViews.toLocaleString()} views
                </span>
              </div>
              <div className="p-5 space-y-3">
                {rankedSources.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No website visits recorded yet. As shoppers arrive from Google, WhatsApp, Facebook, Instagram, or Direct links, they appear here live.
                  </p>
                ) : (
                  rankedSources.slice(0, 8).map((item) => {
                    const pct =
                      totalWebsiteViews > 0
                        ? Math.max(2, Math.round((item.count / totalWebsiteViews) * 100))
                        : 0;
                    return (
                      <div key={item.source} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800">{item.source}</span>
                          <span className="font-mono font-semibold text-slate-600 tabular-nums">
                            {item.count.toLocaleString()} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#1D4ED8]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Visitor Locations (City & Country) + Devices */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#1D4ED8]" />
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                    Visitor Locations &amp; Devices
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {rankedDevices.map((d) => (
                    <span
                      key={d.device}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F4F8FF] text-[#1D4ED8] text-[10px] font-bold tabular-nums"
                    >
                      {d.device === 'Mobile' ? (
                        <Smartphone className="w-3 h-3" />
                      ) : (
                        <Monitor className="w-3 h-3" />
                      )}
                      {d.device}: {d.count}
                    </span>
                  ))}
                </div>
              </div>
              <div className="p-5 space-y-3">
                {rankedLocations.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Visitor cities and countries will populate automatically as people browse your storefront.
                  </p>
                ) : (
                  rankedLocations.slice(0, 8).map((item) => {
                    const pct =
                      totalWebsiteViews > 0
                        ? Math.max(2, Math.round((item.count / totalWebsiteViews) * 100))
                        : 0;
                    return (
                      <div key={item.location} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800 truncate pr-2">
                            {item.location}
                          </span>
                          <span className="font-mono font-semibold text-slate-600 tabular-nums shrink-0">
                            {item.count.toLocaleString()} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Recent Live Website Visits Log */}
          {recentVisits.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-display text-sm font-extrabold text-slate-900">
                  Recent Website Visits
                </h3>
                <span className="text-[11px] font-semibold text-slate-400">
                  Latest {Math.min(recentVisits.length, activeTab === 'traffic' ? 30 : 8)} visits
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F4F8FF] text-slate-500 uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-4 font-bold">Page Viewed</th>
                      <th className="py-2.5 px-4 font-bold">Source</th>
                      <th className="py-2.5 px-4 font-bold">Location</th>
                      <th className="py-2.5 px-4 font-bold">Device</th>
                      <th className="py-2.5 px-4 font-bold text-right">When</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentVisits
                      .slice(0, activeTab === 'traffic' ? 30 : 8)
                      .map((visit) => (
                        <tr key={visit.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-800 max-w-[240px] truncate">
                            {visit.path || '/'}
                          </td>
                          <td className="py-2.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] font-bold text-[11px]">
                              {visit.source}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{visit.location}</td>
                          <td className="py-2.5 px-4 text-slate-500">{visit.device}</td>
                          <td className="py-2.5 px-4 text-right text-slate-400 tabular-nums whitespace-nowrap">
                            {formatRelativeTime(visit.timestamp)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SECTION 1: SEARCHED & NOT FOUND (UNMET CUSTOMER DEMAND) — Shown prominently in 'all' & 'not-found' */}
      {(activeTab === 'all' || activeTab === 'not-found') && (
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  Searched &amp; Not Found — Missing Products Demand
                </h2>
                {missingSearches.length > 0 && (
                  <span className="text-xs font-mono font-bold text-[#E11D48] tabular-nums">
                    {missingSearches.length} {missingSearches.length === 1 ? 'request' : 'requests'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Products customers searched for on your storefront that do not exist in your catalog yet. Add them in one click to capture lost sales.
              </p>
            </div>
          </div>

          {missingSearches.length === 0 ? (
            <div className="px-6 py-10 text-center space-y-2">
              <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-5 h-5" />
              </span>
              <p className="font-display text-sm font-bold text-slate-900">
                No missing product searches recorded
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Whenever a shopper searches for an item that does not exist in your store, the exact query and search count appear right here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {missingSearches.map((item, idx) => {
                const widthPct = Math.max(8, Math.round((item.count / maxSearchCount) * 100));
                return (
                  <div
                    key={item.key}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFF] transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <span className="w-7 h-7 rounded-lg bg-rose-50 text-[#E11D48] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            &ldquo;{item.query}&rdquo;
                          </p>
                          <span className="text-[11px] font-semibold text-[#E11D48]">
                            0 matches
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <Clock className="w-3 h-3" />
                            {formatRelativeTime(item.lastSearchedAt)}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2.5 max-w-md">
                          <div className="flex-1 h-1.5 rounded-full bg-rose-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#E11D48]"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono font-bold text-slate-700 tabular-nums shrink-0">
                            {item.count} {item.count === 1 ? 'search' : 'searches'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAddMissingProduct(item.query)}
                        className="h-8 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Product</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissMissingSearch(item.key)}
                        title="Mark as handled"
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2 & 3: MOST VIEWED PRODUCTS + MOST SEARCHED QUERIES */}
      <div
        className={`grid grid-cols-1 gap-6 items-start ${
          activeTab === 'all' ? 'xl:grid-cols-12' : ''
        }`}
      >
        {/* MOST VIEWED PRODUCTS LEADERBOARD */}
        {(activeTab === 'all' || activeTab === 'views') && (
          <section
            className={`bg-white rounded-2xl border border-slate-200 overflow-hidden ${
              activeTab === 'all' ? 'xl:col-span-7' : ''
            }`}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  Most Viewed Products
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live storefront product page &amp; quick-view counts ranked highest to lowest.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowZeroViewProducts((v) => !v)}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
              >
                {showZeroViewProducts ? 'Show viewed only' : `Show all ${products.length} products`}
              </button>
            </div>

            {/* Top 3 Spotlight Strip (when viewed products exist) */}
            {viewedProductsOnly.length > 0 && !normalizedFilter && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-[#F8FAFF] border-b border-slate-200">
                {viewedProductsOnly.slice(0, 3).map((row, idx) => (
                  <button
                    key={row.product.id}
                    type="button"
                    onClick={() => onInspectProduct(row.product.id)}
                    className="bg-white rounded-xl border border-slate-200 hover:border-[#1D4ED8]/50 p-3 text-left flex items-center gap-3 transition-colors cursor-pointer"
                  >
                    <div className="relative w-12 h-12 rounded-lg bg-[#F4F8FF] overflow-hidden shrink-0">
                      <ResilientImage
                        src={row.product.image}
                        alt={row.product.name}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 rounded text-[9px] font-extrabold flex items-center justify-center ${
                          idx === 0
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-[#1D4ED8] text-white'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-slate-400 truncate">
                        {row.product.brand}
                      </p>
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {row.product.name}
                      </p>
                      <p className="text-xs font-extrabold text-[#1D4ED8] tabular-nums mt-0.5 flex items-center gap-1">
                        <Eye className="w-3 h-3 shrink-0" />
                        <span>
                          {row.views.toLocaleString()} {row.views === 1 ? 'view' : 'views'}
                        </span>
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {displayedProducts.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-2">
                <Eye className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="font-display text-sm font-bold text-slate-900">
                  No matching products found
                </p>
                <p className="text-xs text-slate-500">
                  Try clearing the filter or browse products on your storefront to record live views.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/70">
                      <th className="py-2.5 pl-5 pr-2 w-10">#</th>
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3 hidden sm:table-cell">Price (FCFA)</th>
                      <th className="py-2.5 px-3 w-36 hidden md:table-cell">View Share</th>
                      <th className="py-2.5 pl-3 pr-5 text-right">Views</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {displayedProducts
                      .slice(0, activeTab === 'views' ? 60 : 12)
                      .map((row, idx) => {
                        const pct = row.views > 0 ? Math.max(6, Math.round((row.views / maxProductViews) * 100)) : 0;
                        return (
                          <tr
                            key={row.product.id}
                            onClick={() => onInspectProduct(row.product.id)}
                            className="hover:bg-[#F8FAFF] transition-colors cursor-pointer"
                          >
                            <td className="py-3 pl-5 pr-2 font-mono text-slate-400 font-semibold tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-lg bg-[#F4F8FF] overflow-hidden shrink-0 border border-slate-100">
                                  <ResilientImage
                                    src={row.product.image}
                                    alt={row.product.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 truncate max-w-[200px] sm:max-w-[260px]">
                                    {row.product.name}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {row.product.brand} · {row.product.categoryName}
                                    {row.lastViewedAt > 0 && ` · ${formatRelativeTime(row.lastViewedAt)}`}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-700 tabular-nums whitespace-nowrap hidden sm:table-cell">
                              {formatFCFA(row.product.price, fcfaRate)}
                            </td>
                            <td className="py-3 px-3 hidden md:table-cell">
                              <div className="h-1.5 w-full rounded-full bg-blue-50 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#1D4ED8]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </td>
                            <td className="py-3 pl-3 pr-5 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                              <span className={row.views > 0 ? 'text-[#1D4ED8]' : 'text-slate-400'}>
                                {row.views.toLocaleString()}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* MOST SEARCHED QUERIES LEADERBOARD */}
        {(activeTab === 'all' || activeTab === 'searches') && (
          <section
            className={`bg-white rounded-2xl border border-slate-200 overflow-hidden ${
              activeTab === 'all' ? 'xl:col-span-5' : ''
            }`}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  Most Searched Queries
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Every keyword shoppers type into your store search bar.
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-400 tabular-nums">
                {foundSearches.length} found / {missingSearches.length} missing
              </span>
            </div>

            {sortedSearches.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-2">
                <TrendingUp className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="font-display text-sm font-bold text-slate-900">
                  No searches recorded yet
                </p>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  As customers search the storefront, the most popular terms and match counts will rank here in real time.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {sortedSearches
                  .slice(0, activeTab === 'searches' ? 80 : 12)
                  .map((entry, idx) => {
                    const widthPct = Math.max(8, Math.round((entry.count / maxSearchCount) * 100));
                    return (
                      <div
                        key={entry.key}
                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F8FAFF] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-6 text-xs font-mono font-bold text-slate-400 tabular-nums shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                {entry.query}
                              </p>
                              {entry.found ? (
                                <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                                  {entry.matchCount} {entry.matchCount === 1 ? 'result' : 'results'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E11D48] whitespace-nowrap">
                                  <AlertCircle className="w-3 h-3" />
                                  Not Found
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    entry.found ? 'bg-[#1D4ED8]' : 'bg-[#E11D48]'
                                  }`}
                                  style={{ width: `${widthPct}%` }}
                                />
                              </div>
                              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                                {formatRelativeTime(entry.lastSearchedAt)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-mono font-extrabold text-slate-900 tabular-nums">
                            {entry.count}×
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteSearchEntry(entry.key)}
                            aria-label={`Delete search entry ${entry.query}`}
                            className="w-7 h-7 rounded-lg text-slate-300 hover:text-[#E11D48] hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
