import React, { useState, useEffect } from 'react';
import { X, Search, ShieldCheck } from 'lucide-react';
import { OrderRecord } from '../types/marketplace';
import { OrderTimelineStepper, getOrderStatusMeta } from './OrderTimelineStepper';
import { formatFCFA } from '../utils/marketplaceStorage';
import { ShareLinkButton } from './ShareLinkButton';

interface OrderTrackerModalProps {
  isOpen: boolean;
  orders: OrderRecord[];
  allOrders?: OrderRecord[];
  initialOrderId?: string;
  customerId: string;
  onTrackedOrderChange?: (orderId: string | undefined) => void;
  onClose: () => void;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  isOpen,
  orders,
  allOrders,
  initialOrderId,
  customerId,
  onTrackedOrderChange,
  onClose,
}) => {
  const findOrderByQuery = (raw: string, pool: OrderRecord[]): OrderRecord | null => {
    const cleaned = raw.trim().replace(/^#/, '').toLowerCase();
    if (!cleaned) return null;
    const byId = pool.find((o) => o.id.toLowerCase() === cleaned);
    if (byId) return byId;

    // Also allow lookup by phone number (e.g. 0707932592, +225 07 07 93 25 92)
    const digits = cleaned.replace(/\D/g, '');
    if (digits.length >= 8) {
      const tail = digits.slice(-8);
      return (
        pool.find((o) => {
          const orderDigits = (o.phone || '').replace(/\D/g, '');
          return orderDigits.length >= 8 && (orderDigits === digits || orderDigits.endsWith(tail));
        }) || null
      );
    }
    return null;
  };

  const lookupPool = allOrders && allOrders.length > 0 ? allOrders : orders;
  const [queryId, setQueryId] = useState(initialOrderId || orders[0]?.id || '');
  const [matched, setMatched] = useState<OrderRecord | null>(() => {
    if (initialOrderId) {
      return findOrderByQuery(initialOrderId, lookupPool);
    }
    return orders[0] || null;
  });

  useEffect(() => {
    if (isOpen) {
      const targetId = initialOrderId || orders[0]?.id || '';
      setQueryId(targetId);
      if (targetId) {
        setMatched(findOrderByQuery(targetId, lookupPool));
      } else {
        setMatched(null);
      }
    }
  }, [isOpen, initialOrderId, orders, lookupPool]);

  if (!isOpen) return null;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryId.trim().replace(/^#/, '');
    const found = findOrderByQuery(cleaned, lookupPool);
    setMatched(found);
    onTrackedOrderChange?.(found ? found.id : cleaned || undefined);
  };

  const matchedMeta = matched ? getOrderStatusMeta(matched.status) : null;
  const MatchedIcon = matchedMeta?.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Track Order"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Track Order</h2>
            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Enter your Order ID or phone number for live delivery status</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracker"
            className="p-1.5 rounded-full bg-[#F4F8FF] text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2 mb-4">
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value)}
            placeholder="Order ID (e.g. ORD-4821) or Phone (e.g. 0707...)"
            className="flex-1 h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
          <button
            type="submit"
            className="px-4 h-10 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Track</span>
          </button>
        </form>

        {matched && matchedMeta && MatchedIcon ? (
          <div className="p-4 rounded-2xl bg-[#F4F8FF] space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-mono font-extrabold text-slate-900">#{matched.id}</span>
              <div className="flex items-center gap-2">
                <ShareLinkButton
                  route={{ view: 'orders', trackOrderId: matched.id }}
                  label="Copy Tracking Link"
                  copiedLabel="Copied!"
                  variant="light"
                />
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${matchedMeta.badgeClass}`}
                >
                  <MatchedIcon className="w-3.5 h-3.5" />
                  <span>{matched.status}</span>
                </span>
              </div>
            </div>

            <OrderTimelineStepper status={matched.status} timeline={matched.timeline} compact />

            <div className="space-y-1 text-slate-700 font-medium pt-1">
              {matched.items.map((it, idx) => (
                <p key={idx}>
                  {it.quantity}× {it.name}
                </p>
              ))}
            </div>
            <p className="text-slate-600">
              {matched.street}, {matched.city}
            </p>
            <p className="text-slate-500">Payment: {matched.paymentMethod}</p>
            <div className="pt-2 flex justify-between font-bold text-slate-900">
              <span>Total ({matched.items.reduce((s, i) => s + i.quantity, 0)} items)</span>
              <span className="tabular-nums">{formatFCFA(matched.total)}</span>
            </div>
          </div>
        ) : orders.length > 0 ? (
          <p className="text-xs text-slate-500 text-center py-4 leading-relaxed">
            No order matched that ID or phone number. Try your latest order{' '}
            <button
              type="button"
              onClick={() => {
                setQueryId(orders[0].id);
                setMatched(orders[0]);
              }}
              className="text-[#1D4ED8] font-semibold underline cursor-pointer"
            >
              {orders[0].id}
            </button>
            .
          </p>
        ) : (
          <p className="text-xs text-slate-500 text-center py-4 leading-relaxed">
            Enter your Order ID (e.g. <span className="font-mono font-semibold">ORD-4821</span>) or
            the phone number you used at checkout to follow all 5 delivery steps live.
          </p>
        )}
      </div>
    </div>
  );
};
