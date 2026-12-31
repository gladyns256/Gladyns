import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Globe } from 'lucide-react';
import { STORAGE_KEYS } from './marketplaceStorage';
import {
  EXACT_FR,
  PATTERN_RULES,
  PHRASE_RULES,
  PROTECTED_TOKENS,
  WORD_FR,
} from './frDictionary';

export type AppLanguage = 'en' | 'fr';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: (enText: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (s) => s,
});

// Pre-build a normalized lookup map (collapsed whitespace + straight quotes + case-insensitive fallback)
const EXACT_NORMALIZED = new Map<string, string>();
const EXACT_LOWER = new Map<string, string>();

function normalizeKey(str: string): string {
  return str
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

for (const [en, fr] of Object.entries(EXACT_FR)) {
  const norm = normalizeKey(en);
  EXACT_NORMALIZED.set(norm, fr);
  const lower = norm.toLowerCase();
  if (!EXACT_LOWER.has(lower)) {
    EXACT_LOWER.set(lower, fr);
  }
}

function applyCasing(source: string, replacement: string): string {
  if (!source || !replacement) return replacement;
  if (source.length > 1 && source === source.toUpperCase() && /[A-Z]/.test(source)) {
    return replacement.toUpperCase();
  }
  if (source[0] === source[0].toUpperCase() && source[0] !== source[0].toLowerCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function lookupExactOrPattern(segment: string, depth = 0): string | null {
  const norm = normalizeKey(segment);
  if (!norm) return null;

  const direct = EXACT_NORMALIZED.get(norm);
  if (direct) return direct;

  // Try stripping trailing punctuation (:, *, ., !, ?, →)
  const punctMatch = norm.match(/^(.+?)(\s*[:*.,!?→]+)$/);
  if (punctMatch) {
    const [, core, punct] = punctMatch;
    const coreHit = EXACT_NORMALIZED.get(core) || EXACT_LOWER.get(core.toLowerCase());
    if (coreHit) {
      return `${applyCasing(core, coreHit)}${punct}`;
    }
  }

  // Case-insensitive exact match (preserving casing style)
  const lowerHit = EXACT_LOWER.get(norm.toLowerCase());
  if (lowerHit) {
    return applyCasing(norm, lowerHit);
  }

  // Pattern rules (with bounded recursive translator for captured sub-phrases)
  const subTr = (s: string) => (depth < 2 ? translateSingleSegment(s, depth + 1) : s);
  for (const rule of PATTERN_RULES) {
    if (rule.regex.test(norm)) {
      return norm.replace(rule.regex, (...args) => rule.replace(subTr, ...args));
    }
  }

  return null;
}

function translateSingleSegment(segment: string, depth = 0): string {
  const norm = normalizeKey(segment);
  if (!norm || !/[A-Za-z]{2,}/.test(norm)) return segment;

  // Skip emails, URLs, pure order/customer/SKU/promo codes (e.g. ORD-4821, CUS-10482, APP-LAP-4821K, SAVE10)
  if (
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(norm) ||
    /^https?:\/\//i.test(norm) ||
    /^[A-Z]{2,5}-[A-Z0-9-]{3,}$/.test(norm) ||
    /^[A-Z]{3,12}\d{1,4}$/.test(norm)
  ) {
    return segment;
  }

  const exact = lookupExactOrPattern(norm, depth);
  if (exact) return exact;

  // Step 1: Apply multi-word English -> French idioms first, protecting each replacement from Step 2
  const placeholders: string[] = [];
  let working = norm;
  for (const [regex, replacement] of PHRASE_RULES) {
    working = working.replace(regex, (matched, ...args) => {
      const idx = placeholders.length;
      const expanded = replacement.replace(/\$(\d+)/g, (_, gIdx) => String(args[Number(gIdx) - 1] ?? ''));
      placeholders.push(applyCasing(matched, expanded));
      return `\uE000${idx}\uE001`;
    });
  }

  // Step 2: Translate remaining pure ASCII English words using strict boundaries that include
  // digits, hyphens, and underscores so model codes (A10S, A23), specs (2.4A, 16A, USB-A),
  // and promo codes (SAVE10) are NEVER split or corrupted.
  working = working.replace(/(?<![\p{L}\p{M}\d_-])([A-Za-z]+)(?![\p{L}\p{M}\d_-])/gu, (word) => {
    // Never translate single uppercase letters (e.g. Grade A, Type A, A - Z)
    if (word.length === 1 && word === word.toUpperCase()) return word;
    const lower = word.toLowerCase();
    if (PROTECTED_TOKENS.has(lower)) return word;
    const hit = WORD_FR[lower];
    if (hit) {
      return applyCasing(word, hit);
    }
    return word;
  });

  // Restore protected French phrases
  working = working.replace(/\uE000(\d+)\uE001/g, (_, idx) => placeholders[Number(idx)] ?? '');

  // Clean up minor French elisions ("de a/e/i/o/u/é/h" -> "d'...")
  working = working
    .replace(/(?<![\p{L}])([Dd])e\s+([aeiouéèêàîôùAEIOUÉÈÊÀÎÔÙ])/gu, '$1’$2')
    .replace(/(?<![\p{L}])([Ll])e\s+([aeiouéèêàîôùAEIOUÉÈÊÀÎÔÙ])/gu, '$1’$2');

  return working;
}

const translationCache = new Map<string, string>();

export function translateText(raw: string, lang: AppLanguage): string {
  if (lang === 'en' || !raw) return raw;

  const leadingSpace = raw.match(/^\s*/)?.[0] ?? '';
  const trailingSpace = raw.match(/\s*$/)?.[0] ?? '';
  const core = raw.slice(leadingSpace.length, raw.length - trailingSpace.length);
  if (!core || !/[A-Za-z]{2,}/.test(core)) return raw;

  const normalizedCore = normalizeKey(core);
  const cached = translationCache.get(normalizedCore);
  if (cached !== undefined) {
    return `${leadingSpace}${cached}${trailingSpace}`;
  }

  // Try whole string first (exact / pattern)
  const wholeMatch = lookupExactOrPattern(normalizedCore);
  if (wholeMatch) {
    translationCache.set(normalizedCore, wholeMatch);
    return `${leadingSpace}${wholeMatch}${trailingSpace}`;
  }

  // Split by structural delimiters (·, —, |, •) and translate each piece cleanly
  let translated: string;
  if (/\s[·—|•]\s/.test(normalizedCore)) {
    const parts = normalizedCore.split(/(\s[·—|•]\s)/);
    translated = parts
      .map((part, idx) => (idx % 2 === 1 ? part : translateSingleSegment(part)))
      .join('');
  } else if (/\.\s+/.test(normalizedCore)) {
    const sentences = normalizedCore.split(/(\.\s+)/);
    translated = sentences
      .map((part, idx) => (idx % 2 === 1 ? part : translateSingleSegment(part)))
      .join('');
  } else {
    translated = translateSingleSegment(normalizedCore);
  }

  if (translationCache.size > 4000) {
    translationCache.clear();
  }
  translationCache.set(normalizedCore, translated);
  return `${leadingSpace}${translated}${trailingSpace}`;
}

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  const tag = el.tagName;
  if (
    tag === 'SCRIPT' ||
    tag === 'STYLE' ||
    tag === 'NOSCRIPT' ||
    tag === 'CODE' ||
    tag === 'PRE' ||
    tag === 'TEXTAREA'
  ) {
    return true;
  }
  return Boolean(el.closest('[data-no-translate="true"]'));
}

function detectDeviceLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return 'en';
  const candidates: string[] = [];
  if (Array.isArray(navigator.languages)) {
    candidates.push(...navigator.languages);
  }
  if (typeof navigator.language === 'string') {
    candidates.push(navigator.language);
  }
  for (const locale of candidates) {
    const clean = String(locale || '').trim().toLowerCase();
    if (!clean) continue;
    if (clean.startsWith('fr')) return 'fr';
    if (clean.startsWith('en')) return 'en';
  }
  return 'en';
}

function getDeviceOverrideKey(storageKey: string): string {
  return `${storageKey}_device_override_v1`;
}

function readLocalLanguageOverride(storageKey: string): AppLanguage | null {
  try {
    const raw = localStorage.getItem(getDeviceOverrideKey(storageKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === 'fr' || parsed === 'en') return parsed;
    if (raw === 'fr' || raw === 'en') return raw;
    return null;
  } catch {
    return null;
  }
}

function saveLocalLanguageOverride(storageKey: string, next: AppLanguage): void {
  try {
    localStorage.setItem(getDeviceOverrideKey(storageKey), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export const LanguageProvider: React.FC<{
  children: React.ReactNode;
  storageKey?: string;
}> = ({ children, storageKey = STORAGE_KEYS.language }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    const manualChoice = readLocalLanguageOverride(storageKey);
    return manualChoice ?? detectDeviceLanguage();
  });

  const originalTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const originalAttrMapRef = useRef<WeakMap<Element, Record<string, string>>>(new WeakMap());
  const originalTitleRef = useRef<string>('');
  const prevLangRef = useRef<AppLanguage>(lang);
  const isMutatingRef = useRef(false);

  const setLang = useCallback(
    (next: AppLanguage) => {
      setLangState(next);
      // Save strictly on this device's browser (never synced to cloud or other devices)
      saveLocalLanguageOverride(storageKey, next);
    },
    [storageKey]
  );

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: AppLanguage = prev === 'en' ? 'fr' : 'en';
      saveLocalLanguageOverride(storageKey, next);
      return next;
    });
  }, [storageKey]);

  const t = useCallback((enText: string) => translateText(enText, lang), [lang]);

  // Follow device/OS language changes automatically when the user hasn't picked a manual override on this device
  useEffect(() => {
    const handleDeviceLanguageChange = () => {
      if (!readLocalLanguageOverride(storageKey)) {
        setLangState(detectDeviceLanguage());
      }
    };
    window.addEventListener('languagechange', handleDeviceLanguageChange);
    return () => window.removeEventListener('languagechange', handleDeviceLanguageChange);
  }, [storageKey]);

  // Keep <html lang> and document.title synced locally on this tab without overriding other devices/tabs
  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang === 'fr') {
      const currTitle = document.title;
      const origTitle =
        originalTitleRef.current && translateText(originalTitleRef.current, 'fr') === currTitle
          ? originalTitleRef.current
          : currTitle;
      originalTitleRef.current = origTitle;
      document.title = translateText(origTitle, 'fr');
    } else if (prevLangRef.current === 'fr' && originalTitleRef.current) {
      document.title = originalTitleRef.current;
    }
    prevLangRef.current = lang;
  }, [lang]);

  // Full non-destructive DOM text & attribute translation engine
  useEffect(() => {
    const textMap = originalTextMapRef.current;
    const attrMap = originalAttrMapRef.current;
    const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'];

    const processTextNode = (node: Text) => {
      const parent = node.parentElement;
      if (shouldSkipElement(parent)) return;
      const currentVal = node.nodeValue ?? '';
      if (!currentVal.trim()) return;

      if (lang === 'fr') {
        const existingOrig = textMap.get(node);
        const sourceText =
          existingOrig && translateText(existingOrig, 'fr') === currentVal
            ? existingOrig
            : currentVal;
        textMap.set(node, sourceText);
        const translated = translateText(sourceText, 'fr');
        if (translated !== currentVal) {
          node.nodeValue = translated;
        }
      } else {
        const orig = textMap.get(node);
        if (orig !== undefined && orig !== currentVal) {
          node.nodeValue = orig;
        }
      }
    };

    const processElementAttrs = (el: Element) => {
      if (el.closest('[data-no-translate="true"]')) return;
      const tag = el.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return;
      for (const attr of TRANSLATABLE_ATTRS) {
        const current = el.getAttribute(attr);
        if (!current) continue;
        let saved = attrMap.get(el);
        if (lang === 'fr') {
          if (!saved) {
            saved = {};
            attrMap.set(el, saved);
          }
          const orig =
            saved[attr] && translateText(saved[attr], 'fr') === current ? saved[attr] : current;
          saved[attr] = orig;
          const translated = translateText(orig, 'fr');
          if (translated !== current) {
            el.setAttribute(attr, translated);
          }
        } else if (saved && saved[attr] !== undefined && saved[attr] !== current) {
          el.setAttribute(attr, saved[attr]);
        }
      }
    };

    const walk = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        processTextNode(root as Text);
        return;
      }
      if (root.nodeType !== Node.ELEMENT_NODE) return;
      const el = root as Element;
      if (el.closest('[data-no-translate="true"]')) return;
      processElementAttrs(el);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      let next = walker.nextNode();
      while (next) {
        if (next.nodeType === Node.TEXT_NODE) {
          processTextNode(next as Text);
        } else if (next.nodeType === Node.ELEMENT_NODE) {
          processElementAttrs(next as Element);
        }
        next = walker.nextNode();
      }
    };

    const applyTranslation = (targets: Node[]) => {
      if (isMutatingRef.current) return;
      isMutatingRef.current = true;
      try {
        for (const target of targets) {
          walk(target);
        }
      } finally {
        isMutatingRef.current = false;
      }
    };

    if (document.body) {
      applyTranslation([document.body]);
    }
    const rafId = window.requestAnimationFrame(() => {
      if (document.body) applyTranslation([document.body]);
    });

    if (lang === 'en') {
      return () => window.cancelAnimationFrame(rafId);
    }

    const observer = new MutationObserver((mutations) => {
      if (isMutatingRef.current) return;
      const nodesToWalk: Node[] = [];
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
          nodesToWalk.push(m.target);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((n) => nodesToWalk.push(n));
        } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
          nodesToWalk.push(m.target);
        }
      }
      if (nodesToWalk.length > 0) {
        applyTranslation(nodesToWalk);
      }
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: TRANSLATABLE_ATTRS,
      });
    }

    // Also watch <title> updates so dynamic page titles stay translated in French
    const titleEl = document.querySelector('title');
    let titleObserver: MutationObserver | null = null;
    if (titleEl) {
      titleObserver = new MutationObserver(() => {
        if (isMutatingRef.current) return;
        const curr = document.title;
        if (originalTitleRef.current && translateText(originalTitleRef.current, 'fr') === curr) {
          return;
        }
        originalTitleRef.current = curr;
        const translatedTitle = translateText(curr, 'fr');
        if (translatedTitle !== curr) {
          isMutatingRef.current = true;
          document.title = translatedTitle;
          isMutatingRef.current = false;
        }
      });
      titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      titleObserver?.disconnect();
    };
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

interface LanguageToggleProps {
  compact?: boolean;
  className?: string;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({ compact = false, className = '' }) => {
  const { lang, setLang } = useLanguage();

  if (compact) {
    return (
      <button
        type="button"
        data-no-translate="true"
        onClick={() => setLang(lang === 'en' ? 'fr' : 'en')}
        aria-label={lang === 'en' ? 'Passer en français' : 'Switch to English'}
        title={lang === 'en' ? 'Passer en français' : 'Switch to English'}
        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-full bg-[#F4F8FF] hover:bg-slate-100 border border-slate-200/80 text-[11px] font-extrabold text-slate-700 hover:text-[#1D4ED8] transition-colors cursor-pointer shrink-0 ${className}`}
      >
        <Globe className="w-3.5 h-3.5 text-[#1D4ED8]" />
        <span>{lang === 'en' ? 'FR' : 'EN'}</span>
      </button>
    );
  }

  return (
    <div
      data-no-translate="true"
      role="group"
      aria-label="Language selector"
      className={`inline-flex items-center p-0.5 rounded-full bg-[#F4F8FF] border border-slate-200/80 shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`h-7 px-2.5 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
          lang === 'en'
            ? 'bg-[#1D4ED8] text-white shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('fr')}
        aria-pressed={lang === 'fr'}
        className={`h-7 px-2.5 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
          lang === 'fr'
            ? 'bg-[#1D4ED8] text-white shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        FR
      </button>
    </div>
  );
};
