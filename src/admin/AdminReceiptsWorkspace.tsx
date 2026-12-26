import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Mail,
  MapPin,
  Maximize2,
  Minimize2,
  Printer,
  Receipt,
  Search,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { OrderRecord, SiteSettings } from '../types/marketplace';
import {
  buildWhatsAppUrl,
  formatFCFA,
  formatPolicyDuration,
  normalizePolicyUnit,
} from '../utils/marketplaceStorage';
import { WhatsAppIcon } from './AdminCustomersWorkspace';

interface AdminReceiptsWorkspaceProps {
  orders: OrderRecord[];
  settings: SiteSettings;
  initialReceiptOrderId?: string | null;
  onClearInitialReceipt?: () => void;
  onSelectReceiptOrder?: (orderId: string) => void;
}

type PrintFormat = 'a4' | 'thermal';

/** Deterministic geometric verification matrix SVG derived from receipt reference & RCCM */
const ReceiptVerificationMatrix: React.FC<{ seed: string; size?: number }> = ({
  seed,
  size = 64,
}) => {
  const cells = useMemo(() => {
    const grid = 9;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const list: { x: number; y: number }[] = [];
    for (let y = 0; y < grid; y++) {
      for (let x = 0; x < grid; x++) {
        const isCornerFinder =
          (x < 3 && y < 3) || (x >= grid - 3 && y < 3) || (x < 3 && y >= grid - 3);
        if (isCornerFinder) {
          const isOuter =
            x === 0 ||
            y === 0 ||
            x === grid - 1 ||
            y === grid - 1 ||
            x === 2 ||
            y === 2 ||
            x === grid - 3 ||
            y === grid - 3;
          const isCenter =
            (x === 1 && y === 1) || (x === grid - 2 && y === 1) || (x === 1 && y === grid - 2);
          if (isOuter || isCenter) list.push({ x, y });
          continue;
        }
        const bit = ((hash >>> ((x * 7 + y * 13) % 24)) ^ (x * 3 + y * 5)) & 1;
        if (bit === 1) list.push({ x, y });
      }
    }
    return list;
  }, [seed]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 9 9"
      aria-label="Receipt verification code"
      className="shrink-0 text-slate-900"
    >
      <rect width="9" height="9" fill="#FFFFFF" />
      {cells.map((c, idx) => (
        <rect key={idx} x={c.x} y={c.y} width="0.86" height="0.86" rx="0.12" fill="currentColor" />
      ))}
    </svg>
  );
};

export const AdminReceiptsWorkspace: React.FC<AdminReceiptsWorkspaceProps> = ({
  orders,
  settings,
  initialReceiptOrderId = null,
  onClearInitialReceipt,
  onSelectReceiptOrder,
}) => {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(initialReceiptOrderId);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'cod' | 'mobile' | 'card'>('all');

  // Interactive Print Preview State
  const [printPreviewMode, setPrintPreviewMode] = useState(false);
  const [printFormat, setPrintFormat] = useState<PrintFormat>('a4');
  const [previewZoom, setPreviewZoom] = useState<number>(100);
  const [showTvaBreakdown, setShowTvaBreakdown] = useState<boolean>(true);
  const [showSignatureBlock, setShowSignatureBlock] = useState<boolean>(true);
  const [showVerificationSeal, setShowVerificationSeal] = useState<boolean>(true);

  useEffect(() => {
    setSelectedOrderId(initialReceiptOrderId);
  }, [initialReceiptOrderId]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const selectedOrderIndex = useMemo(
    () => (selectedOrderId ? orders.findIndex((o) => o.id === selectedOrderId) : -1),
    [orders, selectedOrderId]
  );

  const filteredReceipts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (paymentFilter === 'cod' && !o.paymentMethod.toLowerCase().includes('delivery'))
        return false;
      if (paymentFilter === 'mobile' && !o.paymentMethod.toLowerCase().includes('mobile'))
        return false;
      if (paymentFilter === 'card' && !o.paymentMethod.toLowerCase().includes('card'))
        return false;

      if (q) {
        const recCode = `rec-${o.id}`.toLowerCase();
        if (
          !o.id.toLowerCase().includes(q) &&
          !recCode.includes(q) &&
          !o.customerName.toLowerCase().includes(q) &&
          !o.customerId.toLowerCase().includes(q) &&
          !o.phone.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [orders, searchQuery, paymentFilter]);

  const totalReceiptVolumeBase = useMemo(
    () => orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [orders]
  );

  const openReceipt = (orderId: string, launchPreview = false) => {
    setSelectedOrderId(orderId);
    setPrintPreviewMode(launchPreview);
    onSelectReceiptOrder?.(orderId);
  };

  const closeReceipt = () => {
    setPrintPreviewMode(false);
    setSelectedOrderId(null);
    onClearInitialReceipt?.();
  };

  const rccmCode = (settings.rccmTaxId || 'CI-ABJ-2026-B-14892').trim() || 'CI-ABJ-2026-B-14892';
  const storeName = (settings.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const storeInitial = storeName.charAt(0).toUpperCase() || 'G';

  const buildWhatsAppReceiptLink = (order: OrderRecord) => {
    const itemsText = order.items
      .map(
        (i) =>
          `• ${i.quantity}x ${i.name} — ${formatFCFA(i.price * i.quantity, settings.fcfaRate)}`
      )
      .join('\n');
    const msg = [
      `REÇU OFFICIEL — ${storeName}`,
      `Référence : REC-${order.id}`,
      `RCCM (Côte d'Ivoire) : ${rccmCode}`,
      `Date : ${order.date}`,
      `Client : ${order.customerName} (${order.customerId})`,
      `Statut : ${order.status}`,
      '',
      itemsText,
      '',
      `Livraison : ${
        order.deliveryFee === 0 ? 'Gratuite' : formatFCFA(order.deliveryFee, settings.fcfaRate)
      }`,
      `TOTAL TTC (TVA 18% incl.) : ${formatFCFA(order.total, settings.fcfaRate)}`,
      `Paiement : ${order.paymentMethod}`,
      '',
      `${settings.locationMainHub} · ${settings.city}, ${settings.country}`,
      `Merci pour votre confiance !`,
    ].join('\n');
    return buildWhatsAppUrl(order.phone, msg);
  };

  // =========================================================================
  // RENDER HELPER: OFFICIAL BRANDED CÔTE D'IVOIRE RECEIPT DOCUMENT
  // =========================================================================
  const renderReceiptDocument = (order: OrderRecord) => {
    const receiptNo = `REC-${order.id}`;
    const isPaid =
      order.status === 'Done' || !order.paymentMethod.toLowerCase().includes('delivery');
    const totalFcfa = Math.round((Number(order.total) || 0) * settings.fcfaRate);
    const amountHtBase = (Number(order.total) || 0) / 1.18;
    const tvaAmountBase = (Number(order.total) || 0) - amountHtBase;
    const verificationCode = `CI-${order.id.replace(/[^A-Z0-9]/gi, '').slice(-6).toUpperCase()}-${rccmCode
      .replace(/[^A-Z0-9]/gi, '')
      .slice(-5)
      .toUpperCase()}`;

    // -----------------------------------------------------------------------
    // FORMAT 2: 80mm THERMAL POS RECEIPT SLIP
    // -----------------------------------------------------------------------
    if (printFormat === 'thermal') {
      return (
        <div
          className="receipt-print-sheet mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden text-slate-900 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.18)]"
          style={{
            width: '340px',
            transform: `scale(${previewZoom / 100})`,
            transformOrigin: 'top center',
          }}
        >
          {/* Subtle Côte d'Ivoire Tricolore Top Rule */}
          <div className="h-1 w-full flex">
            <span className="flex-1 bg-[#F77F00]" />
            <span className="flex-1 bg-white" />
            <span className="flex-1 bg-[#009E60]" />
          </div>

          <div className="p-5 font-mono text-[11px] leading-relaxed">
            <div className="text-center pb-4 border-b border-dashed border-slate-300">
              <div className="w-8 h-8 rounded-lg bg-[#1D4ED8] text-white font-display font-extrabold text-sm flex items-center justify-center mx-auto mb-2">
                {storeInitial}
              </div>
              <p className="font-display text-sm font-extrabold text-slate-900 uppercase tracking-tight">
                {storeName}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">{settings.locationMainHub}</p>
              <p className="text-[10px] text-slate-500">{settings.locationAddress}</p>
              <p className="text-[10px] text-slate-600 mt-1">
                Tél: {settings.whatsappPhone}
              </p>
              <div className="mt-2.5 pt-2 border-t border-slate-100 text-[10px] text-slate-700">
                <p className="font-bold">RCCM : {rccmCode}</p>
                <p className="text-slate-500">
                  {settings.city}, {settings.country} · TVA 18% Incl.
                </p>
              </div>
            </div>

            <div className="py-3 border-b border-dashed border-slate-300 space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span className="text-slate-500">REÇU N°</span>
                <span className="font-bold text-slate-900">{receiptNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">DATE</span>
                <span className="tabular-nums">{order.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">CLIENT</span>
                <span className="font-bold truncate max-w-[180px]">{order.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ID CLIENT</span>
                <span>{order.customerId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">PAIEMENT</span>
                <span className="truncate max-w-[180px]">{order.paymentMethod}</span>
              </div>
            </div>

            <div className="py-3 border-b border-dashed border-slate-300 space-y-2.5">
              {order.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`}>
                  <p className="font-bold text-slate-900 leading-snug">{item.name}</p>
                  <div className="flex justify-between text-[10px] text-slate-600 tabular-nums mt-0.5">
                    <span>
                      {item.quantity} × {formatFCFA(item.price, settings.fcfaRate)}
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatFCFA(item.price * item.quantity, settings.fcfaRate)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="py-3 border-b border-dashed border-slate-300 space-y-1 tabular-nums text-[10px]">
              <div className="flex justify-between text-slate-600">
                <span>Sous-total</span>
                <span>{formatFCFA(order.subtotal, settings.fcfaRate)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Remise {order.promoCode ? `(${order.promoCode})` : ''}</span>
                  <span>-{formatFCFA(order.discountAmount, settings.fcfaRate)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Livraison ({settings.city})</span>
                <span>
                  {order.deliveryFee === 0
                    ? 'Gratuite'
                    : formatFCFA(order.deliveryFee, settings.fcfaRate)}
                </span>
              </div>
              {showTvaBreakdown && (
                <>
                  <div className="flex justify-between text-slate-500 pt-1">
                    <span>Montant HT</span>
                    <span>{formatFCFA(amountHtBase, settings.fcfaRate)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>TVA 18% (CI)</span>
                    <span>{formatFCFA(tvaAmountBase, settings.fcfaRate)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-xs font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                <span>TOTAL TTC</span>
                <span className="text-[#1D4ED8]">{totalFcfa.toLocaleString('fr-FR')} FCFA</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500 pt-0.5">
                <span>Statut</span>
                <span className="font-bold text-slate-800">
                  {isPaid ? 'PAYÉ / VÉRIFIÉ' : 'PAIEMENT À LA LIVRAISON'}
                </span>
              </div>
            </div>

            {showVerificationSeal && (
              <div className="pt-4 flex flex-col items-center text-center gap-1.5">
                <div className="p-1.5 border border-slate-200 rounded-lg bg-white">
                  <ReceiptVerificationMatrix seed={`${receiptNo}-${rccmCode}`} size={56} />
                </div>
                <p className="text-[9px] text-slate-500">CODE: {verificationCode}</p>
              </div>
            )}

            <div className="pt-3 mt-3 border-t border-dashed border-slate-200 text-center text-[9.5px] text-slate-500 space-y-0.5">
              <p className="font-bold text-slate-700">
                Garantie{' '}
                {formatPolicyDuration(
                  settings.warrantyMonths,
                  normalizePolicyUnit(settings.warrantyUnit, 'months'),
                  { lang: 'fr' }
                )}{' '}
                · Retour{' '}
                {formatPolicyDuration(
                  settings.refundPolicyDays,
                  normalizePolicyUnit(settings.refundPolicyUnit, 'days'),
                  { lang: 'fr' }
                )}
              </p>
              <p>{settings.supportEmail}</p>
              <p>Merci pour votre commande chez {storeName} !</p>
            </div>
          </div>
        </div>
      );
    }

    // -----------------------------------------------------------------------
    // FORMAT 1: EXECUTIVE A4 OFFICIAL CÔTE D'IVOIRE INVOICE / RECEIPT
    // -----------------------------------------------------------------------
    return (
      <div
        className="receipt-print-sheet max-w-[820px] mx-auto bg-white rounded-2xl border border-slate-200 overflow-hidden text-slate-900 shadow-[0_22px_50px_-28px_rgba(15,23,42,0.18)]"
        style={{
          transform: `scale(${previewZoom / 100})`,
          transformOrigin: 'top center',
        }}
      >
        {/* Crisp 3px Côte d'Ivoire Institutional Tricolore Stripe */}
        <div className="h-1 w-full flex">
          <span className="flex-1 bg-[#F77F00]" />
          <span className="flex-1 bg-white" />
          <span className="flex-1 bg-[#009E60]" />
        </div>

        {/* 1. BRANDED DOCUMENT HEADER */}
        <div className="px-6 sm:px-9 py-7 border-b border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-6 bg-white">
          <div className="space-y-2.5 max-w-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1D4ED8] text-white font-display font-extrabold text-lg flex items-center justify-center shrink-0">
                {storeInitial}
              </div>
              <div>
                <h2 className="font-display text-xl font-extrabold tracking-tight text-slate-900 leading-tight">
                  {storeName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {settings.storeTagline || 'Verified Multi-Category Marketplace'}
                </p>
              </div>
            </div>

            <div className="text-xs text-slate-600 space-y-0.5 pt-1">
              <p className="font-semibold text-slate-800">{settings.locationMainHub}</p>
              <p>{settings.locationAddress}</p>
              <p className="text-slate-500 tabular-nums">
                {settings.whatsappPhone} · {settings.supportEmail}
              </p>
            </div>
          </div>

          <div className="sm:text-right space-y-1.5 shrink-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#1D4ED8]">
              Facture / Reçu Officiel
            </p>
            <p className="font-mono text-xl font-extrabold text-slate-900 tracking-tight tabular-nums">
              {receiptNo}
            </p>
            <div className="text-xs text-slate-500 space-y-0.5 tabular-nums pt-0.5">
              <p>
                Order Ref: <span className="font-mono font-semibold text-slate-800">#{order.id}</span>
              </p>
              <p>
                Issued: <span className="font-semibold text-slate-800">{order.date}</span>
              </p>
              <p
                className={`inline-flex items-center gap-1.5 font-semibold pt-1 ${
                  isPaid ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                <BadgeCheck className="w-3.5 h-3.5" />
                <span>{isPaid ? 'Verified Payment (Paid)' : 'Pay on Delivery (FCFA)'}</span>
              </p>
            </div>
          </div>
        </div>

        {/* 2. CÔTE D'IVOIRE RCCM & FISCAL REGISTRATION METADATA STRIP */}
        <div className="px-6 sm:px-9 py-4 bg-[#F4F8FF] border-b border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              <Building2 className="w-3 h-3 text-[#1D4ED8] shrink-0" />
              <span>RCCM Côte d&apos;Ivoire</span>
            </p>
            <p className="font-mono text-xs font-bold text-slate-900 mt-1 truncate tabular-nums">
              {rccmCode}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-slate-500">Greffe / Jurisdiction</p>
            <p className="text-xs font-semibold text-slate-900 mt-1 truncate">
              {settings.city}, {settings.country}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-slate-500">Régime Fiscal (DGI)</p>
            <p className="text-xs font-semibold text-slate-900 mt-1 truncate">
              TVA 18% Incluse (TTC)
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-slate-500">Devise / Exchange Rate</p>
            <p className="font-mono text-xs font-semibold text-slate-900 mt-1 truncate tabular-nums">
              XOF ({settings.currencySymbol}) · 1$ = {settings.fcfaRate}
            </p>
          </div>
        </div>

        {/* 3. CUSTOMER & DELIVERY INFORMATION */}
        <div className="px-6 sm:px-9 py-6 grid grid-cols-1 sm:grid-cols-2 gap-6 border-b border-slate-200">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-slate-400">Facturé à · Billed To</p>
            <p className="font-display text-base font-bold text-slate-900">{order.customerName}</p>
            <p className="text-xs font-mono font-semibold text-[#1D4ED8] tabular-nums">
              Customer ID: {order.customerId}
            </p>
            <p className="text-xs text-slate-600 tabular-nums">{order.phone}</p>
            {order.email && <p className="text-xs text-slate-500">{order.email}</p>}
          </div>

          <div className="space-y-1 sm:text-right">
            <p className="text-[11px] font-semibold text-slate-400">
              Livraison &amp; Règlement · Delivery &amp; Payment
            </p>
            <p className="text-xs font-semibold text-slate-900 inline-flex sm:justify-end items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
              <span>
                {order.street}, {order.city}
              </span>
            </p>
            <p className="text-xs text-slate-600">{order.paymentMethod}</p>
            <p className="text-xs text-slate-500">
              Order Stage: <span className="font-semibold text-slate-800">{order.status}</span>
            </p>
          </div>
        </div>

        {/* 4. ITEMIZED LINE-ITEM LEDGER */}
        <div className="px-6 sm:px-9 py-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                <th className="pb-3 w-8">#</th>
                <th className="pb-3">Article / Description</th>
                <th className="pb-3 text-center w-16">Qty</th>
                <th className="pb-3 text-right">Unit Price ({settings.currencySymbol})</th>
                <th className="pb-3 text-right">Amount ({settings.currencySymbol})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {order.items.map((item, idx) => (
                <tr key={`${item.productId}-${idx}`}>
                  <td className="py-3.5 font-mono text-slate-400 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {item.brand} · Factory-Sealed Authentic · SKU {item.productId.toUpperCase()}
                    </p>
                  </td>
                  <td className="py-3.5 text-center font-mono font-semibold text-slate-800 tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-3.5 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                    {formatFCFA(item.price, settings.fcfaRate)}
                  </td>
                  <td className="py-3.5 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatFCFA(item.price * item.quantity, settings.fcfaRate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* 5. TOTALS + TVA 18% BREAKDOWN + VERIFICATION MATRIX */}
          <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
            <div className="sm:col-span-6 space-y-3">
              {showVerificationSeal && (
                <div className="flex items-center gap-3.5">
                  <div className="p-2 rounded-xl border border-slate-200 bg-white shrink-0">
                    <ReceiptVerificationMatrix seed={`${receiptNo}-${rccmCode}`} size={64} />
                  </div>
                  <div className="text-[11px] text-slate-500 space-y-0.5">
                    <p className="font-semibold text-slate-800">Official Receipt Verification</p>
                    <p className="font-mono text-[10.5px] text-slate-600 tabular-nums">
                      Code: {verificationCode}
                    </p>
                    <p className="font-mono text-[10.5px] text-slate-500 tabular-nums">
                      RCCM: {rccmCode}
                    </p>
                  </div>
                </div>
              )}

              <div className="text-[11px] text-slate-500 leading-relaxed space-y-1">
                <p className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    {formatPolicyDuration(
                      settings.warrantyMonths,
                      normalizePolicyUnit(settings.warrantyUnit, 'months'),
                      { hyphenated: true }
                    )}{' '}
                    Official Warranty ·{' '}
                    {formatPolicyDuration(
                      settings.refundPolicyDays,
                      normalizePolicyUnit(settings.refundPolicyUnit, 'days'),
                      { hyphenated: true }
                    )}{' '}
                    Return Policy
                  </span>
                </p>
                <p>
                  Keep this official Côte d&apos;Ivoire receipt for warranty service and showroom
                  verification at {settings.locationMainHub}.
                </p>
              </div>
            </div>

            <div className="sm:col-span-6 sm:pl-6 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatFCFA(order.subtotal, settings.fcfaRate)}
                </span>
              </div>

              {order.discountAmount > 0 && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>Discount {order.promoCode ? `(${order.promoCode})` : ''}</span>
                  <span className="font-mono font-bold tabular-nums">
                    -{formatFCFA(order.discountAmount, settings.fcfaRate)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-slate-600">
                <span>Delivery ({settings.city})</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {order.deliveryFee === 0
                    ? 'Free'
                    : formatFCFA(order.deliveryFee, settings.fcfaRate)}
                </span>
              </div>

              {showTvaBreakdown && (
                <div className="pt-2 mt-2 border-t border-dashed border-slate-200 space-y-1.5 text-[11px] text-slate-500">
                  <div className="flex items-center justify-between">
                    <span>Montant Hors Taxe (HT)</span>
                    <span className="font-mono tabular-nums">
                      {formatFCFA(amountHtBase, settings.fcfaRate)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>TVA Côte d&apos;Ivoire (18%)</span>
                    <span className="font-mono tabular-nums">
                      {formatFCFA(tvaAmountBase, settings.fcfaRate)}
                    </span>
                  </div>
                </div>
              )}

              <div className="pt-3 mt-2 border-t border-slate-900/15 flex items-baseline justify-between">
                <div>
                  <span className="font-display text-sm font-extrabold text-slate-900">
                    Total TTC ({settings.currencySymbol})
                  </span>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Devise : Franc CFA (XOF · Côte d&apos;Ivoire)
                  </p>
                </div>
                <span className="font-display text-xl font-extrabold text-[#1D4ED8] tabular-nums">
                  {totalFcfa.toLocaleString('fr-FR')} {settings.currencySymbol}
                </span>
              </div>
            </div>
          </div>

          {/* 6. OPTIONAL OFFICIAL STAMP & DUAL SIGNATURE FOOTER */}
          {showSignatureBlock && (
            <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div className="space-y-3">
                <p className="text-[11px] font-semibold text-slate-500">
                  Cachet &amp; Signature — Direction ({storeName})
                </p>
                <div className="inline-flex flex-col border border-dashed border-blue-300 rounded-xl px-4 py-2.5 text-[#1D4ED8]">
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider">
                    {storeName}
                  </span>
                  <span className="font-mono text-[10px] text-slate-600 mt-0.5">
                    RCCM {rccmCode}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {settings.city} · {settings.country}
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between sm:text-right">
                <p className="text-[11px] font-semibold text-slate-500">
                  Signature Client / Bon pour réception
                </p>
                <div className="mt-10 sm:ml-auto w-56 border-b border-slate-300 pb-1 text-[11px] text-slate-400">
                  {order.customerName}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 7. DOCUMENT LEGAL FOOTER */}
        <div className="px-6 sm:px-9 py-3.5 bg-[#F4F8FF] border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10.5px] text-slate-500">
          <span className="font-medium text-slate-600">
            {storeName} · {settings.locationMainHub}, {settings.city}, {settings.country}
          </span>
          <span className="font-mono text-slate-500 tabular-nums">
            RCCM: {rccmCode} · {settings.whatsappPhone}
          </span>
        </div>
      </div>
    );
  };

  // =========================================================================
  // VIEW B: OFFICIAL PRINTABLE CÔTE D'IVOIRE RECEIPT + INTERACTIVE PRINT PREVIEW
  // =========================================================================
  if (selectedOrder) {
    const receiptNo = `REC-${selectedOrder.id}`;
    const hasPrev = selectedOrderIndex > 0;
    const hasNext = selectedOrderIndex >= 0 && selectedOrderIndex < orders.length - 1;

    const previewToolbar = (
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 space-y-3 print:hidden no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={closeReceipt}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Receipts</span>
            </button>

            {orders.length > 1 && (
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  disabled={!hasPrev}
                  aria-label="Previous receipt"
                  onClick={() => hasPrev && openReceipt(orders[selectedOrderIndex - 1].id, printPreviewMode)}
                  className="h-9 w-8 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2.5 text-[11px] font-mono font-semibold text-slate-600 tabular-nums border-x border-slate-200">
                  {selectedOrderIndex + 1} / {orders.length}
                </span>
                <button
                  type="button"
                  disabled={!hasNext}
                  aria-label="Next receipt"
                  onClick={() => hasNext && openReceipt(orders[selectedOrderIndex + 1].id, printPreviewMode)}
                  className="h-9 w-8 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Paper Format Segmented Control */}
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setPrintFormat('a4')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  printFormat === 'a4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>A4 Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('thermal')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  printFormat === 'thermal'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Receipt className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>80mm POS</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Zoom Controls */}
            <div className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                aria-label="Zoom out preview"
                onClick={() => setPreviewZoom((z) => Math.max(75, z - 10))}
                className="h-9 w-8 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewZoom(100)}
                title="Reset zoom to 100%"
                className="px-2.5 h-9 text-[11px] font-mono font-semibold text-slate-700 border-x border-slate-200 hover:bg-slate-50 tabular-nums cursor-pointer"
              >
                {previewZoom}%
              </button>
              <button
                type="button"
                aria-label="Zoom in preview"
                onClick={() => setPreviewZoom((z) => Math.min(120, z + 10))}
                className="h-9 w-8 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPrintPreviewMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                printPreviewMode
                  ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              {printPreviewMode ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Preview</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>Print Preview</span>
                </>
              )}
            </button>

            <a
              href={buildWhatsAppReceiptLink(selectedOrder)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>

            {selectedOrder.email && (
              <a
                href={`mailto:${encodeURIComponent(selectedOrder.email)}?subject=${encodeURIComponent(
                  `Official Receipt ${receiptNo} — ${storeName}`
                )}`}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
              >
                <Mail className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span className="hidden md:inline">Email</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>

        {/* Live Document Option Toggles */}
        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showTvaBreakdown}
                onChange={(e) => setShowTvaBreakdown(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#1D4ED8] rounded cursor-pointer"
              />
              <span>TVA 18% Tax Breakdown</span>
            </label>
            <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showVerificationSeal}
                onChange={(e) => setShowVerificationSeal(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#1D4ED8] rounded cursor-pointer"
              />
              <span>Verification Matrix</span>
            </label>
            {printFormat === 'a4' && (
              <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showSignatureBlock}
                  onChange={(e) => setShowSignatureBlock(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#1D4ED8] rounded cursor-pointer"
                />
                <span>Official Stamp &amp; Signatures</span>
              </label>
            )}
          </div>

          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
            {printFormat === 'a4' ? 'A4 Sheet · 210 × 297 mm' : 'Thermal Roll · 80 mm'} · RCCM{' '}
            {rccmCode}
          </span>
        </div>
      </div>
    );

    // Focused Full-Screen Interactive Print Preview Desk
    if (printPreviewMode) {
      return (
        <div className="fixed inset-0 z-50 bg-slate-100/95 backdrop-blur-sm overflow-y-auto print:static print:bg-white print:overflow-visible">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-5 print:p-0 print:max-w-none">
            {previewToolbar}
            <div className="py-2 pb-16 print:p-0">{renderReceiptDocument(selectedOrder)}</div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        {previewToolbar}
        <div className="rounded-3xl bg-[#F4F8FF] border border-slate-200/80 p-4 sm:p-8 overflow-x-auto print:p-0 print:bg-white print:border-0">
          {renderReceiptDocument(selectedOrder)}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW A: RECEIPT MANAGEMENT LEDGER
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Receipt KPI & Côte d'Ivoire Fiscal Identity Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500">Total Receipts Issued</p>
          <p className="font-display text-2xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {orders.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            A4 official invoices &amp; 80mm POS slips ready
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold text-slate-500">Total Receipt Volume (FCFA)</p>
          <p className="font-display text-xl font-extrabold text-[#1D4ED8] mt-2 tabular-nums">
            {formatFCFA(totalReceiptVolumeBase, settings.fcfaRate)}
          </p>
          <p className="text-[11px] font-mono text-slate-500 mt-1">
            TVA 18% Incluse · Franc CFA (XOF)
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-500">Côte d&apos;Ivoire RCCM Entity</p>
            <span className="inline-flex w-4 h-3 rounded-[2px] overflow-hidden shrink-0 ring-1 ring-slate-200">
              <span className="flex-1 bg-[#F77F00]" />
              <span className="flex-1 bg-white" />
              <span className="flex-1 bg-[#009E60]" />
            </span>
          </div>
          <p className="font-mono text-sm font-extrabold text-slate-900 mt-2 tabular-nums">
            {rccmCode}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 truncate">
            {storeName} · {settings.city}, {settings.country}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {(
            [
              { id: 'all', label: 'All Receipts' },
              { id: 'mobile', label: 'Mobile Money (Wave / Orange / MTN)' },
              { id: 'cod', label: 'Cash on Delivery' },
              { id: 'card', label: 'Card' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPaymentFilter(f.id)}
              className={`px-3.5 h-9 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                paymentFilter === f.id
                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search REC-#, customer, phone..."
            className="w-full h-9 pl-9 pr-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>
      </div>

      {/* Receipts Table / List */}
      {filteredReceipts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Receipt className="w-9 h-9 text-slate-300 mx-auto mb-3" />
          <p className="font-display text-base font-bold text-slate-900">
            {orders.length === 0 ? 'No receipts generated yet' : 'No matching receipts'}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Every order placed on the Storefront automatically generates an official Côte d&apos;Ivoire
            FCFA receipt with RCCM tax metadata ready for Print Preview or WhatsApp delivery.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
          {filteredReceipts.map((order) => {
            const statusTextClass =
              order.status === 'Done'
                ? 'text-emerald-700'
                : order.status === 'Order Placed'
                  ? 'text-amber-700'
                  : 'text-[#1D4ED8]';
            return (
              <div
                key={order.id}
                onClick={() => openReceipt(order.id, false)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openReceipt(order.id, false);
                  }
                }}
                className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F4F8FF] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-extrabold text-slate-900">
                        REC-{order.id}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className={`font-semibold ${statusTextClass}`}>{order.status}</span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">{order.date}</span>
                    </div>
                    <p className="text-xs text-slate-600 truncate mt-0.5">
                      <strong className="text-slate-900">{order.customerName}</strong> ({order.customerId}) ·{' '}
                      {order.paymentMethod}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0">
                  <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums mr-1">
                    {formatFCFA(order.total, settings.fcfaRate)}
                  </span>

                  <a
                    href={buildWhatsAppReceiptLink(order)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="h-8 px-2.5 rounded-lg bg-[#25D366]/12 hover:bg-[#25D366] text-[#128C7E] hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openReceipt(order.id, true);
                    }}
                    className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Print Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openReceipt(order.id, false);
                    }}
                    className="h-8 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3 h-3" />
                    <span>Open</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
