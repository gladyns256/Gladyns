import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  PackagePlus,
  Search,
  TrendingDown,
  X,
} from 'lucide-react';
import { OrderRecord, Product } from '../types/marketplace';
import { formatFCFA } from '../utils/marketplaceStorage';
import { ResilientImage } from '../components/ResilientImage';

interface AdminDecliningInventoryWidgetProps {
  products: Product[];
  orders: OrderRecord[];
  fcfaRate: number;
  restockWatchCountByProduct: Record<string, number>;
  onQuickRestock: (product: Product, nextQty: number) => void;
  onBulkRestockLowStock: () => void;
  onOpenStockManager: () => void;
}

type DecliningFilter = 'all' | 'sold-out' | 'critical' | 'low';

interface DecliningEntry {
  product: Product;
  qty: number;
  parLevel: number;
  fillPct: number;
  dropPct: number;
  unitsSoldRecently: number;
  waitingClients: number;
  severity: 'sold-out' | 'critical' | 'low' | 'watch';
}

const PAR_STOCK_BASELINE = 25;

export const AdminDecliningInventoryWidget: React.FC<AdminDecliningInventoryWidgetProps> = ({
  products,
  orders,
  fcfaRate,
  restockWatchCountByProduct,
  onQuickRestock,
  onBulkRestockLowStock,
  onOpenStockManager,
}) => {
  const [severityFilter, setSeverityFilter] = useState<DecliningFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Tally units sold per product across live orders to surface active inventory drawdowns
  const soldByProductId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const order of orders) {
      for (const item of order.items) {
        map[item.productId] = (map[item.productId] || 0) + (Number(item.quantity) || 0);
      }
    }
    return map;
  }, [orders]);

  // Identify every product with declining or low inventory (<= 20 units, sold out, or actively ordered below par)
  const decliningEntries = useMemo<DecliningEntry[]>(() => {
    const list: DecliningEntry[] = [];

    for (const product of products) {
      const qty = product.inStock ? Math.max(0, product.stockCount) : 0;
      const unitsSoldRecently = soldByProductId[product.id] || 0;
      const waitingClients = restockWatchCountByProduct[product.id] || 0;

      const isDeclining = qty <= 20 || (unitsSoldRecently > 0 && qty < PAR_STOCK_BASELINE);
      if (!isDeclining) continue;

      const parLevel = Math.max(PAR_STOCK_BASELINE, qty + unitsSoldRecently);
      const fillPct = Math.min(100, Math.round((qty / parLevel) * 100));
      const dropPct = Math.max(0, 100 - fillPct);

      let severity: DecliningEntry['severity'] = 'watch';
      if (qty === 0) severity = 'sold-out';
      else if (qty <= 5) severity = 'critical';
      else if (qty <= 15) severity = 'low';

      list.push({
        product,
        qty,
        parLevel,
        fillPct,
        dropPct,
        unitsSoldRecently,
        waitingClients,
        severity,
      });
    }

    // Sort by highest urgency first: lowest remaining stock, then waiting customers, then recent sales velocity
    list.sort((a, b) => {
      if (a.qty !== b.qty) return a.qty - b.qty;
      if (b.waitingClients !== a.waitingClients) return b.waitingClients - a.waitingClients;
      if (b.unitsSoldRecently !== a.unitsSoldRecently) return b.unitsSoldRecently - a.unitsSoldRecently;
      return a.product.name.localeCompare(b.product.name);
    });

    return list;
  }, [products, soldByProductId, restockWatchCountByProduct]);

  const counts = useMemo(() => {
    let soldOut = 0;
    let critical = 0;
    let low = 0;
    for (const e of decliningEntries) {
      if (e.severity === 'sold-out') soldOut += 1;
      else if (e.severity === 'critical') critical += 1;
      else if (e.severity === 'low') low += 1;
    }
    return {
      all: decliningEntries.length,
      soldOut,
      critical,
      low,
      urgentTotal: soldOut + critical,
    };
  }, [decliningEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return decliningEntries.filter((entry) => {
      if (severityFilter === 'sold-out' && entry.severity !== 'sold-out') return false;
      if (severityFilter === 'critical' && entry.severity !== 'critical') return false;
      if (severityFilter === 'low' && entry.severity !== 'low') return false;

      if (!q) return true;
      return (
        entry.product.name.toLowerCase().includes(q) ||
        entry.product.brand.toLowerCase().includes(q) ||
        entry.product.categoryName.toLowerCase().includes(q) ||
        (entry.product.sku?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [decliningEntries, severityFilter, searchQuery]);

  const filterTabs: { id: DecliningFilter; label: string; count: number; accent: string }[] = [
    { id: 'all', label: 'All Declining', count: counts.all, accent: 'text-slate-900' },
    { id: 'sold-out', label: 'Sold Out', count: counts.soldOut, accent: 'text-[#E11D48]' },
    { id: 'critical', label: 'Critical (1–5)', count: counts.critical, accent: 'text-orange-600' },
    { id: 'low', label: 'Low (6–15)', count: counts.low, accent: 'text-amber-700' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-rose-50 text-[#E11D48] flex items-center justify-center shrink-0">
            <TrendingDown className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-extrabold text-slate-900">
                Declining Inventory Levels
              </h2>
              {counts.urgentTotal > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-[#E11D48] text-[10px] font-bold tabular-nums">
                  <AlertTriangle className="w-3 h-3" />
                  <span>{counts.urgentTotal} urgent</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Products trending down or approaching depletion — restock directly inline.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenStockManager}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer shrink-0"
        >
          <span>Full Stock Desk</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Filter Pills + Compact Search Bar */}
      <div className="px-5 py-3 bg-[#F4F8FF] border-b border-slate-200 space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {filterTabs.map((tab) => {
            const active = severityFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSeverityFilter(tab.id)}
                className={`h-8 px-3 rounded-lg text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded ${
                    active ? 'bg-white/20 text-white' : `bg-slate-100 ${tab.accent}`
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter declining products by name, brand, or SKU..."
            className="w-full h-9 pl-9 pr-8 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Clear Scrollable Declining Products List */}
      {filteredEntries.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <p className="font-display text-sm font-bold text-slate-900">
            {decliningEntries.length === 0
              ? 'All inventory levels are healthy'
              : 'No declining SKUs match this filter'}
          </p>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            {decliningEntries.length === 0
              ? 'Every catalog product currently sits comfortably above the replenishment threshold.'
              : 'Try switching severity tabs or clearing your search query.'}
          </p>
        </div>
      ) : (
        <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100">
          {filteredEntries.map((entry) => {
            const { product, qty, fillPct, dropPct, unitsSoldRecently, waitingClients, severity } =
              entry;

            const barColor =
              severity === 'sold-out' || severity === 'critical'
                ? 'bg-[#E11D48]'
                : severity === 'low'
                  ? 'bg-amber-500'
                  : 'bg-[#1D4ED8]';

            const statusBadge =
              severity === 'sold-out'
                ? 'bg-rose-50 text-[#E11D48]'
                : severity === 'critical'
                  ? 'bg-orange-50 text-orange-700'
                  : severity === 'low'
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-blue-50 text-[#1D4ED8]';

            const statusLabel =
              severity === 'sold-out'
                ? 'Sold Out'
                : severity === 'critical'
                  ? `Critical · ${qty} left`
                  : severity === 'low'
                    ? `Low · ${qty} left`
                    : `${qty} left`;

            return (
              <div
                key={product.id}
                className="px-5 py-3.5 hover:bg-[#F4F8FF] transition-colors flex items-center justify-between gap-3.5"
              >
                {/* Product Thumbnail + Core Info + Stock Bar */}
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="relative w-11 h-11 rounded-xl bg-[#F4F8FF] border border-slate-200 overflow-hidden shrink-0 mt-0.5">
                    <ResilientImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {qty === 0 && (
                      <span className="absolute inset-0 bg-slate-950/45 flex items-center justify-center text-[9px] font-extrabold text-white tracking-wider uppercase">
                        0
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-bold text-slate-900 truncate max-w-[200px] sm:max-w-[260px]">
                        {product.name}
                      </p>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${statusBadge}`}>
                        {statusLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">{product.brand}</span>
                      {product.sku && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[10px] text-slate-400">{product.sku}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {formatFCFA(product.price, fcfaRate)}
                      </span>
                    </div>

                    {/* Visual Stock Depletion Progress Bar + Decline Telemetry */}
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${Math.max(qty > 0 ? 6 : 0, fillPct)}%` }}
                        />
                      </div>

                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 tabular-nums shrink-0">
                        <TrendingDown className="w-3 h-3 text-[#E11D48]" />
                        <span>
                          {unitsSoldRecently > 0
                            ? `-${unitsSoldRecently} sold`
                            : `-${dropPct}% par`}
                        </span>
                      </span>

                      {waitingClients > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1D4ED8] bg-blue-50 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                          <BellRing className="w-2.5 h-2.5" />
                          <span>{waitingClients}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Inline Restock Action */}
                <button
                  type="button"
                  onClick={() => onQuickRestock(product, qty + 15)}
                  title={`Add 15 units to ${product.name}`}
                  className="h-8 px-2.5 rounded-lg bg-blue-50 hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                >
                  <PackagePlus className="w-3.5 h-3.5" />
                  <span>+15</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Compact Sticky Footer Summary */}
      <div className="px-5 py-3 bg-[#F4F8FF] border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 font-medium tabular-nums">
          Showing <strong className="text-slate-900">{filteredEntries.length}</strong> of{' '}
          <strong className="text-slate-900">{decliningEntries.length}</strong> declining SKUs
        </span>
        {counts.soldOut + counts.critical + counts.low > 0 && (
          <button
            type="button"
            onClick={onBulkRestockLowStock}
            className="text-[11px] font-bold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline cursor-pointer"
          >
            Replenish All Low SKUs (+20)
          </button>
        )}
      </div>
    </div>
  );
};
