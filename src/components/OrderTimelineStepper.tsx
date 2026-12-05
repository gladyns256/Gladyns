import React from 'react';
import { motion } from 'motion/react';
import {
  ShoppingBag,
  BadgeCheck,
  PackageCheck,
  Truck,
  CheckCircle2,
  Check,
  Clock,
} from 'lucide-react';
import { OrderStatus } from '../types/marketplace';

export interface OrderStepDefinition {
  status: OrderStatus;
  stepNumber: number;
  shortLabel: string;
  title: string;
  subtitle: string;
  waitingHint: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
  notifIconClass: string;
}

export const ORDER_STEPS: OrderStepDefinition[] = [
  {
    status: 'Order Placed',
    stepNumber: 1,
    shortLabel: 'Placed',
    title: 'Order Placed',
    subtitle: 'Received — awaiting admin confirmation',
    waitingHint: 'Our team is reviewing your order and will confirm shortly.',
    icon: ShoppingBag,
    badgeClass: 'bg-blue-50 text-[#1D4ED8]',
    notifIconClass: 'bg-[#1D4ED8]/10 text-[#1D4ED8]',
  },
  {
    status: 'Confirmed',
    stepNumber: 2,
    shortLabel: 'Confirmed',
    title: 'Confirmed',
    subtitle: 'Verified & approved by Store Admin',
    waitingHint: 'Your order is confirmed and queued for warehouse processing.',
    icon: BadgeCheck,
    badgeClass: 'bg-blue-50 text-blue-700',
    notifIconClass: 'bg-blue-50 text-blue-600',
  },
  {
    status: 'Processing',
    stepNumber: 3,
    shortLabel: 'Processing',
    title: 'Processing',
    subtitle: 'Factory-seal check & shock-safe packing',
    waitingHint: 'Our hub specialists are inspecting and sealing your items.',
    icon: PackageCheck,
    badgeClass: 'bg-amber-50 text-amber-700',
    notifIconClass: 'bg-amber-50 text-amber-600',
  },
  {
    status: 'Shipping',
    stepNumber: 4,
    shortLabel: 'Shipping',
    title: 'Shipping',
    subtitle: 'Courier dispatched to your delivery address',
    waitingHint: 'Your package is on the road and arriving soon.',
    icon: Truck,
    badgeClass: 'bg-blue-50 text-blue-700',
    notifIconClass: 'bg-blue-50 text-blue-600',
  },
  {
    status: 'Done',
    stepNumber: 5,
    shortLabel: 'Done',
    title: 'Done',
    subtitle: 'Delivered & completed — enjoy your gear!',
    waitingHint: 'Order completed successfully. Thank you for shopping with Gladyns Marketplace!',
    icon: CheckCircle2,
    badgeClass: 'bg-emerald-50 text-emerald-700',
    notifIconClass: 'bg-emerald-50 text-emerald-600',
  },
];

export const getOrderStepIndex = (status: OrderStatus): number => {
  const idx = ORDER_STEPS.findIndex((s) => s.status === status);
  return idx >= 0 ? idx : 0;
};

export const getNextOrderStatus = (status: OrderStatus): OrderStatus | null => {
  const idx = getOrderStepIndex(status);
  return idx < ORDER_STEPS.length - 1 ? ORDER_STEPS[idx + 1].status : null;
};

export const getOrderStatusMeta = (status: OrderStatus): OrderStepDefinition => {
  return ORDER_STEPS[getOrderStepIndex(status)] ?? ORDER_STEPS[0];
};

export const normalizeLegacyOrderStatus = (raw: string): OrderStatus => {
  if (raw === 'Order Placed') return 'Order Placed';
  if (raw === 'Confirmed') return 'Confirmed';
  if (raw === 'Processing') return 'Processing';
  if (raw === 'Shipping' || raw === 'Out for Delivery') return 'Shipping';
  if (raw === 'Done' || raw === 'Delivered') return 'Done';
  return 'Order Placed';
};

interface OrderTimelineStepperProps {
  status: OrderStatus;
  timeline?: Partial<Record<OrderStatus, string>>;
  compact?: boolean;
}

export const OrderTimelineStepper: React.FC<OrderTimelineStepperProps> = ({
  status,
  timeline,
  compact = false,
}) => {
  const currentIndex = getOrderStepIndex(status);
  const currentStep = ORDER_STEPS[currentIndex];
  const isCompletedAll = status === 'Done';
  const progressPercent = (currentIndex / (ORDER_STEPS.length - 1)) * 100;

  return (
    <div
      className={`rounded-2xl bg-white ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      } shadow-[0_2px_12px_-6px_rgba(15,23,42,0.08)]`}
    >
      {/* Top Stage Progress Caption */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
              isCompletedAll
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
            }`}
          >
            Step {currentStep.stepNumber} of 5
          </span>
          <span className="text-xs font-bold text-slate-900 truncate">
            {currentStep.title}
          </span>
        </div>
        <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
          <Clock className="w-3 h-3 text-slate-400" />
          <span>{timeline?.[status] || currentStep.subtitle}</span>
        </span>
      </div>

      {/* 5-Step Connected Milestone Rail */}
      <div className="relative">
        {/* Background Rail Line */}
        <div
          aria-hidden="true"
          className={`absolute left-[10%] right-[10%] ${
            compact ? 'top-4' : 'top-[18px] sm:top-5'
          } h-1 rounded-full bg-slate-100 overflow-hidden`}
        >
          <motion.div
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className={`h-full rounded-full ${
              isCompletedAll
                ? 'bg-gradient-to-r from-[#1D4ED8] via-blue-500 to-emerald-500'
                : 'bg-gradient-to-r from-[#1D4ED8] to-[#60A5FA]'
            }`}
          />
        </div>

        {/* 5 Milestone Nodes */}
        <div className="relative z-10 grid grid-cols-5 gap-1">
          {ORDER_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isReached = idx <= currentIndex;
            const isPast = idx < currentIndex;
            const isCurrent = idx === currentIndex;
            const stepTime = timeline?.[step.status];

            return (
              <div key={step.status} className="flex flex-col items-center text-center">
                <div className="relative flex items-center justify-center">
                  {isCurrent && !isCompletedAll && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 -m-1 rounded-full bg-[#1D4ED8]/18 animate-pulse"
                    />
                  )}
                  <motion.div
                    initial={false}
                    animate={{
                      scale: isCurrent ? 1.06 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    className={`relative rounded-full flex items-center justify-center transition-colors ${
                      compact ? 'w-8 h-8' : 'w-9 h-9 sm:w-10 sm:h-10'
                    } ${
                      isCompletedAll
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : isReached
                        ? 'bg-[#1D4ED8] text-white shadow-[0_6px_16px_-6px_rgba(29,78,216,0.55)]'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {isPast || (isCurrent && isCompletedAll) ? (
                      <Check className={compact ? 'w-4 h-4 stroke-[2.8]' : 'w-4 h-4 sm:w-[18px] sm:h-[18px] stroke-[2.8]'} />
                    ) : (
                      <Icon className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                    )}
                  </motion.div>
                </div>

                <p
                  className={`mt-2 leading-tight font-bold ${
                    compact ? 'text-[10px]' : 'text-[10px] sm:text-xs'
                  } ${
                    isCompletedAll
                      ? 'text-emerald-700'
                      : isCurrent
                      ? 'text-[#1D4ED8]'
                      : isReached
                      ? 'text-slate-900'
                      : 'text-slate-400'
                  }`}
                >
                  <span className="sm:hidden">{step.shortLabel}</span>
                  <span className="hidden sm:inline">{step.title}</span>
                </p>

                {!compact && (
                  <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums min-h-[14px]">
                    {stepTime ? stepTime : isCurrent ? 'Active' : isPast ? 'Marked' : 'Pending'}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Contextual Status Explanation Footer */}
      {!compact && (
        <div
          className={`mt-4 px-3.5 py-2.5 rounded-xl text-[11px] font-medium flex items-center justify-between gap-2 ${
            isCompletedAll
              ? 'bg-emerald-50 text-emerald-800'
              : status === 'Order Placed'
              ? 'bg-blue-50/80 text-[#1D4ED8]'
              : 'bg-[#F4F8FF] text-slate-600'
          }`}
        >
          <span>{currentStep.waitingHint}</span>
          {status === 'Order Placed' && (
            <span className="shrink-0 font-bold uppercase tracking-wider text-[10px] text-[#1D4ED8]">
              Awaiting Admin
            </span>
          )}
        </div>
      )}
    </div>
  );
};
