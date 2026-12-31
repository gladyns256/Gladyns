import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bot, Loader2, Send, Sparkles, X, ExternalLink } from 'lucide-react';
import { Product } from '../types/marketplace';
import { buildWhatsAppUrl, formatFCFA, isUnbrandedBrand } from '../utils/marketplaceStorage';
import { ResilientImage } from './ResilientImage';
import { useLanguage } from '../utils/i18n';

interface AiAssistantWidgetProps {
  products: Product[];
  storeName: string;
  whatsappPhone: string;
  fcfaRate?: number;
  hidden?: boolean;
  elevateOnMobile?: boolean;
  onOpenProduct: (product: Product) => void;
}

interface ChatProductCard {
  id: string;
  name: string;
  brand: string;
  priceFormatted: string;
  inStock: boolean;
  image: string;
  url: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  products?: ChatProductCard[];
  whatsappUrl?: string;
}

/** Render simple **bold** inline markdown cleanly without raw asterisks */
function renderFormattedChatText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function formatAiCardTitle(brand: string, name: string): string {
  const cleanName = (name || '').trim();
  const cleanBrand = (brand || '').trim();
  if (!cleanBrand || isUnbrandedBrand(cleanBrand)) return cleanName;
  if (cleanName.toLowerCase().startsWith(cleanBrand.toLowerCase())) return cleanName;
  return `${cleanBrand} ${cleanName}`;
}

export const AiAssistantWidget: React.FC<AiAssistantWidgetProps> = ({
  products,
  storeName,
  whatsappPhone,
  fcfaRate = 600,
  hidden = false,
  elevateOnMobile = false,
  onOpenProduct,
}) => {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text:
        lang === 'fr'
          ? `Bonjour ! Je suis l'assistant technique ${storeName}. Demandez-moi un prix en FCFA, la compatibilité d'un écran/batterie, ou la livraison à Abidjan.`
          : `Hi! I'm your ${storeName} AI Specialist. Ask me about live FCFA prices, phone/laptop compatibility, or Abidjan delivery.`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  const quickPrompts = useMemo(
    () =>
      lang === 'fr'
        ? [
            'Écran iPhone / Samsung dispo ?',
            'Livraison Yopougon / Cocody ?',
            'Écouteurs & chargeur Oraimo',
          ]
        : [
            'iPhone / Samsung screens in stock?',
            'Best wireless earbuds under 50k FCFA',
            'Do you deliver to Cocody / Yopougon?',
          ],
    [lang]
  );

  const localCatalogMatch = (query: string): ChatProductCard[] => {
    const tokens = query
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    return products
      .map((p) => {
        const hay = `${p.id} ${p.sku || ''} ${p.brand} ${p.name} ${p.categoryName} ${p.keySpec}`.toLowerCase();
        let score = 0;
        for (const t of tokens) {
          if (hay.includes(t)) score += 2;
        }
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(({ p }) => ({
        id: p.id,
        name: p.name,
        brand: p.brand,
        priceFormatted: formatFCFA(p.price, fcfaRate),
        inStock: p.inStock && p.stockCount > 0,
        image: p.image,
        url: `/product/${encodeURIComponent(p.id)}`,
      }));
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || busy) return;
    setInput('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setBusy(true);

    try {
      const resp = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, lang }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        reply?: string;
        whatsappPhone?: string;
        products?: ChatProductCard[];
      };

      const matched = Array.isArray(data.products) ? data.products : localCatalogMatch(trimmed);

      const waHref = buildWhatsAppUrl(
        data.whatsappPhone || whatsappPhone,
        `Hello ${storeName}, I asked AI Assistant about: ${trimmed}`
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text:
            data.reply ||
            (matched.length > 0
              ? `Here are matching live items from ${storeName}:`
              : `Contact us directly on WhatsApp and we'll source this model for you across Abidjan.`),
          products: matched,
          whatsappUrl: waHref,
        },
      ]);
    } catch {
      const matched = localCatalogMatch(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text:
            matched.length > 0
              ? `Found ${matched.length} matching products in stock:`
              : `Ask our Abidjan technician directly on WhatsApp for instant pricing and availability.`,
          products: matched,
          whatsappUrl: buildWhatsAppUrl(whatsappPhone, `Hello ${storeName}: ${trimmed}`),
        },
      ]);
    } finally {
      setBusy(false);
      window.setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 60);
    }
  };

  if (typeof document === 'undefined' || (hidden && !open)) return null;

  return createPortal(
    <div className="no-print">
      {/* Compact Floating AI Specialist Pill (Bottom-right, clear of mobile tab dock, product buy bar & back-to-top) */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Gladyns AI Shopping Assistant"
          className={`fixed right-3.5 md:right-6 z-40 h-11 sm:h-12 px-3.5 sm:px-4 rounded-full bg-gradient-to-r from-[#0B1F4D] to-[#1D4ED8] hover:from-[#1E3A8A] hover:to-[#2563EB] text-white shadow-[0_14px_30px_-8px_rgba(29,78,216,0.6)] ring-2 ring-white/85 inline-flex items-center gap-2 transition-all hover:-translate-y-0.5 cursor-pointer ${
            elevateOnMobile ? 'bottom-24 md:bottom-6' : 'bottom-20 md:bottom-6'
          }`}
        >
          <Sparkles className="w-4 h-4 text-blue-200 shrink-0" />
          <span className="font-display text-xs font-extrabold whitespace-nowrap">
            Ask AI
          </span>
        </button>
      )}

      {/* Slide-Up AI Chat Drawer */}
      {open && (
        <div
          role="dialog"
          aria-label="Gladyns AI Shopping & Parts Assistant"
          className="fixed right-3 sm:right-6 bottom-20 md:bottom-6 z-[75] w-[calc(100vw-1.5rem)] max-w-[390px] h-[500px] max-h-[75vh] rounded-3xl bg-white ring-1 ring-blue-200 shadow-[0_24px_60px_-16px_rgba(11,31,77,0.38)] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0B1F4D] to-[#1D4ED8] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Bot className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-xs font-extrabold truncate">
                  {storeName} AI Assistant
                </p>
                <p className="text-[10.5px] text-blue-100 truncate">
                  Live FCFA catalog · EN / FR · Abidjan
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Assistant"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F8FAFF]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#1D4ED8] text-white rounded-br-sm'
                      : 'bg-white text-slate-800 ring-1 ring-blue-100 rounded-bl-sm shadow-2xs'
                  }`}
                >
                  {msg.role === 'assistant' ? renderFormattedChatText(msg.text) : msg.text}
                </div>

                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {msg.products.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          const found = products.find((p) => p.id === item.id);
                          if (found) {
                            onOpenProduct(found);
                            setOpen(false);
                          }
                        }}
                        className="w-full p-2 rounded-xl bg-white ring-1 ring-blue-100 hover:ring-[#1D4ED8] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                      >
                        <div className="w-11 h-11 rounded-lg overflow-hidden bg-white ring-1 ring-slate-100 p-0.5 shrink-0">
                          <ResilientImage
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-bold text-slate-900 truncate">
                            {formatAiCardTitle(item.brand, item.name)}
                          </p>
                          <p className="text-[10.5px] font-extrabold text-[#1D4ED8] tabular-nums">
                            {item.priceFormatted} ·{' '}
                            <span className={item.inStock ? 'text-emerald-600' : 'text-rose-600'}>
                              {item.inStock ? 'In Stock' : 'Out of Stock'}
                            </span>
                          </p>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {msg.whatsappUrl && (
                  <a
                    href={msg.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] text-[11px] font-bold"
                  >
                    <span>Continue on WhatsApp &rarr;</span>
                  </a>
                )}
              </div>
            ))}
            {busy && (
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white ring-1 ring-blue-100 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                <span>Checking live inventory...</span>
              </div>
            )}
          </div>

          {/* Quick Chips */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  className="px-2.5 py-1 rounded-full bg-[#F4F8FF] hover:bg-blue-100 text-[11px] font-semibold text-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-slate-100 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'fr' ? 'Posez votre question (FR/EN)...' : 'Ask about parts, prices, delivery...'
              }
              className="flex-1 h-9 px-3.5 rounded-full bg-[#F4F8FF] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="w-9 h-9 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-45 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>,
    document.body
  );
};
