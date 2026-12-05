import React, { useState, useEffect } from 'react';
import { X, Package, CheckCircle2, Search, User, Mail, Send } from 'lucide-react';
import { OrderRecord } from '../types/store';

interface TrackOrderModalProps {
  isOpen: boolean;
  initialOrderId?: string;
  orders: OrderRecord[];
  onClose: () => void;
}

export const TrackOrderModal: React.FC<TrackOrderModalProps> = ({
  isOpen,
  initialOrderId = '',
  orders,
  onClose,
}) => {
  const [queryId, setQueryId] = useState(initialOrderId || 'AG-1042');
  const [matchedOrder, setMatchedOrder] = useState<OrderRecord | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const targetId = initialOrderId || orders[0]?.id || 'AG-1042';
      setQueryId(targetId);
      const found = orders.find((o) => o.id.toLowerCase() === targetId.toLowerCase()) || null;
      setMatchedOrder(found);
      setSearched(true);
    }
  }, [isOpen, initialOrderId, orders]);

  if (!isOpen) return null;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryId.trim().replace(/^#/, '');
    const found = orders.find((o) => o.id.toLowerCase() === cleaned.toLowerCase()) || null;
    setMatchedOrder(found);
    setSearched(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Track Order"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Track Your Order</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2 mb-5">
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value)}
            placeholder="Enter Order ID (e.g. AG-1042)"
            className="flex-1 h-10 px-3.5 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            className="px-4 h-10 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Lookup</span>
          </button>
        </form>

        {searched && matchedOrder ? (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-slate-900">
                Order #{matchedOrder.id}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                <Package className="w-3.5 h-3.5" />
                {matchedOrder.status}
              </span>
            </div>
            <div className="text-xs text-slate-600 space-y-1">
              <p>
                <span className="text-slate-400">Placed:</span> {matchedOrder.date}
              </p>
              <p>
                <span className="text-slate-400">Shipping to:</span> {matchedOrder.address}
              </p>
            </div>
            <div className="border-t border-slate-200 pt-2.5 space-y-1 text-xs">
              {matchedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-slate-700">
                  <span>
                    {item.quantity}× {item.name}
                  </span>
                  <span className="tabular-nums font-medium">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Total</span>
                <span className="tabular-nums">${matchedOrder.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        ) : searched ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 text-center">
            No order found matching <span className="font-mono font-semibold">{queryId}</span>. Try{' '}
            <button
              type="button"
              onClick={() => {
                setQueryId('AG-1042');
                setMatchedOrder(orders.find((o) => o.id === 'AG-1042') || null);
              }}
              className="text-blue-600 font-semibold underline cursor-pointer"
            >
              AG-1042
            </button>
            .
          </div>
        ) : null}
      </div>
    </div>
  );
};

interface AccountModalProps {
  isOpen: boolean;
  userEmail: string | null;
  orders: OrderRecord[];
  onSignIn: (email: string) => void;
  onSignOut: () => void;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  userEmail,
  orders,
  onSignIn,
  onSignOut,
  onClose,
}) => {
  const [emailInput, setEmailInput] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    onSignIn(emailInput.trim());
    setEmailInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Account"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {userEmail ? 'My Account' : 'Sign In to ArcGear'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {userEmail ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                {userEmail[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 truncate">{userEmail}</p>
                <p className="text-xs text-slate-500">ArcGear Member · {orders.length} order(s)</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Recent Orders
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-3 rounded-lg border border-slate-200 text-xs flex items-center justify-between"
                  >
                    <div>
                      <p className="font-mono font-semibold text-slate-900">#{order.id}</p>
                      <p className="text-slate-500">{order.date} · {order.status}</p>
                    </div>
                    <span className="font-bold text-slate-900 tabular-nums">
                      ${order.total.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="w-full h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-slate-600">
              Sign in with your email to access saved hardware, warranty registrations, and order history.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
            >
              Continue
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ isOpen, onClose }) => {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !message.trim()) return;
    setSent(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Support"
      onClick={() => {
        setSent(false);
        onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Hardware Support</h2>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {sent ? (
          <div className="py-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-display text-base font-bold text-slate-900">Ticket Received</h3>
            <p className="text-sm text-slate-600">
              Our specialist team will reply to <span className="font-medium text-slate-900">{email}</span> within 2 business hours.
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setMessage('');
                onClose();
              }}
              className="mt-2 px-5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-slate-600">
              Need help with firmware, switch compatibility, or warranty service? Send a note to our engineers.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
              <textarea
                required
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what hardware you need help with..."
                className="w-full p-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Message</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
