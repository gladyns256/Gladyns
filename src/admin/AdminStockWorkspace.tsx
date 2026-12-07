import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Minus,
  Package,
  PackageCheck,
  PackageX,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Product } from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { formatFCFA } from '../utils/marketplaceStorage';

interface AdminStockWorkspaceProps {
  allProducts: Product[];
  fcfaRate: number;
  restockWatchCountByProduct: Record<string, number>;
  onSetProductStockQty: (product: Product, nextQty: number) => void;
  onToggleProductStock: (product: Product, makeInStock: boolean) => void;
  onBulkRestockLowStock: () => void;
  onDeleteProduct?: (productId: string) => void;
}

type StockTab = 'all' | 'healthy' | 'low' | 'sold_out' | 'watchers';

const LOW_STOCK_THRESHOLD = 10;

export const AdminStockWorkspace: React.FC<AdminStockWorkspaceProps> = ({
  allProducts,
  fcfaRate,
  restockWatchCountByProduct,
  onSetProductStockQty,
  onToggleProductStock,
  onBulkRestockLowStock,
  onDeleteProduct,
}) => {
  const [activeTab, setActiveTab] = useState<StockTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    let healthy = 0;
    let low = 0;
    let soldOut = 0;
    let totalUnits = 0;
    let totalWatchers = 0;
    let totalInventoryValueBase = 0;

    for (const p of allProducts) {
      const qty = p.inStock ? Math.max(0, p.stockCount) : 0;
      totalUnits += qty;
      totalInventoryValueBase += qty * p.price;
      totalWatchers += restockWatchCountByProduct[p.id] || 0;
      if (qty === 0) soldOut += 1;
      else if (qty <= LOW_STOCK_THRESHOLD) low += 1;
      else healthy += 1;
    }

    return {
      totalSkus: allProducts.length,
      healthy,
      low,
      soldOut,
      totalUnits,
      totalWatchers,
      totalInventoryValueBase,
    };
  }, [allProducts, restockWatchCountByProduct]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProducts.filter((p) => {
      const qty = p.inStock ? Math.max(0, p.stockCount) : 0;
      const watchers = restockWatchCountByProduct[p.id] || 0;

      if (activeTab === 'healthy' && qty <= LOW_STOCK_THRESHOLD) return false;
      if (activeTab === 'low' && (qty === 0 || qty > LOW_STOCK_THRESHOLD)) return false;
      if (activeTab === 'sold_out' && qty > 0) return false;
      if (activeTab === 'watchers' && watchers === 0) return false;

      if (q) {
        const hitName = p.name.toLowerCase().includes(q);
        const hitBrand = p.brand.toLowerCase().includes(q);
        const hitCat = p.categoryName.toLowerCase().includes(q);
        const hitSku = (p.sku || '').toLowerCase().includes(q);
        const hitBarcode = (p.barcode || '').toLowerCase().includes(q);
        if (!hitName && !hitBrand && !hitCat && !hitSku && !hitBarcode) return false;
      }
      return true;
    });
  }, [allProducts, activeTab, searchQuery, restockWatchCountByProduct]);

  const healthyPct = stats.totalSkus ? Math.round((stats.healthy / stats.totalSkus) * 100) : 0;
  const lowPct = stats.totalSkus ? Math.round((stats.low / stats.totalSkus) * 100) : 0;
  const soldOutPct = Math.max(0, 100 - healthyPct - lowPct);

  return (
    <div className="space-y-6">
      {/* Executive Stock Health Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Warehouse Valuation</span>
            <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-xl font-extrabold text-slate-900 mt-3 tabular-nums">
            {formatFCFA(stats.totalInventoryValueBase, fcfaRate)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.totalUnits.toLocaleString()} units across {stats.totalSkus} SKUs
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('healthy')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 p-5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Healthy Stock (&gt;10)</span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <PackageCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-extrabold text-emerald-700 mt-3 tabular-nums">
            {stats.healthy}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">{healthyPct}% of catalog ready</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('low')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-amber-300 p-5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Low Stock (1–10)</span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-extrabold text-amber-600 mt-3 tabular-nums">
            {stats.low}
          </p>
          <p className="text-xs text-slate-500 mt-1">Needs replenishment soon</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sold_out')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-rose-300 p-5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Sold Out / Finished</span>
            <span className="w-8 h-8 rounded-xl bg-rose-50 text-[#E11D48] flex items-center justify-center">
              <PackageX className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-2xl font-extrabold text-[#E11D48] mt-3 tabular-nums">
            {stats.soldOut}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.totalWatchers} waiting restock alerts
          </p>
        </button>
      </div>

      {/* Visual Stock Health Distribution Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-extrabold text-slate-900">
              Abidjan Fulfillment Hub — Live Stock Balance
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust exact unit counts inline, mark finished items Sold Out, or trigger Back-in-Stock
              notifications.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {stats.low > 0 && (
              <button
                type="button"
                onClick={onBulkRestockLowStock}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Restock All Low Stock (+15)</span>
              </button>
            )}
            <a
              href="/?view=unavailable"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-[#F4F8FF] hover:bg-slate-100 text-xs font-bold text-slate-700"
            >
              <span>Unavailable Page</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${healthyPct}%` }}
            title={`Healthy: ${stats.healthy}`}
          />
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{ width: `${lowPct}%` }}
            title={`Low Stock: ${stats.low}`}
          />
          <div
            className="h-full bg-[#E11D48] transition-all duration-300"
            style={{ width: `${soldOutPct}%` }}
            title={`Sold Out: ${stats.soldOut}`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-5 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>Healthy ({stats.healthy})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span>Low Stock ({stats.low})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]" />
            <span>Sold Out ({stats.soldOut})</span>
          </span>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {(
            [
              { id: 'all', label: `All SKUs (${stats.totalSkus})` },
              { id: 'healthy', label: `Healthy (${stats.healthy})` },
              { id: 'low', label: `Low Stock (${stats.low})` },
              { id: 'sold_out', label: `Sold Out (${stats.soldOut})` },
              { id: 'watchers', label: `Restock Requests (${stats.totalWatchers})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 h-9 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SKU, barcode, product, brand..."
            className="w-full h-9 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>
      </div>

      {/* Inventory Stock Cards Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto mb-3" />
          <p className="font-display text-base font-bold text-slate-900">
            No products in this stock filter
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Switch tabs above or clear your search query to view all SKUs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredProducts.map((product) => {
            const qty = product.inStock ? Math.max(0, product.stockCount) : 0;
            const isAvailable = qty > 0;
            const isLow = qty > 0 && qty <= LOW_STOCK_THRESHOLD;
            const waitingCount = restockWatchCountByProduct[product.id] || 0;
            const barWidth = Math.min(100, Math.round((qty / 40) * 100));

            return (
              <div
                key={product.id}
                className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-all ${
                  !isAvailable
                    ? 'bg-rose-50/35 border-rose-200'
                    : isLow
                      ? 'bg-amber-50/30 border-amber-200'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <a
                    href={`/?product=${encodeURIComponent(product.id)}`}
                    className="w-16 h-16 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 block"
                  >
                    <ResilientImage
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full object-cover ${
                        isAvailable ? '' : 'grayscale opacity-70'
                      }`}
                    />
                  </a>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                        {product.brand}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          !isAvailable
                            ? 'bg-rose-100 text-[#E11D48]'
                            : isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {!isAvailable ? 'Sold Out' : isLow ? 'Low Stock' : 'Healthy Stock'}
                      </span>
                      {waitingCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-[#1D4ED8] tabular-nums">
                          <Bell className="w-2.5 h-2.5" />
                          <span>{waitingCount} waiting</span>
                        </span>
                      )}
                    </div>

                    <a
                      href={`/?product=${encodeURIComponent(product.id)}`}
                      className="block font-display text-sm font-extrabold text-slate-900 hover:text-[#1D4ED8] truncate"
                    >
                      {product.name}
                    </a>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-500">
                      <span className="font-bold text-slate-800 tabular-nums">
                        {formatFCFA(product.price, fcfaRate)}
                      </span>
                      {product.sku && <span className="font-mono text-[10px]">{product.sku}</span>}
                    </div>
                  </div>
                </div>

                {/* Stock Level Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-500">Stock Level</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {qty} {qty === 1 ? 'unit' : 'units'} available
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        !isAvailable
                          ? 'bg-[#E11D48]'
                          : isLow
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(isAvailable ? 6 : 0, barWidth)}%` }}
                    />
                  </div>
                </div>

                {/* Live Quantity Controls & Quick Restock Actions */}
                <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onSetProductStockQty(product, Math.max(0, qty - 1))}
                      disabled={qty === 0}
                      aria-label="Decrease stock"
                      className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={qty}
                      onChange={(e) =>
                        onSetProductStockQty(product, Math.max(0, Number(e.target.value) || 0))
                      }
                      aria-label={`Stock count for ${product.name}`}
                      className="w-12 h-8 text-center font-mono text-xs font-extrabold text-slate-900 tabular-nums focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => onSetProductStockQty(product, qty + 1)}
                      aria-label="Increase stock"
                      className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSetProductStockQty(product, qty + 10)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[11px] font-bold text-slate-700 cursor-pointer"
                    >
                      +10
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetProductStockQty(product, qty + 25)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[11px] font-bold text-slate-700 cursor-pointer"
                    >
                      +25
                    </button>

                    {isAvailable ? (
                      <button
                        type="button"
                        onClick={() => onToggleProductStock(product, false)}
                        className="h-8 px-3 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-[#E11D48] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <PackageX className="w-3.5 h-3.5" />
                        <span>Sold Out</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleProductStock(product, true)}
                        className="h-8 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restock &amp; Notify</span>
                      </button>
                    )}

                    {onDeleteProduct && (
                      confirmDeleteId === product.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProduct(product.id);
                              setConfirmDeleteId(null);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Confirm</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Cancel delete"
                            className="w-7 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(product.id)}
                          title={`Delete ${product.name}`}
                          className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-600 hover:border-rose-600 text-rose-700 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
