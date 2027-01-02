import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  Coins,
  Download,
  Minus,
  Package,
  PackageCheck,
  PackageX,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { Product } from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { formatFCFA, fromFCFA, toFCFA } from '../utils/marketplaceStorage';

interface AdminStockWorkspaceProps {
  allProducts: Product[];
  fcfaRate: number;
  restockWatchCountByProduct: Record<string, number>;
  onSetProductStockQty: (product: Product, nextQty: number) => void;
  onToggleProductStock: (product: Product, makeInStock: boolean) => void;
  onUpdateProductCostAndPrice?: (
    product: Product,
    updates: { costPrice?: number | null; price?: number }
  ) => void;
  onBulkRestockLowStock: () => void;
  onDeleteProduct?: (productId: string) => void;
}

type StockTab = 'all' | 'missing_cost' | 'healthy' | 'low' | 'sold_out' | 'watchers';
type InventorySort = 'default' | 'missing_cost' | 'lowest_stock' | 'highest_cost' | 'highest_margin' | 'alpha';

const LOW_STOCK_THRESHOLD = 10;

function parseNumericDigits(raw: string): number {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return 0;
  const num = Number(digits);
  return Number.isFinite(num) ? Math.round(num) : 0;
}

function formatExactFcfaNumber(amountFcfa: number): string {
  const rounded = Math.round(amountFcfa);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${rounded < 0 ? '-' : ''}${formatted} FCFA`;
}

function csvCell(value: string | number): string {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const AdminStockWorkspace: React.FC<AdminStockWorkspaceProps> = ({
  allProducts,
  fcfaRate,
  restockWatchCountByProduct,
  onSetProductStockQty,
  onToggleProductStock,
  onUpdateProductCostAndPrice,
  onBulkRestockLowStock,
  onDeleteProduct,
}) => {
  const [activeTab, setActiveTab] = useState<StockTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<InventorySort>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Per-product inline cost & selling price drafts (in exact FCFA strings)
  const [costDrafts, setCostDrafts] = useState<Record<string, string>>({});
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [savedFlashId, setSavedFlashId] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of allProducts) {
      if (p.category) map.set(p.category, p.categoryName || p.category);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [allProducts]);

  const stats = useMemo(() => {
    let healthy = 0;
    let low = 0;
    let soldOut = 0;
    let totalUnits = 0;
    let totalWatchers = 0;
    let totalRetailFcfa = 0;
    let totalCostFcfa = 0;
    let costTrackedSkus = 0;
    let missingCostSkus = 0;
    let trackedRetailFcfa = 0;

    for (const p of allProducts) {
      const qty = p.inStock ? Math.max(0, p.stockCount) : 0;
      const sellFcfa = toFCFA(p.price, fcfaRate);
      const hasCost = typeof p.costPrice === 'number' && p.costPrice > 0;
      const costFcfa = hasCost ? toFCFA(p.costPrice!, fcfaRate) : 0;

      totalUnits += qty;
      totalRetailFcfa += qty * sellFcfa;
      totalWatchers += restockWatchCountByProduct[p.id] || 0;

      if (hasCost) {
        costTrackedSkus += 1;
        totalCostFcfa += qty * costFcfa;
        trackedRetailFcfa += qty * sellFcfa;
      } else {
        missingCostSkus += 1;
      }

      if (qty === 0) soldOut += 1;
      else if (qty <= LOW_STOCK_THRESHOLD) low += 1;
      else healthy += 1;
    }

    const expectedProfitFcfa = trackedRetailFcfa - totalCostFcfa;
    const avgMarginPct =
      trackedRetailFcfa > 0 ? Math.round((expectedProfitFcfa / trackedRetailFcfa) * 1000) / 10 : null;

    return {
      totalSkus: allProducts.length,
      healthy,
      low,
      soldOut,
      totalUnits,
      totalWatchers,
      totalRetailFcfa,
      totalCostFcfa,
      expectedProfitFcfa,
      avgMarginPct,
      costTrackedSkus,
      missingCostSkus,
    };
  }, [allProducts, fcfaRate, restockWatchCountByProduct]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allProducts.filter((p) => {
      const qty = p.inStock ? Math.max(0, p.stockCount) : 0;
      const watchers = restockWatchCountByProduct[p.id] || 0;
      const hasCost = typeof p.costPrice === 'number' && p.costPrice > 0;

      if (activeTab === 'missing_cost' && hasCost) return false;
      if (activeTab === 'healthy' && qty <= LOW_STOCK_THRESHOLD) return false;
      if (activeTab === 'low' && (qty === 0 || qty > LOW_STOCK_THRESHOLD)) return false;
      if (activeTab === 'sold_out' && qty > 0) return false;
      if (activeTab === 'watchers' && watchers === 0) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;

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

    if (sortBy === 'default') return list;

    return [...list].sort((a, b) => {
      const qtyA = a.inStock ? Math.max(0, a.stockCount) : 0;
      const qtyB = b.inStock ? Math.max(0, b.stockCount) : 0;
      const costA = typeof a.costPrice === 'number' && a.costPrice > 0 ? toFCFA(a.costPrice, fcfaRate) : 0;
      const costB = typeof b.costPrice === 'number' && b.costPrice > 0 ? toFCFA(b.costPrice, fcfaRate) : 0;
      const sellA = toFCFA(a.price, fcfaRate);
      const sellB = toFCFA(b.price, fcfaRate);

      if (sortBy === 'missing_cost') {
        const aMiss = costA > 0 ? 1 : 0;
        const bMiss = costB > 0 ? 1 : 0;
        if (aMiss !== bMiss) return aMiss - bMiss;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'lowest_stock') return qtyA - qtyB;
      if (sortBy === 'highest_cost') return qtyB * costB - qtyA * costA;
      if (sortBy === 'highest_margin') {
        const marginA = costA > 0 && sellA > 0 ? (sellA - costA) / sellA : -999;
        const marginB = costB > 0 && sellB > 0 ? (sellB - costB) / sellB : -999;
        return marginB - marginA;
      }
      return a.name.localeCompare(b.name);
    });
  }, [allProducts, activeTab, categoryFilter, sortBy, searchQuery, restockWatchCountByProduct, fcfaRate]);

  const handleSaveInlinePricing = (product: Product) => {
    if (!onUpdateProductCostAndPrice) return;
    const currentCostFcfa =
      typeof product.costPrice === 'number' && product.costPrice > 0
        ? toFCFA(product.costPrice, fcfaRate)
        : 0;
    const currentSellFcfa = toFCFA(product.price, fcfaRate);

    const rawCostStr =
      costDrafts[product.id] !== undefined
        ? costDrafts[product.id]
        : currentCostFcfa > 0
          ? String(currentCostFcfa)
          : '';
    const rawSellStr =
      priceDrafts[product.id] !== undefined ? priceDrafts[product.id] : String(currentSellFcfa);

    const nextCostFcfa = parseNumericDigits(rawCostStr);
    const nextSellFcfa = parseNumericDigits(rawSellStr);

    onUpdateProductCostAndPrice(product, {
      costPrice: nextCostFcfa > 0 ? fromFCFA(nextCostFcfa, fcfaRate) : null,
      price: nextSellFcfa > 0 ? fromFCFA(nextSellFcfa, fcfaRate) : undefined,
    });

    setCostDrafts((prev) => {
      const next = { ...prev };
      delete next[product.id];
      return next;
    });
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[product.id];
      return next;
    });
    setSavedFlashId(product.id);
    window.setTimeout(() => {
      setSavedFlashId((curr) => (curr === product.id ? null : curr));
    }, 1800);
  };

  const handleExportCsv = () => {
    const headers = [
      'SKU',
      'Product Name',
      'Brand',
      'Category',
      'Status',
      'Qty In Stock',
      'Cost Price (FCFA)',
      'Selling Price (FCFA)',
      'Unit Profit (FCFA)',
      'Margin (%)',
      'Total Stock Cost (FCFA)',
      'Total Retail Value (FCFA)',
      'Expected Stock Profit (FCFA)',
    ];
    const rows = filteredProducts.map((p) => {
      const qty = p.inStock ? Math.max(0, p.stockCount) : 0;
      const sellFcfa = toFCFA(p.price, fcfaRate);
      const hasCost = typeof p.costPrice === 'number' && p.costPrice > 0;
      const costFcfa = hasCost ? toFCFA(p.costPrice!, fcfaRate) : 0;
      const unitProfit = hasCost ? sellFcfa - costFcfa : '';
      const marginPct = hasCost && sellFcfa > 0 ? (((sellFcfa - costFcfa) / sellFcfa) * 100).toFixed(1) : '';
      const totalCost = hasCost ? qty * costFcfa : '';
      const totalRetail = qty * sellFcfa;
      const totalProfit = hasCost ? qty * (sellFcfa - costFcfa) : '';
      const status = qty === 0 ? 'Sold Out' : qty <= LOW_STOCK_THRESHOLD ? 'Low Stock' : 'In Stock';

      return [
        p.sku || p.id,
        p.name,
        p.brand,
        p.categoryName,
        status,
        qty,
        hasCost ? costFcfa : '',
        sellFcfa,
        unitProfit,
        marginPct,
        totalCost,
        totalRetail,
        totalProfit,
      ]
        .map(csvCell)
        .join(',');
    });

    const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gladyns-inventory-cost-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const healthyPct = stats.totalSkus ? Math.round((stats.healthy / stats.totalSkus) * 100) : 0;
  const lowPct = stats.totalSkus ? Math.round((stats.low / stats.totalSkus) * 100) : 0;
  const soldOutPct = Math.max(0, 100 - healthyPct - lowPct);

  return (
    <div className="space-y-6">
      {/* Executive Inventory Cost, Valuation & Profit Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab(stats.missingCostSkus > 0 ? 'missing_cost' : 'all')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-amber-300 p-5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Stock Cost (Capital)</span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-xl font-extrabold text-slate-900 mt-3 tabular-nums">
            {formatExactFcfaNumber(stats.totalCostFcfa)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.costTrackedSkus}/{stats.totalSkus} SKUs costed
            {stats.missingCostSkus > 0 && (
              <span className="text-amber-700 font-semibold"> · {stats.missingCostSkus} missing</span>
            )}
          </p>
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Retail Stock Value</span>
            <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-xl font-extrabold text-slate-900 mt-3 tabular-nums">
            {formatExactFcfaNumber(stats.totalRetailFcfa)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.totalUnits.toLocaleString()} units across {stats.totalSkus} SKUs
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Expected Gross Profit</span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p
            className={`font-display text-xl font-extrabold mt-3 tabular-nums ${
              stats.expectedProfitFcfa < 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {stats.costTrackedSkus > 0
              ? `${stats.expectedProfitFcfa >= 0 ? '+' : ''}${formatExactFcfaNumber(stats.expectedProfitFcfa)}`
              : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.avgMarginPct !== null
              ? `Average margin: ${stats.avgMarginPct}% on costed stock`
              : 'Enter product costs below to see profit'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Stock Alerts</span>
            <span className="w-8 h-8 rounded-xl bg-rose-50 text-[#E11D48] flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('healthy')}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold tabular-nums cursor-pointer"
            >
              {stats.healthy} Healthy
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('low')}
              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-extrabold tabular-nums cursor-pointer"
            >
              {stats.low} Low
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sold_out')}
              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-[#E11D48] text-xs font-extrabold tabular-nums cursor-pointer"
            >
              {stats.soldOut} Out
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            {stats.totalWatchers} waiting restock alerts
          </p>
        </div>
      </div>

      {/* Visual Stock Health Distribution Bar & Quick Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-extrabold text-slate-900">
              Abidjan Fulfillment Hub — Inventory, Cost &amp; Profit Control
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your private purchase cost (FCFA) on any item below to calculate live unit profit,
              margin %, and total invested capital. Costs are never shown to customers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-[#1D4ED8] text-xs font-bold text-slate-800 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Export Inventory CSV</span>
            </button>
            {stats.low > 0 && (
              <button
                type="button"
                onClick={onBulkRestockLowStock}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Restock Low Stock (+20)</span>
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
          <span className="inline-flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            <span>
              Costed: {stats.costTrackedSkus}/{stats.totalSkus} SKUs
            </span>
          </span>
        </div>
      </div>

      {/* Filter Tabs + Category + Sort + Search */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: `All SKUs (${stats.totalSkus})` },
              { id: 'missing_cost', label: `Missing Cost (${stats.missingCostSkus})` },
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
                  : tab.id === 'missing_cost' && stats.missingCostSkus > 0
                    ? 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKU, barcode, product, brand..."
              className="w-full h-9 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          >
            <option value="all">All Categories</option>
            {categoryOptions.map(([slug, name]) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort inventory"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as InventorySort)}
            className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          >
            <option value="default">Sort: Catalog Order</option>
            <option value="missing_cost">Sort: Missing Cost First</option>
            <option value="lowest_stock">Sort: Lowest Stock First</option>
            <option value="highest_cost">Sort: Highest Stock Cost</option>
            <option value="highest_margin">Sort: Highest Profit Margin</option>
            <option value="alpha">Sort: Name A → Z</option>
          </select>
        </div>
      </div>

      {/* Inventory & Cost Cards Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto mb-3" />
          <p className="font-display text-base font-bold text-slate-900">
            No products in this inventory filter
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

            const savedSellFcfa = toFCFA(product.price, fcfaRate);
            const savedCostFcfa =
              typeof product.costPrice === 'number' && product.costPrice > 0
                ? toFCFA(product.costPrice, fcfaRate)
                : 0;

            const costInputVal =
              costDrafts[product.id] !== undefined
                ? costDrafts[product.id]
                : savedCostFcfa > 0
                  ? String(savedCostFcfa)
                  : '';
            const sellInputVal =
              priceDrafts[product.id] !== undefined
                ? priceDrafts[product.id]
                : String(savedSellFcfa);

            const liveCostFcfa = parseNumericDigits(costInputVal);
            const liveSellFcfa = parseNumericDigits(sellInputVal) || savedSellFcfa;
            const hasDirtyPricing =
              (costDrafts[product.id] !== undefined && liveCostFcfa !== savedCostFcfa) ||
              (priceDrafts[product.id] !== undefined &&
                liveSellFcfa > 0 &&
                liveSellFcfa !== savedSellFcfa);

            const unitProfitFcfa = liveCostFcfa > 0 ? liveSellFcfa - liveCostFcfa : null;
            const marginPct =
              unitProfitFcfa !== null && liveSellFcfa > 0
                ? Math.round((unitProfitFcfa / liveSellFcfa) * 1000) / 10
                : null;
            const stockCostTotal = liveCostFcfa > 0 ? qty * liveCostFcfa : null;
            const stockRetailTotal = qty * liveSellFcfa;
            const stockProfitTotal = unitProfitFcfa !== null ? qty * unitProfitFcfa : null;

            return (
              <div
                key={product.id}
                className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition-all ${
                  !isAvailable
                    ? 'bg-rose-50/35 border-rose-200'
                    : isLow
                      ? 'bg-amber-50/30 border-amber-200'
                      : 'bg-white border-slate-200'
                }`}
              >
                {/* Product Header */}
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
                      {savedCostFcfa === 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900">
                          Cost Not Set
                        </span>
                      )}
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
                      <span>{product.categoryName}</span>
                      {product.sku && <span className="font-mono text-[10px]">{product.sku}</span>}
                    </div>
                  </div>
                </div>

                {/* Inline Product Cost & Profit Calculator Panel (Admin Only) */}
                <div className="rounded-xl bg-[#F8FAFF] border border-blue-100/90 p-3 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-800 mb-1">
                        Cost Price (FCFA)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={costInputVal}
                        onChange={(e) =>
                          setCostDrafts((prev) => ({ ...prev, [product.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveInlinePricing(product);
                          }
                        }}
                        placeholder="Enter cost..."
                        aria-label={`Cost price in FCFA for ${product.name}`}
                        className="w-full h-8 px-2.5 rounded-lg bg-white border border-amber-200 text-xs font-extrabold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Selling Price (FCFA)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={sellInputVal}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({ ...prev, [product.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveInlinePricing(product);
                          }
                        }}
                        aria-label={`Selling price in FCFA for ${product.name}`}
                        className="w-full h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-extrabold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>

                    {onUpdateProductCostAndPrice && (
                      <button
                        type="button"
                        onClick={() => handleSaveInlinePricing(product)}
                        disabled={!hasDirtyPricing}
                        className={`h-8 px-3 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                          savedFlashId === product.id
                            ? 'bg-emerald-600 text-white'
                            : hasDirtyPricing
                              ? 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {savedFlashId === product.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Live Unit Profit, Margin & Stock Valuation Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-100/70 text-[11px]">
                    {unitProfitFcfa !== null && marginPct !== null ? (
                      <>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span
                            className={`font-extrabold tabular-nums ${
                              unitProfitFcfa <= 0
                                ? 'text-rose-600'
                                : marginPct < 15
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            Profit/unit: {unitProfitFcfa >= 0 ? '+' : ''}
                            {formatExactFcfaNumber(unitProfitFcfa)} ({marginPct}%)
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-600 tabular-nums">
                          <span>
                            Stock Cost: <strong className="text-slate-900">{formatExactFcfaNumber(stockCostTotal || 0)}</strong>
                          </span>
                          <span>
                            Est. Profit:{' '}
                            <strong
                              className={
                                (stockProfitTotal || 0) < 0 ? 'text-rose-600' : 'text-emerald-700'
                              }
                            >
                              {(stockProfitTotal || 0) >= 0 ? '+' : ''}
                              {formatExactFcfaNumber(stockProfitTotal || 0)}
                            </strong>
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                        <span className="text-amber-700 font-semibold">
                          Enter Cost Price above to calculate profit &amp; margin
                        </span>
                        <span className="text-slate-600 tabular-nums">
                          Retail Value:{' '}
                          <strong className="text-slate-900">
                            {formatExactFcfaNumber(stockRetailTotal)}
                          </strong>
                        </span>
                      </div>
                    )}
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

                  <div className="flex flex-wrap items-center gap-1.5">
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
