import React, { useState } from 'react';
import {
  X,
  Trash2,
  Minus,
  Plus,
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Truck,
  ArrowLeft,
} from 'lucide-react';
import { CartItem, OrderRecord } from '../types/store';
import { ResilientImage } from './ResilientImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onPlaceOrder: (order: Omit<OrderRecord, 'id' | 'date' | 'status'>) => OrderRecord;
  onTrackOrder: (orderId: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
  onTrackOrder,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Card' | 'Apple Pay' | 'Cash on Delivery'>('Card');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + (item.product.price + (item.variant.priceDelta || 0)) * item.quantity,
    0
  );
  const freeShippingThreshold = 99;
  const qualifiesFreeShipping = subtotal >= freeShippingThreshold || subtotal === 0;
  const shippingFee = qualifiesFreeShipping ? 0 : 12;
  const total = subtotal + shippingFee;
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !email.trim() || !address.trim()) {
      setErrorMsg('Please complete your full name, email, and delivery address.');
      return;
    }
    setErrorMsg('');
    const created = onPlaceOrder({
      customerName: customerName.trim(),
      email: email.trim(),
      address: address.trim(),
      paymentMethod,
      items: items.map((item) => ({
        name: item.product.name,
        variant: item.variant.label,
        quantity: item.quantity,
        price: item.product.price + (item.variant.priceDelta || 0),
      })),
      total,
    });
    setConfirmedOrder(created);
    setStep('confirmed');
  };

  const resetAndClose = () => {
    setStep('cart');
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                aria-label="Back to cart"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-bold text-slate-900">
              {step === 'cart' && `Shopping Cart (${items.reduce((s, i) => s + i.quantity, 0)})`}
              {step === 'checkout' && 'Express Checkout'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close cart"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
                  Order #{confirmedOrder.id}
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                  Confirmed — Preparing Shipment
                </h3>
                <p className="text-sm text-slate-600 mt-1.5">
                  Confirmation receipt sent to <span className="font-medium text-slate-900">{confirmedOrder.email}</span>.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Recipient</span>
                  <span className="font-semibold text-slate-900">{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment</span>
                  <span className="font-semibold text-slate-900">{confirmedOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Paid</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    ${confirmedOrder.total.toFixed(2)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-slate-500 block mb-1">Items</span>
                  {confirmedOrder.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-slate-700 py-0.5">
                      <span className="truncate pr-2">
                        {it.quantity}× {it.name}
                      </span>
                      <span className="tabular-nums font-medium">
                        ${(it.price * it.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const id = confirmedOrder.id;
                    resetAndClose();
                    onTrackOrder(id);
                  }}
                  className="w-full h-11 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  Track Order #{confirmedOrder.id}
                </button>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="w-full h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-base font-semibold text-slate-900">
                Your cart is empty
              </p>
              <p className="text-sm text-slate-500 mt-1 max-w-xs">
                Explore mechanical keyboards, studio audio gear, and 4K cinema hardware to build your setup.
              </p>
              <button
                type="button"
                onClick={resetAndClose}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                Browse Hardware
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {/* Free Shipping Progress */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <Truck className="w-3.5 h-3.5 text-blue-600" />
                    {qualifiesFreeShipping
                      ? 'You unlocked Free Express Shipping!'
                      : `Add $${remainingForFree.toFixed(2)} more for Free Shipping`}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#2563EB] transition-all duration-300"
                    style={{ width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Cart Items */}
              <div className="divide-y divide-slate-100">
                {items.map((item) => {
                  const unitPrice = item.product.price + (item.variant.priceDelta || 0);
                  return (
                    <div
                      key={`${item.product.id}-${item.variant.id}`}
                      className="py-4 flex gap-3.5"
                    >
                      <div className="w-20 h-20 rounded-lg bg-[#F4F6F9] shrink-0 overflow-hidden p-1.5">
                        <ResilientImage
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-slate-900 truncate">
                            {item.product.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.product.id, item.variant.id)}
                            aria-label={`Remove ${item.product.name}`}
                            className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {item.variant.label}
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center border border-slate-200 rounded-md h-7">
                            <button
                              type="button"
                              aria-label="Decrease item quantity"
                              onClick={() =>
                                onUpdateQuantity(item.product.id, item.variant.id, -1)
                              }
                              className="w-7 h-full flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase item quantity"
                              onClick={() =>
                                onUpdateQuantity(item.product.id, item.variant.id, 1)
                              }
                              className="w-7 h-full flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-sm font-bold text-slate-900 tabular-nums">
                            ${(unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Jordan Lee"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@studio.io"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 234-5678"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Delivery Address &amp; Postal Code
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="742 Evergreen Ave, Apt 4B, Seattle, WA 98101"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Payment Method
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(['Card', 'Apple Pay', 'Cash on Delivery'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`p-2.5 rounded-lg border text-xs font-medium text-center transition-colors cursor-pointer ${
                        paymentMethod === method
                          ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Express Shipping</span>
                  <span className="tabular-nums font-medium">
                    {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-slate-900 font-bold text-sm pt-1.5 border-t border-slate-200">
                  <span>Total Due</span>
                  <span className="tabular-nums">${total.toFixed(2)}</span>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && step !== 'confirmed' && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50">
            {step === 'cart' ? (
              <>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-bold text-slate-900 text-base tabular-nums">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mb-3">
                  Taxes &amp; warranty coverage included at checkout.
                </p>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full h-11 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                className="w-full h-11 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>Place Order · ${total.toFixed(2)}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
