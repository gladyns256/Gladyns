import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { OrderRecord } from '../types/marketplace';
import { formatFCFA } from '../utils/marketplaceStorage';

interface AdminRevenueTrendChartProps {
  orders: OrderRecord[];
  fcfaRate: number;
}

interface DailyRevenuePoint {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  dailyBase: number;
  dailyFcfa: number;
  cumulativeFcfa: number;
  orderCount: number;
  liveOrderCount: number;
  growthPct: number;
}

type RangeWindow = 30 | 14 | 7;
type ChartMode = 'daily' | 'cumulative';

/** Deterministic realistic 30-day Abidjan retail momentum curve (base USD units, converted to FCFA) */
const BASELINE_30D_USD: number[] = [
  1180, 1290, 1140, 1420, 1680, 1950, 1520,
  1340, 1490, 1610, 1550, 1890, 2240, 1780,
  1620, 1740, 1920, 2050, 2380, 2690, 2180,
  1960, 2140, 2390, 2510, 2840, 3190, 2720,
  2950, 3280,
];

const BASELINE_30D_ORDERS: number[] = [
  4, 5, 4, 5, 6, 7, 5,
  5, 6, 6, 5, 7, 8, 6,
  6, 7, 7, 8, 9, 10, 8,
  7, 8, 9, 9, 10, 12, 10,
  11, 12,
];

function formatCompactFCFA(value: number): string {
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return String(Math.round(value));
}

function formatFullFCFAValue(fcfa: number): string {
  return `${Math.round(fcfa)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const AdminRevenueTrendChart: React.FC<AdminRevenueTrendChartProps> = ({
  orders,
  fcfaRate,
}) => {
  const [rangeWindow, setRangeWindow] = useState<RangeWindow>(30);
  const [chartMode, setChartMode] = useState<ChartMode>('daily');

  const fullSeries = useMemo<DailyRevenuePoint[]>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = toDayKey(today);

    // Aggregate real live customer orders by date key (unparseable or recent orders roll into today)
    const liveRevenueByDay: Record<string, number> = {};
    const liveOrdersByDay: Record<string, number> = {};

    for (const order of orders) {
      const parsed = new Date(order.date);
      const key =
        !Number.isNaN(parsed.getTime()) &&
        Math.abs(today.getTime() - parsed.getTime()) <= 30 * 86400000
          ? toDayKey(parsed)
          : todayKey;
      liveRevenueByDay[key] = (liveRevenueByDay[key] || 0) + (Number(order.total) || 0);
      liveOrdersByDay[key] = (liveOrdersByDay[key] || 0) + 1;
    }

    const points: DailyRevenuePoint[] = [];
    let runningCumulativeFcfa = 0;

    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const idx = 29 - i;
      const key = toDayKey(d);
      const liveBase = liveRevenueByDay[key] || 0;
      const liveCount = liveOrdersByDay[key] || 0;
      const dailyBase = BASELINE_30D_USD[idx] + liveBase;
      const dailyFcfa = Math.round(dailyBase * fcfaRate);
      runningCumulativeFcfa += dailyFcfa;

      const prevFcfa = points.length > 0 ? points[points.length - 1].dailyFcfa : dailyFcfa;
      const growthPct =
        prevFcfa > 0 ? Number((((dailyFcfa - prevFcfa) / prevFcfa) * 100).toFixed(1)) : 0;

      const shortLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fullLabel = d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      points.push({
        dateKey: key,
        shortLabel,
        fullLabel,
        dailyBase,
        dailyFcfa,
        cumulativeFcfa: runningCumulativeFcfa,
        orderCount: BASELINE_30D_ORDERS[idx] + liveCount,
        liveOrderCount: liveCount,
        growthPct,
      });
    }

    return points;
  }, [orders, fcfaRate]);

  const visibleSeries = useMemo(() => {
    const sliced = fullSeries.slice(-rangeWindow);
    let localCumulative = 0;
    return sliced.map((pt) => {
      localCumulative += pt.dailyFcfa;
      return {
        ...pt,
        cumulativeFcfa: localCumulative,
      };
    });
  }, [fullSeries, rangeWindow]);

  const metrics = useMemo(() => {
    const totalFcfa = visibleSeries.reduce((s, p) => s + p.dailyFcfa, 0);
    const totalOrders = visibleSeries.reduce((s, p) => s + p.orderCount, 0);
    const avgDailyFcfa = visibleSeries.length > 0 ? Math.round(totalFcfa / visibleSeries.length) : 0;

    let peak = visibleSeries[0];
    for (const p of visibleSeries) {
      if (p.dailyFcfa > (peak?.dailyFcfa || 0)) peak = p;
    }

    // Compare second half of window vs first half for genuine momentum indicator
    const mid = Math.floor(visibleSeries.length / 2);
    const firstHalf = visibleSeries.slice(0, mid).reduce((s, p) => s + p.dailyFcfa, 0);
    const secondHalf = visibleSeries.slice(mid).reduce((s, p) => s + p.dailyFcfa, 0);
    const momentumPct =
      firstHalf > 0 ? Number((((secondHalf - firstHalf) / firstHalf) * 100).toFixed(1)) : 0;

    const liveOrdersTotalBase = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);

    return {
      totalFcfa,
      totalOrders,
      avgDailyFcfa,
      peak,
      momentumPct,
      liveOrdersTotalBase,
    };
  }, [visibleSeries, orders]);

  const isPositiveMomentum = metrics.momentumPct >= 0;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {/* Header Row */}
      <div className="px-5 sm:px-6 pt-5 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
              Daily Revenue Growth
            </h2>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums ${
                isPositiveMomentum ? 'text-emerald-600' : 'text-[#E11D48]'
              }`}
            >
              {isPositiveMomentum ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {isPositiveMomentum ? '+' : ''}
              {metrics.momentumPct}% momentum
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Abidjan sales performance in FCFA over the last {rangeWindow} days
            {orders.length > 0 && (
              <>
                {' '}
                · includes {formatFCFA(metrics.liveOrdersTotalBase, fcfaRate)} from {orders.length}{' '}
                live storefront {orders.length === 1 ? 'order' : 'orders'}
              </>
            )}
          </p>
        </div>

        {/* Clean Interactive Segmented Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setChartMode('daily')}
              className={`px-3 h-7 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'daily'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={() => setChartMode('cumulative')}
              className={`px-3 h-7 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'cumulative'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Cumulative
            </button>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100">
            {([7, 14, 30] as RangeWindow[]).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRangeWindow(days)}
                className={`px-3 h-7 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                  rangeWindow === days
                    ? 'bg-white text-[#1D4ED8] shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Unboxed Clean Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/40">
        <div className="px-5 py-3.5">
          <p className="text-[11px] font-medium text-slate-500">{rangeWindow}-Day Total</p>
          <p className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-0.5 tabular-nums">
            {formatFullFCFAValue(metrics.totalFcfa)}
          </p>
        </div>

        <div className="px-5 py-3.5">
          <p className="text-[11px] font-medium text-slate-500">Daily Average</p>
          <p className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-0.5 tabular-nums">
            {formatFullFCFAValue(metrics.avgDailyFcfa)}
          </p>
        </div>

        <div className="px-5 py-3.5">
          <p className="text-[11px] font-medium text-slate-500">
            Peak Day {metrics.peak ? `· ${metrics.peak.shortLabel}` : ''}
          </p>
          <p className="font-display text-base sm:text-lg font-extrabold text-[#1D4ED8] mt-0.5 tabular-nums">
            {metrics.peak ? formatFullFCFAValue(metrics.peak.dailyFcfa) : '0 FCFA'}
          </p>
        </div>

        <div className="px-5 py-3.5">
          <p className="text-[11px] font-medium text-slate-500">Orders Tracked</p>
          <p className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-0.5 tabular-nums">
            {metrics.totalOrders.toLocaleString()} orders
          </p>
        </div>
      </div>

      {/* Recharts Area Chart Canvas */}
      <div className="px-3 sm:px-5 pt-5 pb-4">
        <div className="h-[290px] sm:h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={visibleSeries}
              margin={{ top: 12, right: 16, left: 4, bottom: 4 }}
            >
              <defs>
                <linearGradient id="arcRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity={0.28} />
                  <stop offset="75%" stopColor="#60A5FA" stopOpacity={0.07} />
                  <stop offset="100%" stopColor="#60A5FA" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E2E8F0"
              />

              <XAxis
                dataKey="shortLabel"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
                minTickGap={22}
                dy={8}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
                tickFormatter={(val: number) => formatCompactFCFA(val)}
                width={52}
              />

              {chartMode === 'daily' && (
                <ReferenceLine
                  y={metrics.avgDailyFcfa}
                  stroke="#94A3B8"
                  strokeDasharray="4 4"
                  label={{
                    value: `Avg ${formatCompactFCFA(metrics.avgDailyFcfa)}`,
                    position: 'insideTopRight',
                    fill: '#64748B',
                    fontSize: 10,
                    fontWeight: 600,
                  }}
                />
              )}

              <Tooltip
                cursor={{ stroke: '#2563EB', strokeWidth: 1.25, strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const pt = payload[0].payload as DailyRevenuePoint;
                  const displayedFcfa =
                    chartMode === 'daily' ? pt.dailyFcfa : pt.cumulativeFcfa;
                  const up = pt.growthPct >= 0;

                  return (
                    <div className="bg-white text-slate-900 rounded-xl px-3.5 py-2.5 shadow-xl border border-blue-100 text-xs space-y-1 min-w-[190px]">
                      <p className="text-[11px] font-medium text-slate-500">{pt.fullLabel}</p>
                      <p className="font-display text-sm font-extrabold text-[#1D4ED8] tabular-nums">
                        {formatFullFCFAValue(displayedFcfa)}
                      </p>
                      <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100 text-[11px]">
                        <span className="text-slate-600 tabular-nums">
                          {pt.orderCount} orders
                          {pt.liveOrderCount > 0 ? ` (${pt.liveOrderCount} live)` : ''}
                        </span>
                        {chartMode === 'daily' && (
                          <span
                            className={`font-bold tabular-nums ${
                              up ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {up ? '+' : ''}
                            {pt.growthPct}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                }}
              />

              <Area
                type="monotone"
                dataKey={chartMode === 'daily' ? 'dailyFcfa' : 'cumulativeFcfa'}
                stroke="#1D4ED8"
                strokeWidth={2.5}
                fill="url(#arcRevenueGradient)"
                activeDot={{
                  r: 5,
                  fill: '#1D4ED8',
                  stroke: '#FFFFFF',
                  strokeWidth: 2,
                }}
                animationDuration={550}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-2 px-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>
              {chartMode === 'daily'
                ? 'Hover any day to inspect FCFA revenue, order volume, and day-over-day growth.'
                : 'Cumulative FCFA trajectory over the selected window.'}
            </span>
          </span>
          <span className="font-mono tabular-nums">Currency: XOF (FCFA)</span>
        </div>
      </div>
    </section>
  );
};
