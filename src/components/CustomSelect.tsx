import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, X } from 'lucide-react';

export interface CustomSelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
}

interface CustomSelectProps<T extends string = string> {
  value: T;
  options: CustomSelectOption<T>[];
  onChange: (value: T) => void;
  id?: string;
  ariaLabel?: string;
  sheetTitle?: string;
  sheetKicker?: string;
  icon?: React.ReactNode;
  className?: string;
  menuMinWidth?: number;
  align?: 'left' | 'right';
}

interface PopoverPosition {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

export function CustomSelect<T extends string = string>({
  value,
  options,
  onChange,
  id,
  ariaLabel,
  sheetTitle,
  sheetKicker = 'Select Option',
  icon,
  className = 'h-9 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-700',
  menuMinWidth = 220,
  align = 'right',
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [pos, setPos] = useState<PopoverPosition>({
    top: 0,
    left: 0,
    width: menuMinWidth,
    openUpward: false,
  });
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const autoId = useId();
  const listboxId = `${id || autoId}-listbox`;

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];

  const computePosition = () => {
    const mobile = window.innerWidth < 640;
    setIsMobile(mobile);
    if (mobile || !triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const width = Math.max(rect.width, menuMinWidth);
    const estimatedHeight = Math.min(340, options.length * 44 + 20);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < estimatedHeight + 16 && rect.top > estimatedHeight + 16;

    let left = align === 'right' ? rect.right - width : rect.left;
    if (left < 12) left = 12;
    if (left + width > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - width - 12);
    }

    const top = openUpward ? rect.top - 8 : rect.bottom + 8;
    setPos({ top, left, width, openUpward });
  };

  useLayoutEffect(() => {
    if (!open) return;
    computePosition();
    const idx = options.findIndex((o) => o.value === value);
    setFocusedIndex(idx >= 0 ? idx : 0);
  }, [open, options.length, value]);

  useEffect(() => {
    if (!open) return;

    const handleResizeOrScroll = () => {
      if (window.innerWidth < 640) {
        setIsMobile(true);
      } else {
        computePosition();
      }
    };

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % options.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev - 1 + options.length) % options.length);
      } else if (e.key === 'Enter' && focusedIndex >= 0 && options[focusedIndex]) {
        e.preventDefault();
        onChange(options[focusedIndex].value);
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('resize', handleResizeOrScroll);
    window.addEventListener('scroll', handleResizeOrScroll, true);
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', handleResizeOrScroll);
      window.removeEventListener('scroll', handleResizeOrScroll, true);
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, focusedIndex, options, onChange]);

  useEffect(() => {
    if (!open || !isMobile) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, isMobile]);

  const handleSelect = (val: T) => {
    onChange(val);
    setOpen(false);
  };

  const title = sheetTitle || ariaLabel || 'Choose an Option';

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/35 ${
          open ? 'ring-2 ring-[#1D4ED8]/30' : ''
        } ${className}`}
      >
        <span className="inline-flex items-center gap-2 min-w-0 truncate">
          {icon && <span className="shrink-0 text-[#1D4ED8]">{icon}</span>}
          <span className="truncate">{selectedOption?.label ?? ''}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#1D4ED8]' : ''
          }`}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open &&
              (isMobile ? (
                /* MOBILE: Crisp Editorial Light Bottom Sheet (Never native dark Android/iOS dialog) */
                <motion.div
                  key="mobile-sheet-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setOpen(false)}
                  className="fixed inset-0 z-[140] bg-slate-950/50 backdrop-blur-[2px] flex items-end justify-center"
                >
                  <motion.div
                    ref={menuRef}
                    id={listboxId}
                    role="listbox"
                    aria-label={title}
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-lg bg-white rounded-t-[28px] shadow-[0_-16px_50px_rgba(15,23,42,0.22)] pt-3 pb-7 px-5 max-h-[82vh] flex flex-col"
                  >
                    {/* Grab Handle */}
                    <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mb-4 shrink-0" />

                    {/* Header */}
                    <div className="flex items-center justify-between gap-3 mb-4 shrink-0">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8]">
                          {sheetKicker}
                        </p>
                        <h3 className="font-display text-lg font-extrabold text-slate-900 tracking-tight mt-0.5">
                          {title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        aria-label="Close options"
                        onClick={() => setOpen(false)}
                        className="w-9 h-9 rounded-full bg-[#F4F8FF] hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Touch-Friendly Options List */}
                    <div className="space-y-2 overflow-y-auto pr-0.5 pb-1">
                      {options.map((opt) => {
                        const isSelected = opt.value === value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handleSelect(opt.value)}
                            className={`w-full min-h-[52px] px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#1D4ED8]/8 text-[#1D4ED8] ring-1.5 ring-[#1D4ED8]/30'
                                : 'bg-[#F4F8FF] hover:bg-slate-100 text-slate-800'
                            }`}
                          >
                            <div className="min-w-0">
                              <p
                                className={`text-sm leading-snug ${
                                  isSelected ? 'font-bold text-[#1D4ED8]' : 'font-semibold text-slate-800'
                                }`}
                              >
                                {opt.label}
                              </p>
                              {opt.description && (
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {opt.description}
                                </p>
                              )}
                            </div>

                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-[#1D4ED8] text-white shadow-xs'
                                  : 'bg-white ring-1.5 ring-slate-200'
                              }`}
                            >
                              {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </motion.div>
              ) : (
                /* DESKTOP: Elevated Crisp White Popover Dropdown */
                <motion.div
                  key="desktop-popover"
                  ref={menuRef}
                  id={listboxId}
                  role="listbox"
                  aria-label={title}
                  initial={{
                    opacity: 0,
                    y: pos.openUpward ? 6 : -6,
                    scale: 0.97,
                  }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{
                    opacity: 0,
                    y: pos.openUpward ? 4 : -4,
                    scale: 0.97,
                  }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    position: 'fixed',
                    top: pos.top,
                    left: pos.left,
                    width: pos.width,
                    transform: pos.openUpward ? 'translateY(-100%)' : undefined,
                  }}
                  className="z-[140] bg-white rounded-2xl shadow-[0_20px_50px_rgba(15,23,42,0.16)] ring-1 ring-slate-200/80 p-1.5 max-h-[320px] overflow-y-auto"
                >
                  {sheetTitle && (
                    <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {sheetTitle}
                    </div>
                  )}
                  <div className="space-y-0.5">
                    {options.map((opt, idx) => {
                      const isSelected = opt.value === value;
                      const isFocused = idx === focusedIndex;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setFocusedIndex(idx)}
                          onClick={() => handleSelect(opt.value)}
                          className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#1D4ED8]/8 text-[#1D4ED8]'
                              : isFocused
                              ? 'bg-[#F4F8FF] text-slate-900'
                              : 'text-slate-700 hover:bg-[#F4F8FF]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p
                              className={`text-xs truncate ${
                                isSelected ? 'font-bold text-[#1D4ED8]' : 'font-semibold'
                              }`}
                            >
                              {opt.label}
                            </p>
                            {opt.description && (
                              <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                                {opt.description}
                              </p>
                            )}
                          </div>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              ))}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
