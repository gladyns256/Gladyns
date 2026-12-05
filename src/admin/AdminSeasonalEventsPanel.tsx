import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Flame,
  Power,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  SeasonalEventId,
  SeasonalEventMode,
  SiteSettings,
} from '../types/marketplace';
import {
  SEASONAL_EVENTS,
  getCalendarSeasonalEvent,
  getSeasonalBannerText,
  resolveActiveSeasonalEvent,
} from '../utils/seasonalEvents';
import { SantaCap } from '../components/SantaCap';

interface AdminSeasonalEventsPanelProps {
  draft: SiteSettings;
  onCommit: (next: SiteSettings, toastMsg?: string) => void;
}

export const AdminSeasonalEventsPanel: React.FC<AdminSeasonalEventsPanelProps> = ({
  draft,
  onCommit,
}) => {
  const now = useMemo(() => new Date(), []);
  const mode: SeasonalEventMode = draft.seasonalMode || 'auto';
  const disabledAuto = draft.seasonalDisabledAutoEvents || [];
  const activeEvent = resolveActiveSeasonalEvent(draft, now);
  const calendarEvent = getCalendarSeasonalEvent(now);

  const [editingBannerEventId, setEditingBannerEventId] = useState<SeasonalEventId>(
    activeEvent?.id || 'black_friday'
  );

  const brandInitial = (draft.storeName || 'G').trim().charAt(0).toUpperCase() || 'G';
  const showSantaCap = draft.seasonalShowSantaCap !== false;
  const showLights = draft.christmasShowLights !== false;
  const intensity = draft.christmasSnowIntensity || 'festive';

  const setMasterMode = (nextMode: SeasonalEventMode) => {
    if (nextMode === 'manual') {
      const targetEvent = draft.seasonalManualEvent || activeEvent?.id || 'black_friday';
      const def = SEASONAL_EVENTS.find((e) => e.id === targetEvent);
      onCommit(
        {
          ...draft,
          seasonalMode: 'manual',
          seasonalManualEvent: targetEvent,
          christmasEffectsEnabled: true,
        },
        `${def?.name || 'Event'} turned ON manually across the website`
      );
      setEditingBannerEventId(targetEvent);
      return;
    }

    if (nextMode === 'off') {
      onCommit(
        {
          ...draft,
          seasonalMode: 'off',
          christmasEffectsEnabled: false,
        },
        'All seasonal effects turned OFF across the website'
      );
      return;
    }

    onCommit(
      {
        ...draft,
        seasonalMode: 'auto',
        christmasEffectsEnabled: true,
      },
      calendarEvent
        ? `Auto-Schedule active — ${calendarEvent.name} is live for this period`
        : 'Auto-Schedule enabled — events will activate automatically by month'
    );
  };

  const activateManualEvent = (eventId: SeasonalEventId) => {
    const def = SEASONAL_EVENTS.find((e) => e.id === eventId);
    onCommit(
      {
        ...draft,
        seasonalMode: 'manual',
        seasonalManualEvent: eventId,
        christmasEffectsEnabled: true,
      },
      `${def?.name || eventId} is now LIVE across the entire website`
    );
    setEditingBannerEventId(eventId);
  };

  const toggleAutoEventAllowed = (eventId: SeasonalEventId) => {
    const def = SEASONAL_EVENTS.find((e) => e.id === eventId);
    const isCurrentlyDisabled = disabledAuto.includes(eventId);
    const nextDisabled = isCurrentlyDisabled
      ? disabledAuto.filter((id) => id !== eventId)
      : [...disabledAuto, eventId];
    onCommit(
      {
        ...draft,
        seasonalDisabledAutoEvents: nextDisabled,
        ...(eventId === 'christmas' ? { christmasEffectsEnabled: isCurrentlyDisabled } : {}),
        ...(mode === 'manual' && draft.seasonalManualEvent === eventId && !isCurrentlyDisabled
          ? { seasonalMode: 'off' }
          : {}),
      },
      isCurrentlyDisabled
        ? `Auto-schedule re-enabled for ${def?.name || eventId}`
        : `Auto-schedule paused for ${def?.name || eventId}`
    );
  };

  const editingDef =
    SEASONAL_EVENTS.find((e) => e.id === editingBannerEventId) || SEASONAL_EVENTS[0];
  const currentCustomBanner =
    draft.seasonalBannerOverrides?.[editingDef.id] ??
    (editingDef.id === 'christmas' ? draft.christmasBannerText || '' : '');

  const handleBannerChange = (value: string) => {
    const nextOverrides = {
      ...(draft.seasonalBannerOverrides || {}),
      [editingDef.id]: value,
    };
    onCommit({
      ...draft,
      seasonalBannerOverrides: nextOverrides,
      ...(editingDef.id === 'christmas' ? { christmasBannerText: value } : {}),
    });
  };

  return (
    <div className="space-y-6">
      {/* LIVE STATUS & MASTER MODE HEADER */}
      <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] border border-slate-100 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span
              className={`relative w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                activeEvent?.id === 'black_friday'
                  ? 'bg-[#09090B] text-[#FACC15] border border-[#FACC15]/40'
                  : 'bg-gradient-to-br from-[#0B1F4D] to-[#1D4ED8] text-white'
              }`}
            >
              {activeEvent?.id === 'christmas' && showSantaCap && <SantaCap size="sm" />}
              {activeEvent?.id === 'black_friday' ? (
                <Flame className="w-5 h-5" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  Seasonal Events &amp; Black Friday Control Center
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#1D4ED8] text-[11px] font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Admin-Only Control</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Customers cannot turn off or change seasonal effects. Events automatically turn ON when their calendar period arrives, or you can manually switch Black Friday, Christmas, or any holiday ON/OFF anytime.
              </p>
            </div>
          </div>

          {/* LIVE STATUS INDICATOR */}
          <div
            className={`px-4 py-3 rounded-2xl border shrink-0 min-w-[230px] ${
              activeEvent?.id === 'black_friday'
                ? 'bg-[#09090B] border-[#FACC15]/45 text-white'
                : activeEvent
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider opacity-80">
              <span
                className={`w-2 h-2 rounded-full ${
                  activeEvent
                    ? activeEvent.id === 'black_friday'
                      ? 'bg-[#FACC15] animate-pulse'
                      : 'bg-emerald-500 animate-pulse'
                    : 'bg-slate-400'
                }`}
              />
              <span>
                {activeEvent
                  ? mode === 'manual'
                    ? 'Live Now · Admin Override'
                    : 'Live Now · Auto Calendar'
                  : 'Storefront Standard Theme'}
              </span>
            </div>
            <p className="font-display text-sm font-extrabold mt-0.5">
              {activeEvent ? activeEvent.name : 'All Seasonal Effects OFF'}
            </p>
            <p className="text-[11px] opacity-75 mt-0.5">
              {activeEvent
                ? `${activeEvent.periodLabel} · ${getSeasonalBannerText(activeEvent, draft).slice(0, 38)}...`
                : calendarEvent
                  ? `Calendar period today: ${calendarEvent.name}`
                  : 'No active holiday period today'}
            </p>
          </div>
        </div>

        {/* MASTER MODE SELECTOR (AUTO / MANUAL / OFF) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setMasterMode('auto')}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              mode === 'auto'
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-[0_12px_24px_-12px_rgba(29,78,216,0.55)]'
                : 'bg-[#F4F8FF] hover:bg-blue-50/90 text-slate-800 border-slate-200/70'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                <Calendar className="w-4 h-4" />
                <span>Auto by Calendar Month</span>
              </span>
              {mode === 'auto' && <Check className="w-4 h-4" />}
            </div>
            <p className={`text-[11px] leading-relaxed ${mode === 'auto' ? 'text-blue-100' : 'text-slate-500'}`}>
              Turns each event ON automatically during its scheduled dates across the year.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMasterMode('manual')}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              mode === 'manual'
                ? 'bg-[#09090B] text-white border-[#FACC15]/60 shadow-[0_12px_24px_-12px_rgba(0,0,0,0.5)]'
                : 'bg-[#F4F8FF] hover:bg-blue-50/90 text-slate-800 border-slate-200/70'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                <Zap className={`w-4 h-4 ${mode === 'manual' ? 'text-[#FACC15]' : ''}`} />
                <span>Manual Admin Override</span>
              </span>
              {mode === 'manual' && <Check className="w-4 h-4 text-[#FACC15]" />}
            </div>
            <p className={`text-[11px] leading-relaxed ${mode === 'manual' ? 'text-zinc-300' : 'text-slate-500'}`}>
              Force Black Friday, Christmas, or any event ON immediately regardless of the month.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMasterMode('off')}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              mode === 'off'
                ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                : 'bg-[#F4F8FF] hover:bg-rose-50/60 text-slate-800 border-slate-200/70'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                <Power className="w-4 h-4" />
                <span>Turn ALL Effects OFF</span>
              </span>
              {mode === 'off' && <Check className="w-4 h-4" />}
            </div>
            <p className={`text-[11px] leading-relaxed ${mode === 'off' ? 'text-rose-100' : 'text-slate-500'}`}>
              Disables all seasonal banners, snowfall, Santa Cap, and Black Friday theme instantly.
            </p>
          </button>
        </div>

        {/* INSTANT 1-CLICK FEATURED OVERRIDES: BLACK FRIDAY & CHRISTMAS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {/* BLACK FRIDAY FULL-WEB CARD */}
          <div className="rounded-2xl bg-[#09090B] text-white p-5 border border-[#FACC15]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#FACC15] text-black text-[10px] font-black uppercase tracking-wider">
                  Full-Web Style
                </span>
                <span className="text-[11px] font-semibold text-zinc-400">Auto: Nov 15 – Nov 30</span>
              </div>
              <h4 className="font-display text-base font-extrabold text-white">
                Black Friday Takeover Mode
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Transforms Header, Hero Banner, Flash Spotlight, Hot Deals, Product Cards &amp; Footer to Obsidian Black &amp; Gold.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                activeEvent?.id === 'black_friday'
                  ? setMasterMode('off')
                  : activateManualEvent('black_friday')
              }
              className={`h-10 px-4 rounded-xl text-xs font-extrabold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                activeEvent?.id === 'black_friday'
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-zinc-800 text-[#FACC15] hover:bg-[#FACC15] hover:text-black border border-[#FACC15]/40'
              }`}
            >
              {activeEvent?.id === 'black_friday' ? (
                <Power className="w-3.5 h-3.5" />
              ) : (
                <Flame className="w-3.5 h-3.5" />
              )}
              <span>
                {activeEvent?.id === 'black_friday'
                  ? 'Turn Black Friday OFF'
                  : 'Turn Black Friday ON'}
              </span>
            </button>
          </div>

          {/* CHRISTMAS + SANTA CAP CARD */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0B1F4D] to-[#1E3A8A] text-white p-5 border border-blue-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-black uppercase tracking-wider">
                  Santa Cap + Snow
                </span>
                <span className="text-[11px] font-semibold text-blue-200">Auto: Dec 1 – Dec 31</span>
              </div>
              <h4 className="font-display text-base font-extrabold text-white">
                Christmas Holiday Mode
              </h4>
              <p className="text-xs text-blue-100 leading-relaxed">
                Puts a Santa Cap on your store logo &amp; browser icon, plus snowfall, fairy lights &amp; Santa sleigh.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                activeEvent?.id === 'christmas'
                  ? setMasterMode('off')
                  : activateManualEvent('christmas')
              }
              className={`h-10 px-4 rounded-xl text-xs font-extrabold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                activeEvent?.id === 'christmas'
                  ? 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm'
                  : 'bg-white/15 text-white hover:bg-white hover:text-[#1D4ED8] border border-white/25'
              }`}
            >
              {activeEvent?.id === 'christmas' ? (
                <Power className="w-3.5 h-3.5" />
              ) : (
                <Snowflake className="w-3.5 h-3.5" />
              )}
              <span>
                {activeEvent?.id === 'christmas'
                  ? 'Turn Christmas OFF'
                  : 'Turn Christmas ON'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ALL 8 YEAR-ROUND AUTOMATIC EVENTS */}
      <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] border border-slate-100 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-extrabold text-slate-900">
              Year-Round Automatic Seasonal Calendar (8 Events)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Each event automatically activates on the whole website during its period. You can enable/disable auto-activation per event or turn any event ON manually right now.
            </p>
          </div>
          <span className="text-xs font-bold text-[#1D4ED8] bg-blue-50 px-3 py-1 rounded-xl self-start sm:self-auto">
            {SEASONAL_EVENTS.length - disabledAuto.length} / {SEASONAL_EVENTS.length} Auto-Enabled
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {SEASONAL_EVENTS.map((ev) => {
            const isCurrentlyLive = activeEvent?.id === ev.id;
            const isAutoEnabled = !disabledAuto.includes(ev.id);
            const isInCalendarNow = calendarEvent?.id === ev.id;

            return (
              <div
                key={ev.id}
                className={`rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                  isCurrentlyLive
                    ? ev.id === 'black_friday'
                      ? 'bg-[#09090B] text-white border-[#FACC15]/60 shadow-md'
                      : 'bg-blue-50/70 border-[#1D4ED8]/40 shadow-xs'
                    : 'bg-[#F4F8FF]/70 border-slate-200/70'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex items-center -space-x-1 shrink-0">
                        {ev.swatchColors.map((hex, i) => (
                          <span
                            key={i}
                            className="w-3.5 h-3.5 rounded-full ring-1 ring-white/80"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <h4
                        className={`font-display text-sm font-extrabold truncate ${
                          isCurrentlyLive && ev.id === 'black_friday'
                            ? 'text-[#FACC15]'
                            : 'text-slate-900'
                        }`}
                      >
                        {ev.name}
                      </h4>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 ${
                        isCurrentlyLive
                          ? ev.id === 'black_friday'
                            ? 'bg-[#FACC15] text-black'
                            : 'bg-emerald-600 text-white'
                          : isInCalendarNow
                            ? 'bg-blue-100 text-[#1D4ED8]'
                            : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {isCurrentlyLive ? 'LIVE NOW' : ev.periodLabel}
                    </span>
                  </div>

                  <p
                    className={`text-xs leading-relaxed ${
                      isCurrentlyLive && ev.id === 'black_friday'
                        ? 'text-zinc-300'
                        : 'text-slate-500'
                    }`}
                  >
                    {ev.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5">
                  <button
                    type="button"
                    onClick={() => toggleAutoEventAllowed(ev.id)}
                    className={`text-[11px] font-bold inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      isCurrentlyLive && ev.id === 'black_friday'
                        ? isAutoEnabled
                          ? 'bg-zinc-800 text-emerald-400'
                          : 'bg-zinc-800 text-zinc-400'
                        : isAutoEnabled
                          ? 'bg-white text-emerald-700 border border-emerald-200'
                          : 'bg-white text-slate-500 border border-slate-200'
                    }`}
                  >
                    <Calendar className="w-3 h-3" />
                    <span>{isAutoEnabled ? `Auto (${ev.periodLabel})` : 'Auto Paused'}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {isCurrentlyLive ? (
                      <button
                        type="button"
                        onClick={() => setMasterMode('off')}
                        className="h-8 px-3 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
                      >
                        Turn OFF
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => activateManualEvent(ev.id)}
                        className={`h-8 px-3 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          ev.id === 'black_friday'
                            ? 'bg-[#09090B] hover:bg-zinc-800 text-[#FACC15]'
                            : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                        }`}
                      >
                        Turn ON Now
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* VISUAL OPTIONS: SANTA CAP, FAIRY LIGHTS, INTENSITY & RIBBON MESSAGE */}
      <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] border border-slate-100 space-y-5">
        <div>
          <h3 className="font-display text-base font-extrabold text-slate-900">
            Logo Santa Cap, Lights &amp; Banner Customizer
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Fine-tune the December logo Santa Cap, snowfall/particle intensity, and custom announcement banner text for each event.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* SANTA CAP TOGGLE WITH LIVE BADGE PREVIEW */}
          <div className="md:col-span-4 rounded-2xl bg-[#F4F8FF] p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="relative w-10 h-10 rounded-xl bg-[#1D4ED8] text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">
                {showSantaCap && <SantaCap size="md" />}
                {brandInitial}
              </span>
              <div>
                <p className="text-xs font-extrabold text-slate-900">December Santa Cap</p>
                <p className="text-[11px] text-slate-500">Logo &amp; browser icon hat</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onCommit(
                  { ...draft, seasonalShowSantaCap: !showSantaCap },
                  !showSantaCap
                    ? 'Christmas Santa Cap enabled on store logo & icon'
                    : 'Christmas Santa Cap hidden'
                )
              }
              className={`h-8 px-3 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                showSantaCap
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {showSantaCap ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* FAIRY LIGHTS TOGGLE */}
          <div className="md:col-span-4 rounded-2xl bg-[#F4F8FF] p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold text-slate-900">Christmas Fairy Lights</p>
              <p className="text-[11px] text-slate-500">Twinkling garland along top bar</p>
            </div>
            <button
              type="button"
              onClick={() =>
                onCommit(
                  { ...draft, christmasShowLights: !showLights },
                  !showLights ? 'Fairy lights turned ON' : 'Fairy lights turned OFF'
                )
              }
              className={`h-8 px-3 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                showLights
                  ? 'bg-amber-500 text-white'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {showLights ? 'Visible' : 'Hidden'}
            </button>
          </div>

          {/* PARTICLE INTENSITY */}
          <div className="md:col-span-4 rounded-2xl bg-[#F4F8FF] p-4">
            <label className="block text-xs font-extrabold text-slate-900 mb-2">
              Effect Animation Intensity
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white border border-slate-200/70">
              {(['gentle', 'festive', 'blizzard'] as const).map((level) => {
                const active = intensity === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() =>
                      onCommit(
                        { ...draft, christmasSnowIntensity: level },
                        `Effect intensity set to ${level}`
                      )
                    }
                    className={`h-8 rounded-lg text-[11px] font-bold capitalize transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* CUSTOM BANNER MESSAGE PER EVENT */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Customize Ribbon for Event
            </label>
            <select
              value={editingDef.id}
              onChange={(e) => setEditingBannerEventId(e.target.value as SeasonalEventId)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
            >
              {SEASONAL_EVENTS.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name} ({ev.periodLabel})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-8">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700">
                Top Ribbon Announcement Text ({editingDef.shortLabel})
              </label>
              {currentCustomBanner && (
                <button
                  type="button"
                  onClick={() => handleBannerChange('')}
                  className="text-[11px] font-semibold text-slate-400 hover:text-[#1D4ED8] cursor-pointer"
                >
                  Use Default Text
                </button>
              )}
            </div>
            <input
              type="text"
              value={currentCustomBanner}
              onChange={(e) => handleBannerChange(e.target.value)}
              placeholder={editingDef.defaultBannerText}
              className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
