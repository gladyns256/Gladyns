import React, { useEffect, useState } from 'react';
import {
  Check,
  Crosshair,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Fingerprint,
  Globe,
  Info,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Share2,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  PolicyDurationUnit,
  SiteContactItem,
  SitePolicyClause,
  SiteSettings,
  SiteShowroomHub,
  SiteSocialLink,
  SocialPlatform,
} from '../types/marketplace';
import {
  DEFAULT_SITE_SETTINGS,
  buildWhatsAppUrl,
  formatFCFA,
  formatPolicyDuration,
  fromFCFA,
  normalizePolicyUnit,
  toFCFA,
} from '../utils/marketplaceStorage';
import { CustomSelect } from '../components/CustomSelect';
import { AdminSupabaseStatusCard } from './AdminSupabaseStatusCard';
import {
  SOCIAL_PLATFORM_LIST,
  SocialBrandLogo,
  getSocialPlatformMeta,
  normalizeSocialUrl,
} from '../components/SocialBrandIcons';
import { AdminAuthSession } from '../utils/adminAuth';
import { AdminSecuritySettingsPanel } from './AdminSecuritySettingsPanel';
import { AdminSeasonalEventsPanel } from './AdminSeasonalEventsPanel';
import { resolveActiveSeasonalEvent } from '../utils/seasonalEvents';
import { LanguageToggle } from '../utils/i18n';
import { requestGpsLocation, searchAddressGeocode } from '../utils/activityTracker';

export type AdminSettingsTab =
  | 'brand'
  | 'events'
  | 'security'
  | 'social'
  | 'about'
  | 'locations'
  | 'policies';

interface AdminSettingsWorkspaceProps {
  settings: SiteSettings;
  onSaveSettings: (next: SiteSettings) => void;
  onShowToast: (msg: string) => void;
  adminSession?: AdminAuthSession | null;
  onUpdateAdminSession?: (patch: Partial<AdminAuthSession>) => void;
  onLockAdmin?: (reason?: string) => void;
  initialTab?: AdminSettingsTab;
  adminDisplayName?: string;
  onUpdateAdminDisplayName?: (name: string) => void;
}

export const AdminSettingsWorkspace: React.FC<AdminSettingsWorkspaceProps> = ({
  settings,
  onSaveSettings,
  onShowToast,
  adminSession,
  onUpdateAdminSession,
  onLockAdmin,
  initialTab = 'brand',
  adminDisplayName = 'Store Admin',
  onUpdateAdminDisplayName,
}) => {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [activeTab, setActiveTab] = useState<AdminSettingsTab>(initialTab);
  const [justSynced, setJustSynced] = useState(false);
  const [displayNameDraft, setDisplayNameDraft] = useState(adminDisplayName);
  const [freeDeliveryInput, setFreeDeliveryInput] = useState<string>(() =>
    String(toFCFA(settings.freeDeliveryThresholdUsd, settings.fcfaRate))
  );
  const [standardDeliveryInput, setStandardDeliveryInput] = useState<string>(() =>
    String(toFCFA(settings.standardDeliveryFeeUsd, settings.fcfaRate))
  );
  const [refundDurationInput, setRefundDurationInput] = useState<string>(() =>
    String(settings.refundPolicyDays ?? 14)
  );
  const [warrantyDurationInput, setWarrantyDurationInput] = useState<string>(() =>
    String(settings.warrantyMonths ?? 12)
  );

  useEffect(() => {
    setDisplayNameDraft(adminDisplayName);
  }, [adminDisplayName]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Add new custom contact/info entry state
  const [newContactType, setNewContactType] = useState<SiteContactItem['type']>('whatsapp');
  const [newContactLabel, setNewContactLabel] = useState('');
  const [newContactValue, setNewContactValue] = useState('');

  // Add new showroom hub state
  const [showAddHubForm, setShowAddHubForm] = useState(false);
  const [geocodingTarget, setGeocodingTarget] = useState<string | null>(null);
  const [newHub, setNewHub] = useState<Omit<SiteShowroomHub, 'id'>>({
    name: '',
    badge: 'Express Pickup Hub',
    neighborhood: '',
    address: '',
    hours: 'Mon – Sat: 9:00 AM – 7:30 PM',
    phone: settings.whatsappPhone || '+2250500619923',
    email: settings.supportEmail || 'gladyns256@gmail.com',
    lat: undefined,
    lng: undefined,
  });

  // Add new custom policy clause state
  const [newClauseTitle, setNewClauseTitle] = useState('');
  const [newClauseBody, setNewClauseBody] = useState('');

  // Add new social media logo state
  const [newSocialPlatform, setNewSocialPlatform] = useState<SocialPlatform>('instagram');
  const [newSocialUrl, setNewSocialUrl] = useState('');

  useEffect(() => {
    setDraft(settings);
    setFreeDeliveryInput(String(toFCFA(settings.freeDeliveryThresholdUsd, settings.fcfaRate)));
    setStandardDeliveryInput(String(toFCFA(settings.standardDeliveryFeeUsd, settings.fcfaRate)));
    setRefundDurationInput(String(settings.refundPolicyDays ?? 14));
    setWarrantyDurationInput(String(settings.warrantyMonths ?? 12));
  }, [settings]);

  // Instant live commit so every edit, addition, or removal takes effect immediately across the website
  const commitLive = (next: SiteSettings, toastMsg?: string) => {
    const stamped: SiteSettings = { ...next, settingsVersion: 2 };
    setDraft(stamped);
    onSaveSettings(stamped);
    setJustSynced(true);
    window.setTimeout(() => setJustSynced(false), 1800);
    if (toastMsg) onShowToast(toastMsg);
  };

  const updateField = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    commitLive({ ...draft, [key]: value });
  };

  const clearField = (key: keyof SiteSettings, label: string) => {
    commitLive({ ...draft, [key]: '' }, `${label} removed from live site`);
  };

  const handleManualSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    commitLive(draft, 'All website information is live on storefront');
  };

  const handleReset = () => {
    commitLive(DEFAULT_SITE_SETTINGS, 'Restored Gladyns Marketplace defaults');
  };

  // Custom Contacts CRUD
  const customContacts = draft.customContacts ?? [];

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactLabel.trim() || !newContactValue.trim()) return;
    const item: SiteContactItem = {
      id: `contact-${Date.now()}`,
      type: newContactType,
      label: newContactLabel.trim(),
      value: newContactValue.trim(),
    };
    commitLive(
      { ...draft, customContacts: [...customContacts, item] },
      `Added "${item.label}" live to storefront`
    );
    setNewContactLabel('');
    setNewContactValue('');
  };

  const handleUpdateContact = (id: string, patch: Partial<SiteContactItem>) => {
    commitLive({
      ...draft,
      customContacts: customContacts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const handleRemoveContact = (id: string, label: string) => {
    commitLive(
      { ...draft, customContacts: customContacts.filter((c) => c.id !== id) },
      `Removed "${label}" from storefront`
    );
  };

  // Showroom Hubs CRUD
  const showroomHubs = draft.showroomHubs ?? [];

  const syncLegacyHubFields = (hubs: SiteShowroomHub[], base: SiteSettings): SiteSettings => ({
    ...base,
    showroomHubs: hubs,
    locationMainHub: hubs[0]?.name ?? '',
    locationAddress: hubs[0]?.address ?? '',
    locationHours: hubs[0]?.hours ?? '',
    locationSecondaryHub: hubs[1]?.name ?? '',
    locationSecondaryAddress: hubs[1]?.address ?? '',
  });

  const handleAddHub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHub.name.trim() || !newHub.address.trim()) return;
    const created: SiteShowroomHub = {
      id: `hub-${Date.now()}`,
      name: newHub.name.trim(),
      badge: newHub.badge.trim() || 'Showroom & Pickup',
      neighborhood: newHub.neighborhood.trim() || draft.city || 'Abidjan',
      address: newHub.address.trim(),
      hours: newHub.hours.trim() || 'Mon – Sat: 9:00 AM – 7:30 PM',
      phone: newHub.phone.trim() || draft.whatsappPhone,
      email: newHub.email.trim() || draft.supportEmail,
      lat: typeof newHub.lat === 'number' && Number.isFinite(newHub.lat) ? newHub.lat : undefined,
      lng: typeof newHub.lng === 'number' && Number.isFinite(newHub.lng) ? newHub.lng : undefined,
    };
    const nextHubs = [...showroomHubs, created];
    commitLive(syncLegacyHubFields(nextHubs, draft), `Added "${created.name}" to Locations`);
    setNewHub({
      name: '',
      badge: 'Express Pickup Hub',
      neighborhood: '',
      address: '',
      hours: 'Mon – Sat: 9:00 AM – 7:30 PM',
      phone: draft.whatsappPhone || '+2250500619923',
      email: draft.supportEmail || 'gladyns256@gmail.com',
      lat: undefined,
      lng: undefined,
    });
    setShowAddHubForm(false);
  };

  const handleGeocodeNewHub = async () => {
    const query = [newHub.address, newHub.neighborhood, draft.city, draft.country]
      .filter(Boolean)
      .join(', ');
    if (query.trim().length < 2) {
      onShowToast('Enter a street address or neighborhood first');
      return;
    }
    setGeocodingTarget('new');
    const matches = await searchAddressGeocode(query);
    setGeocodingTarget(null);
    if (matches.length === 0) {
      onShowToast('No exact map coordinates found for that address — try adding city/country');
      return;
    }
    const top = matches[0];
    setNewHub((prev) => ({
      ...prev,
      lat: Number(top.lat.toFixed(6)),
      lng: Number(top.lng.toFixed(6)),
      neighborhood: prev.neighborhood || top.neighborhood || top.city,
    }));
    onShowToast(`Pinned exact coordinates (${top.lat.toFixed(5)}, ${top.lng.toFixed(5)})`);
  };

  const handleUseGpsForNewHub = async () => {
    setGeocodingTarget('new-gps');
    const result = await requestGpsLocation();
    setGeocodingTarget(null);
    if (!result.ok || !result.location || result.location.lat === null || result.location.lng === null) {
      onShowToast(result.error || 'Could not detect GPS coordinates');
      return;
    }
    const loc = result.location;
    setNewHub((prev) => ({
      ...prev,
      lat: Number(loc.lat!.toFixed(6)),
      lng: Number(loc.lng!.toFixed(6)),
      neighborhood: prev.neighborhood || loc.neighborhood || loc.city,
      address: prev.address || loc.street || loc.formattedAddress || prev.address,
    }));
    onShowToast(`GPS pinned: ${loc.lat!.toFixed(5)}, ${loc.lng!.toFixed(5)}`);
  };

  const handleGeocodeExistingHub = async (hub: SiteShowroomHub) => {
    const query = [hub.address, hub.neighborhood, draft.city, draft.country]
      .filter(Boolean)
      .join(', ');
    if (query.trim().length < 2) {
      onShowToast('Enter a street address first');
      return;
    }
    setGeocodingTarget(hub.id);
    const matches = await searchAddressGeocode(query);
    setGeocodingTarget(null);
    if (matches.length === 0) {
      onShowToast('No exact map match found — refine the street address or enter coordinates manually');
      return;
    }
    const top = matches[0];
    handleUpdateHub(hub.id, {
      lat: Number(top.lat.toFixed(6)),
      lng: Number(top.lng.toFixed(6)),
    });
    onShowToast(`Updated "${hub.name}" coordinates (${top.lat.toFixed(5)}, ${top.lng.toFixed(5)})`);
  };

  const handleUseGpsForExistingHub = async (hub: SiteShowroomHub) => {
    setGeocodingTarget(`${hub.id}-gps`);
    const result = await requestGpsLocation();
    setGeocodingTarget(null);
    if (!result.ok || !result.location || result.location.lat === null || result.location.lng === null) {
      onShowToast(result.error || 'Could not detect GPS coordinates');
      return;
    }
    const loc = result.location;
    handleUpdateHub(hub.id, {
      lat: Number(loc.lat!.toFixed(6)),
      lng: Number(loc.lng!.toFixed(6)),
    });
    onShowToast(`Pinned "${hub.name}" to your GPS (${loc.lat!.toFixed(5)}, ${loc.lng!.toFixed(5)})`);
  };

  const handleUpdateHub = (id: string, patch: Partial<SiteShowroomHub>) => {
    const nextHubs = showroomHubs.map((h) => (h.id === id ? { ...h, ...patch } : h));
    commitLive(syncLegacyHubFields(nextHubs, draft));
  };

  const handleRemoveHub = (id: string, name: string) => {
    const nextHubs = showroomHubs.filter((h) => h.id !== id);
    commitLive(syncLegacyHubFields(nextHubs, draft), `Removed "${name}" from Locations`);
  };

  // Custom Policy Clauses CRUD
  const customPolicyClauses = draft.customPolicyClauses ?? [];

  const handleAddClause = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClauseTitle.trim() || !newClauseBody.trim()) return;
    const created: SitePolicyClause = {
      id: `clause-${Date.now()}`,
      title: newClauseTitle.trim(),
      body: newClauseBody.trim(),
    };
    commitLive(
      { ...draft, customPolicyClauses: [...customPolicyClauses, created] },
      `Added policy clause "${created.title}"`
    );
    setNewClauseTitle('');
    setNewClauseBody('');
  };

  const handleUpdateClause = (id: string, patch: Partial<SitePolicyClause>) => {
    commitLive({
      ...draft,
      customPolicyClauses: customPolicyClauses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const handleRemoveClause = (id: string, title: string) => {
    commitLive(
      { ...draft, customPolicyClauses: customPolicyClauses.filter((c) => c.id !== id) },
      `Removed policy clause "${title}"`
    );
  };

  // Social Media Logos CRUD
  const socialLinks = draft.socialLinks ?? [];

  const handleAddSocialLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSocialUrl.trim()) return;
    const meta = getSocialPlatformMeta(newSocialPlatform);
    const created: SiteSocialLink = {
      id: `social-${Date.now()}`,
      platform: newSocialPlatform,
      label: meta.label,
      url: newSocialUrl.trim(),
      active: true,
    };
    commitLive(
      { ...draft, socialLinks: [...socialLinks, created] },
      `Added ${meta.label} logo to website footer`
    );
    setNewSocialUrl('');
  };

  const handleUpdateSocialLink = (id: string, patch: Partial<SiteSocialLink>) => {
    commitLive({
      ...draft,
      socialLinks: socialLinks.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const handleRemoveSocialLink = (id: string, label: string) => {
    commitLive(
      { ...draft, socialLinks: socialLinks.filter((item) => item.id !== id) },
      `Removed ${label} logo from footer`
    );
  };

  const renderClearBtn = (key: keyof SiteSettings, label: string, currentVal: string) =>
    currentVal ? (
      <button
        type="button"
        onClick={() => clearField(key, label)}
        title={`Remove ${label} from website`}
        className="text-[11px] font-semibold text-slate-400 hover:text-[#E11D48] inline-flex items-center gap-1 transition-colors cursor-pointer"
      >
        <X className="w-3 h-3" />
        <span>Remove</span>
      </button>
    ) : (
      <span className="text-[11px] font-medium text-slate-400 italic">Hidden on site</span>
    );

  const activeSocialCount = socialLinks.filter((s) => s.active && s.url.trim()).length;

  const TABS: {
    id: AdminSettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'brand', label: 'Brand, Currency & Contacts', icon: Store },
    { id: 'events', label: 'Seasonal Events & Black Friday', icon: Snowflake },
    { id: 'security', label: 'Admin Security', icon: ShieldCheck },
    { id: 'social', label: `Social Media Logos (${activeSocialCount})`, icon: Share2 },
    { id: 'about', label: 'About Us Page', icon: Sparkles },
    { id: 'locations', label: `Locations & Hubs (${showroomHubs.length})`, icon: MapPin },
    { id: 'policies', label: 'Terms & Refund Policy', icon: FileText },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-5 sm:p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)]">
        <div className="flex items-start gap-3.5">
          <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#1D4ED8] to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Globe className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                Live Website Information &amp; CMS
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {justSynced ? 'Updated Live!' : 'Instant Live Sync'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Edit, remove, or add store name, phone, WhatsApp, email, hubs, About Us, and policies — every change takes effect immediately.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="h-10 px-3.5 rounded-xl bg-[#F4F8FF] hover:bg-slate-200/70 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={() => handleManualSave()}
            className="h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            {justSynced ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{justSynced ? 'Synced Live' : 'Confirm Live'}</span>
          </button>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] text-white shadow-[0_8px_20px_-8px_rgba(29,78,216,0.45)]'
                  : 'bg-white text-slate-600 hover:text-slate-900 shadow-[0_6px_18px_-12px_rgba(15,23,42,0.08)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1A: SEASONAL EVENTS, SANTA CAP & BLACK FRIDAY COMMAND CENTER */}
      {activeTab === 'events' && (
        <AdminSeasonalEventsPanel draft={draft} onCommit={commitLive} />
      )}

      {/* TAB 1B: ADMIN SECURITY & FINGERPRINT UNLOCK */}
      {activeTab === 'security' && adminSession && onUpdateAdminSession && onLockAdmin && (
        <AdminSecuritySettingsPanel
          session={adminSession}
          onUpdateSession={onUpdateAdminSession}
          onLockAdmin={onLockAdmin}
          onShowToast={onShowToast}
        />
      )}

      {/* TAB 1: BRAND, CURRENCY & CONTACTS */}
      {activeTab === 'brand' && (
        <div className="space-y-6">
          {/* ADMIN PORTAL LANGUAGE & ACCOUNT PREFERENCES */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] border border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-6 flex items-center justify-between gap-4 rounded-2xl bg-[#F4F8FF] p-4">
              <div>
                <h3 className="font-display text-sm font-extrabold text-slate-900">
                  Admin Portal Language
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Switch your Admin dashboard between English and Français without affecting storefront customers.
                </p>
              </div>
              <div className="shrink-0">
                <LanguageToggle />
              </div>
            </div>

            {onUpdateAdminDisplayName && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateAdminDisplayName(displayNameDraft);
                }}
                className="lg:col-span-6 flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-2xl bg-[#F4F8FF] p-4"
              >
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Admin Display Name
                  </label>
                  <input
                    type="text"
                    value={displayNameDraft}
                    onChange={(e) => setDisplayNameDraft(e.target.value)}
                    placeholder="Store Admin"
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold self-end whitespace-nowrap cursor-pointer"
                >
                  Save Name
                </button>
              </form>
            )}
          </div>

          <form onSubmit={handleManualSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-5">
              <div>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Store Identity &amp; Primary Contact Info
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Updates your storefront header, footer, browser title, checkout receipts, and WhatsApp links immediately.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Website / Store Name</label>
                    <span className="text-[11px] font-semibold text-[#1D4ED8]">Header, Footer &amp; Tab Title</span>
                  </div>
                  <input
                    type="text"
                    value={draft.storeName}
                    onChange={(e) => updateField('storeName', e.target.value)}
                    placeholder="Gladyns Marketplace"
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Brand Tagline</label>
                    {renderClearBtn('storeTagline', 'Brand Tagline', draft.storeTagline)}
                  </div>
                  <input
                    type="text"
                    value={draft.storeTagline}
                    onChange={(e) => updateField('storeTagline', e.target.value)}
                    placeholder="Verified Official Tech, Audio & Lifestyle Marketplace — Abidjan"
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Country</label>
                    {renderClearBtn('country', 'Country', draft.country)}
                  </div>
                  <input
                    type="text"
                    value={draft.country}
                    onChange={(e) => updateField('country', e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Primary City</label>
                    {renderClearBtn('city', 'City', draft.city)}
                  </div>
                  <input
                    type="text"
                    value={draft.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Official WhatsApp Number</label>
                    {renderClearBtn('whatsappPhone', 'WhatsApp Number', draft.whatsappPhone)}
                  </div>
                  <div className="relative">
                    <MessageCircle className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={draft.whatsappPhone}
                      onChange={(e) => updateField('whatsappPhone', e.target.value)}
                      placeholder="+2250500619923"
                      className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F4F8FF] text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Support Phone Line</label>
                    {renderClearBtn('supportPhone', 'Support Phone', draft.supportPhone)}
                  </div>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#1D4ED8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={draft.supportPhone}
                      onChange={(e) => updateField('supportPhone', e.target.value)}
                      placeholder="+2250500619923"
                      className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F4F8FF] text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Support Email</label>
                    {renderClearBtn('supportEmail', 'Support Email', draft.supportEmail)}
                  </div>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={draft.supportEmail}
                      onChange={(e) => updateField('supportEmail', e.target.value)}
                      placeholder="gladyns256@gmail.com"
                      className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#F4F8FF] text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Business RCCM / Tax ID</label>
                    {renderClearBtn('rccmTaxId', 'RCCM / Tax ID', draft.rccmTaxId)}
                  </div>
                  <input
                    type="text"
                    value={draft.rccmTaxId}
                    onChange={(e) => updateField('rccmTaxId', e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] font-mono text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
              </div>
            </div>

            {/* Currency & Delivery Rules */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-5">
              <div>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Currency &amp; Delivery Rules ({draft.currencySymbol || 'FCFA'})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure FCFA exchange conversion, delivery thresholds, and active promo codes.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Currency Code
                  </label>
                  <input
                    type="text"
                    value={draft.currencyCode}
                    onChange={(e) => updateField('currencyCode', e.target.value.toUpperCase())}
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] font-mono text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Display Symbol
                  </label>
                  <input
                    type="text"
                    value={draft.currencySymbol}
                    onChange={(e) => updateField('currencySymbol', e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>

                <div className="col-span-2 rounded-xl bg-[#F4F8FF] border border-slate-200/80 px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Official Store Currency · Côte d&apos;Ivoire
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      All storefront prices, cart totals, receipts, and admin metrics are denominated in Franc CFA (FCFA / XOF).
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#1D4ED8]/10 text-[#1D4ED8] font-mono text-xs font-extrabold shrink-0">
                    {draft.currencySymbol || 'FCFA'} ({draft.currencyCode || 'XOF'})
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Free Delivery Over (FCFA)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={freeDeliveryInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^\d]/g, '');
                      setFreeDeliveryInput(digits);
                      const fcfaVal = digits === '' ? 0 : Math.max(0, Number(digits));
                      updateField('freeDeliveryThresholdUsd', fromFCFA(fcfaVal, draft.fcfaRate));
                    }}
                    onBlur={() => {
                      setFreeDeliveryInput(
                        String(toFCFA(draft.freeDeliveryThresholdUsd, draft.fcfaRate))
                      );
                    }}
                    placeholder="e.g. 90000 (0 = always charge)"
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                  <p className="text-[10px] text-slate-400 mt-1 tabular-nums">
                    {toFCFA(draft.freeDeliveryThresholdUsd, draft.fcfaRate) > 0
                      ? `Free delivery at ${formatFCFA(draft.freeDeliveryThresholdUsd, draft.fcfaRate)}+`
                      : 'No free-delivery threshold (transport fee applies to all orders)'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Standard Delivery / Transport Fee (FCFA)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={standardDeliveryInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^\d]/g, '');
                      setStandardDeliveryInput(digits);
                      const fcfaVal = digits === '' ? 0 : Math.max(0, Number(digits));
                      updateField('standardDeliveryFeeUsd', fromFCFA(fcfaVal, draft.fcfaRate));
                    }}
                    onBlur={() => {
                      setStandardDeliveryInput(
                        String(toFCFA(draft.standardDeliveryFeeUsd, draft.fcfaRate))
                      );
                    }}
                    placeholder="e.g. 2000"
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                  <p className="text-[10px] text-slate-400 mt-1 tabular-nums">
                    {toFCFA(draft.standardDeliveryFeeUsd, draft.fcfaRate) === 0
                      ? 'Free delivery on all orders'
                      : `${formatFCFA(draft.standardDeliveryFeeUsd, draft.fcfaRate)} per order`}
                  </p>
                </div>

                <div className="col-span-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">Active Promo Code</label>
                    {renderClearBtn('activePromoCode', 'Promo Code', draft.activePromoCode)}
                  </div>
                  <input
                    type="text"
                    value={draft.activePromoCode}
                    onChange={(e) => updateField('activePromoCode', e.target.value.toUpperCase())}
                    placeholder="SAVE10"
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] font-mono text-sm font-bold text-[#1D4ED8] uppercase focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
              </div>

              {draft.whatsappPhone && (
                <a
                  href={buildWhatsAppUrl(
                    draft.whatsappPhone,
                    `Hello ${draft.storeName || 'Gladyns Marketplace'}!`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>Test Live WhatsApp Line ({draft.whatsappPhone})</span>
                </a>
              )}
            </div>
          </form>

          {/* SEASONAL EVENTS, SANTA CAP & BLACK FRIDAY QUICK CONTROL (ADMIN ONLY) */}
          {(() => {
            const liveSeasonal = resolveActiveSeasonalEvent(draft, new Date());
            const currentMode = draft.seasonalMode || 'auto';
            return (
              <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-4 border border-blue-100/70">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                        liveSeasonal?.id === 'black_friday'
                          ? 'bg-[#09090B] text-[#FACC15]'
                          : 'bg-gradient-to-br from-[#0B1F4D] to-[#1D4ED8] text-amber-300'
                      }`}
                    >
                      <Snowflake className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-extrabold text-slate-900">
                          Seasonal Events, Santa Cap &amp; Black Friday
                        </h3>
                        <span className="text-[11px] font-bold text-[#1D4ED8]">
                          {liveSeasonal
                            ? `Live: ${liveSeasonal.name} (${currentMode === 'manual' ? 'Manual' : 'Auto'})`
                            : 'All Effects OFF'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Admin-only control for all 8 monthly events, December Santa Cap logo, and full-web Black Friday style.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('events')}
                    className="h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Open All 8 Events &amp; Options</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      commitLive(
                        { ...draft, seasonalMode: 'auto', christmasEffectsEnabled: true },
                        'Auto calendar mode enabled across all 8 seasonal periods'
                      )
                    }
                    className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      currentMode === 'auto'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-[#F4F8FF] text-slate-700 hover:bg-blue-50'
                    }`}
                  >
                    Auto by Month
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      commitLive(
                        {
                          ...draft,
                          seasonalMode: 'manual',
                          seasonalManualEvent: 'black_friday',
                          christmasEffectsEnabled: true,
                        },
                        'Black Friday full-web style turned ON!'
                      )
                    }
                    className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      liveSeasonal?.id === 'black_friday'
                        ? 'bg-[#09090B] text-[#FACC15] ring-1 ring-[#FACC15]'
                        : 'bg-zinc-900 text-zinc-200 hover:text-[#FACC15]'
                    }`}
                  >
                    Black Friday Mode ON
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      commitLive(
                        {
                          ...draft,
                          seasonalMode: 'manual',
                          seasonalManualEvent: 'christmas',
                          christmasEffectsEnabled: true,
                        },
                        'Christmas & Santa Cap mode turned ON!'
                      )
                    }
                    className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      liveSeasonal?.id === 'christmas' && currentMode === 'manual'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#F4F8FF] text-slate-700 hover:bg-blue-50'
                    }`}
                  >
                    Christmas + Santa Cap ON
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      commitLive(
                        { ...draft, seasonalMode: 'off', christmasEffectsEnabled: false },
                        'All seasonal effects turned OFF'
                      )
                    }
                    className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      currentMode === 'off'
                        ? 'bg-rose-600 text-white'
                        : 'bg-[#F4F8FF] text-rose-700 hover:bg-rose-50'
                    }`}
                  >
                    All OFF
                  </button>
                </div>
              </div>
            );
          })()}

          {/* SUPABASE CLOUD DATABASE SYNC STATUS */}
          <AdminSupabaseStatusCard onNotify={onShowToast} />

          {/* ADD / EDIT / REMOVE EXTRA WEBSITE INFO & CONTACTS */}
          <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Additional Website Info, Contacts &amp; Social Channels
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add extra WhatsApp lines, Instagram/TikTok/Facebook handles, extra phone numbers, or custom store notes — displayed live in the storefront footer.
                </p>
              </div>
              <span className="text-xs font-bold text-[#1D4ED8] bg-blue-50 px-3 py-1 rounded-xl self-start sm:self-auto">
                {customContacts.length} custom {customContacts.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {customContacts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {customContacts.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#F4F8FF] p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] inline-flex items-center gap-1.5">
                        {item.type === 'whatsapp' && <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />}
                        {item.type === 'phone' && <Phone className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                        {item.type === 'email' && <Mail className="w-3.5 h-3.5 text-blue-600" />}
                        {item.type === 'social' && <Globe className="w-3.5 h-3.5 text-rose-500" />}
                        {item.type === 'info' && <Info className="w-3.5 h-3.5 text-slate-500" />}
                        <span>{item.type}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveContact(item.id, item.label)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E11D48] hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => handleUpdateContact(item.id, { label: e.target.value })}
                        placeholder="Label (e.g. Instagram)"
                        className="h-9 px-3 rounded-xl bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                      <input
                        type="text"
                        value={item.value}
                        onChange={(e) => handleUpdateContact(item.id, { value: e.target.value })}
                        placeholder="Value (e.g. @gladynsmarket)"
                        className="h-9 px-3 rounded-xl bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddContact}
              className="rounded-2xl bg-[#F4F8FF] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Type</label>
                <CustomSelect
                  ariaLabel="Contact info type"
                  value={newContactType}
                  onChange={(v) => setNewContactType(v as SiteContactItem['type'])}
                  options={[
                    { value: 'whatsapp', label: 'WhatsApp Line' },
                    { value: 'phone', label: 'Phone Number' },
                    { value: 'email', label: 'Email Address' },
                    { value: 'social', label: 'Social Handle / Link' },
                    { value: 'info', label: 'General Store Info' },
                  ]}
                  className="w-full h-10 px-3 rounded-xl bg-white text-xs font-semibold text-slate-900"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Label</label>
                <input
                  type="text"
                  value={newContactLabel}
                  onChange={(e) => setNewContactLabel(e.target.value)}
                  placeholder="e.g. Instagram or Sales Line"
                  className="w-full h-10 px-3 rounded-xl bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Value</label>
                <input
                  type="text"
                  value={newContactValue}
                  onChange={(e) => setNewContactValue(e.target.value)}
                  placeholder="e.g. @gladynsmarketplace or +225..."
                  className="w-full h-10 px-3 rounded-xl bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Info</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: SOCIAL MEDIA LOGOS FOR WEBSITE FOOTER */}
      {activeTab === 'social' && (
        <div className="space-y-6">
          {/* Live Footer Preview */}
          <div className="rounded-3xl bg-gradient-to-r from-[#E0F2FE]/85 via-[#EFF6FF] to-white border border-blue-200/80 text-slate-900 p-6 shadow-[0_14px_34px_-18px_rgba(29,78,216,0.18)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8]">
                Live Web Footer Preview
              </p>
              <h3 className="font-display text-base font-extrabold text-slate-900 mt-1">
                Follow {draft.storeName || 'Gladyns Marketplace'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Active logos appear immediately in the storefront footer.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {socialLinks.filter((s) => s.active && s.url.trim()).length === 0 ? (
                <span className="text-xs text-slate-500 italic">
                  No active social logos — add one below
                </span>
              ) : (
                socialLinks
                  .filter((s) => s.active && s.url.trim())
                  .map((item) => {
                    const meta = getSocialPlatformMeta(item.platform);
                    return (
                      <a
                        key={item.id}
                        href={normalizeSocialUrl(item.platform, item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`${meta.label}: ${item.url}`}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 ${meta.bgClass} ${meta.hoverClass}`}
                      >
                        <SocialBrandLogo platform={item.platform} className="w-[18px] h-[18px]" />
                      </a>
                    );
                  })
              )}
            </div>
          </div>

          {/* Add New Social Media Logo Card */}
          <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-5">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">
                Add Social Media Logo to Footer
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pick a social platform logo, enter your profile link, handle, or phone number, and publish it live.
              </p>
            </div>

            {/* Platform Visual Picker */}
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
              {SOCIAL_PLATFORM_LIST.map((plat) => {
                const selected = newSocialPlatform === plat.id;
                return (
                  <button
                    key={plat.id}
                    type="button"
                    onClick={() => setNewSocialPlatform(plat.id)}
                    className={`rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#1D4ED8] text-white shadow-[0_10px_22px_-10px_rgba(29,78,216,0.55)]'
                        : 'bg-[#F4F8FF] text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <SocialBrandLogo platform={plat.id} className="w-5 h-5" />
                    <span className="text-[11px] font-bold truncate max-w-full">
                      {plat.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleAddSocialLink}
              className="rounded-2xl bg-[#F4F8FF] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-9">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {getSocialPlatformMeta(newSocialPlatform).label} Link or Handle
                </label>
                <input
                  type="text"
                  required
                  value={newSocialUrl}
                  onChange={(e) => setNewSocialUrl(e.target.value)}
                  placeholder={getSocialPlatformMeta(newSocialPlatform).placeholder}
                  className="w-full h-10 px-3.5 rounded-xl bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Logo to Footer</span>
                </button>
              </div>
            </form>
          </div>

          {/* Manage Existing Social Media Logos */}
          <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Configured Footer Social Logos ({socialLinks.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Edit URLs, swap platforms, hide/show on the footer, or remove logos anytime.
                </p>
              </div>
            </div>

            {socialLinks.length === 0 ? (
              <div className="rounded-2xl bg-[#F4F8FF] p-8 text-center">
                <Share2 className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">No social media logos added yet</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Select a platform above to display its logo in your website footer.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {socialLinks.map((item) => {
                  const meta = getSocialPlatformMeta(item.platform);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl p-4 transition-colors grid grid-cols-1 md:grid-cols-12 gap-3 items-center ${
                        item.active ? 'bg-[#F4F8FF]' : 'bg-slate-50/60 opacity-65'
                      }`}
                    >
                      <div className="md:col-span-4 flex items-center gap-3">
                        <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.bgClass}`}>
                          <SocialBrandLogo platform={item.platform} className="w-4.5 h-4.5" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <CustomSelect
                            ariaLabel="Social platform"
                            value={item.platform}
                            onChange={(val) => {
                              const nextPlat = val as SocialPlatform;
                              const nextMeta = getSocialPlatformMeta(nextPlat);
                              handleUpdateSocialLink(item.id, {
                                platform: nextPlat,
                                label: nextMeta.label,
                              });
                            }}
                            options={SOCIAL_PLATFORM_LIST.map((p) => ({
                              value: p.id,
                              label: p.label,
                            }))}
                            className="w-full h-9 px-3 rounded-xl bg-white text-xs font-bold text-slate-900"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-5">
                        <input
                          type="text"
                          value={item.url}
                          onChange={(e) =>
                            handleUpdateSocialLink(item.id, { url: e.target.value })
                          }
                          placeholder={meta.placeholder}
                          className="w-full h-9 px-3 rounded-xl bg-white text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                        />
                      </div>

                      <div className="md:col-span-3 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateSocialLink(item.id, { active: !item.active })
                          }
                          className={`h-9 px-3 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            item.active
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-slate-200/80 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {item.active ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Visible</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Hidden</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveSocialLink(item.id, meta.label)}
                          title={`Delete ${meta.label}`}
                          className="h-9 w-9 rounded-xl bg-white hover:bg-rose-50 text-slate-400 hover:text-[#E11D48] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ABOUT US PAGE */}
      {activeTab === 'about' && (
        <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-5">
          <div>
            <h3 className="font-display text-base font-extrabold text-slate-900">
              About Us Page Content
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Every edit or removal updates the live About Us page immediately.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">Hero Headline</label>
                {renderClearBtn('aboutHeadline', 'About Headline', draft.aboutHeadline)}
              </div>
              <input
                type="text"
                value={draft.aboutHeadline}
                onChange={(e) => updateField('aboutHeadline', e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">Hero Subtitle</label>
                {renderClearBtn('aboutSubtitle', 'About Subtitle', draft.aboutSubtitle)}
              </div>
              <textarea
                rows={2}
                value={draft.aboutSubtitle}
                onChange={(e) => updateField('aboutSubtitle', e.target.value)}
                className="w-full p-4 rounded-xl bg-[#F4F8FF] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 resize-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">Brand Story Paragraph</label>
                {renderClearBtn('aboutStory', 'Brand Story', draft.aboutStory)}
              </div>
              <textarea
                rows={5}
                value={draft.aboutStory}
                onChange={(e) => updateField('aboutStory', e.target.value)}
                className="w-full p-4 rounded-xl bg-[#F4F8FF] text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LOCATIONS & HUBS (ADD / EDIT / REMOVE) */}
      {activeTab === 'locations' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">
                Showrooms &amp; Pickup Hubs ({showroomHubs.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Edit, delete, or add physical pickup locations — reflected live on Our Location &amp; Footer.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddHubForm((v) => !v)}
              className="h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddHubForm ? 'Cancel New Hub' : 'Add New Location Hub'}</span>
            </button>
          </div>

          {showAddHubForm && (
            <form
              onSubmit={handleAddHub}
              className="bg-white rounded-3xl p-6 shadow-[0_14px_34px_-18px_rgba(29,78,216,0.22)] ring-1 ring-[#1D4ED8]/15 space-y-4"
            >
              <h4 className="font-display text-sm font-extrabold text-[#1D4ED8]">
                Create New Store Location
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Hub Name *</label>
                  <input
                    type="text"
                    required
                    value={newHub.name}
                    onChange={(e) => setNewHub({ ...newHub, name: e.target.value })}
                    placeholder="e.g. Gladyns Plateau Express"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Neighborhood</label>
                  <input
                    type="text"
                    value={newHub.neighborhood}
                    onChange={(e) => setNewHub({ ...newHub, neighborhood: e.target.value })}
                    placeholder="e.g. Plateau · Abidjan"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Badge</label>
                  <input
                    type="text"
                    value={newHub.badge}
                    onChange={(e) => setNewHub({ ...newHub, badge: e.target.value })}
                    placeholder="Flagship Showroom"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Street Address *</label>
                  <input
                    type="text"
                    required
                    value={newHub.address}
                    onChange={(e) => setNewHub({ ...newHub, address: e.target.value })}
                    placeholder="Avenue Chardy, Plateau, Abidjan"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Opening Hours</label>
                  <input
                    type="text"
                    value={newHub.hours}
                    onChange={(e) => setNewHub({ ...newHub, hours: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Hub Phone</label>
                  <input
                    type="text"
                    value={newHub.phone}
                    onChange={(e) => setNewHub({ ...newHub, phone: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Hub Email</label>
                  <input
                    type="email"
                    value={newHub.email}
                    onChange={(e) => setNewHub({ ...newHub, email: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Latitude (Exact GPS)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={newHub.lat ?? ''}
                    onChange={(e) =>
                      setNewHub({
                        ...newHub,
                        lat: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    placeholder="e.g. 5.360100"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Longitude (Exact GPS)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={newHub.lng ?? ''}
                    onChange={(e) =>
                      setNewHub({
                        ...newHub,
                        lng: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    placeholder="e.g. -3.968500"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={geocodingTarget === 'new'}
                      onClick={handleGeocodeNewHub}
                      className="h-9 px-3.5 rounded-xl bg-[#F4F8FF] hover:bg-blue-50 text-[#1D4ED8] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {geocodingTarget === 'new' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Search className="w-3.5 h-3.5" />
                      )}
                      <span>Find Coordinates from Address</span>
                    </button>
                    <button
                      type="button"
                      disabled={geocodingTarget === 'new-gps'}
                      onClick={handleUseGpsForNewHub}
                      className="h-9 px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {geocodingTarget === 'new-gps' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Crosshair className="w-3.5 h-3.5" />
                      )}
                      <span>Pin My Current GPS</span>
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save &amp; Publish Hub</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {showroomHubs.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)]">
              <MapPin className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">No physical hubs published</p>
              <p className="text-xs text-slate-500 mt-1">
                Click &ldquo;Add New Location Hub&rdquo; to display showrooms or pickup desks on your website.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {showroomHubs.map((hub, idx) => (
                <div
                  key={hub.id}
                  className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1D4ED8] inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" />
                      <span>Location #{idx + 1}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveHub(hub.id, hub.name)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#E11D48] hover:bg-rose-50 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Hub</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Hub Name</label>
                      <input
                        type="text"
                        value={hub.name}
                        onChange={(e) => handleUpdateHub(hub.id, { name: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Neighborhood</label>
                      <input
                        type="text"
                        value={hub.neighborhood}
                        onChange={(e) => handleUpdateHub(hub.id, { neighborhood: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Badge Label</label>
                      <input
                        type="text"
                        value={hub.badge}
                        onChange={(e) => handleUpdateHub(hub.id, { badge: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Street Address</label>
                      <input
                        type="text"
                        value={hub.address}
                        onChange={(e) => handleUpdateHub(hub.id, { address: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Opening Hours</label>
                      <input
                        type="text"
                        value={hub.hours}
                        onChange={(e) => handleUpdateHub(hub.id, { hours: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Phone</label>
                      <input
                        type="text"
                        value={hub.phone}
                        onChange={(e) => handleUpdateHub(hub.id, { phone: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Email</label>
                      <input
                        type="email"
                        value={hub.email}
                        onChange={(e) => handleUpdateHub(hub.id, { email: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Latitude (Exact Map Pin)
                      </label>
                      <input
                        type="number"
                        step="0.000001"
                        value={hub.lat ?? ''}
                        onChange={(e) =>
                          handleUpdateHub(hub.id, {
                            lat: e.target.value === '' ? undefined : Number(e.target.value),
                          })
                        }
                        placeholder="e.g. 5.360100"
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Longitude (Exact Map Pin)
                      </label>
                      <input
                        type="number"
                        step="0.000001"
                        value={hub.lng ?? ''}
                        onChange={(e) =>
                          handleUpdateHub(hub.id, {
                            lng: e.target.value === '' ? undefined : Number(e.target.value),
                          })
                        }
                        placeholder="e.g. -3.968500"
                        className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                    </div>
                    <div className="sm:col-span-2 flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={geocodingTarget === hub.id}
                        onClick={() => handleGeocodeExistingHub(hub)}
                        className="h-8 px-3 rounded-xl bg-[#F4F8FF] hover:bg-blue-50 text-[#1D4ED8] text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {geocodingTarget === hub.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Search className="w-3.5 h-3.5" />
                        )}
                        <span>Lookup Address Pin</span>
                      </button>
                      <button
                        type="button"
                        disabled={geocodingTarget === `${hub.id}-gps`}
                        onClick={() => handleUseGpsForExistingHub(hub)}
                        className="h-8 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {geocodingTarget === `${hub.id}-gps` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Crosshair className="w-3.5 h-3.5" />
                        )}
                        <span>Use My GPS</span>
                      </button>
                      {typeof hub.lat === 'number' && typeof hub.lng === 'number' && (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${hub.lat},${hub.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Verify Pin</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TERMS & REFUND POLICY (WITH CUSTOM CLAUSES ADD/EDIT/REMOVE) */}
      {activeTab === 'policies' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-5">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#1D4ED8]" />
              <div>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  Terms &amp; Conditions and Refund Policy
                </h3>
                <p className="text-xs text-slate-500">
                  Changes sync immediately to your Terms &amp; Conditions and Refund Policy storefront pages.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(() => {
                const refundUnit = normalizePolicyUnit(draft.refundPolicyUnit, 'days');
                const refundPresets: Array<{ label: string; value: number; unit: PolicyDurationUnit }> = [
                  { label: '1 Day', value: 1, unit: 'days' },
                  { label: '3 Days', value: 3, unit: 'days' },
                  { label: '1 Week', value: 1, unit: 'weeks' },
                  { label: '7 Days', value: 7, unit: 'days' },
                  { label: '14 Days', value: 14, unit: 'days' },
                  { label: '1 Month', value: 1, unit: 'months' },
                ];
                return (
                  <div className="rounded-2xl bg-[#F8FAFF] border border-slate-100 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700">
                        Return &amp; Refund Window
                      </label>
                      <span className="text-[11px] font-bold text-[#1D4ED8] bg-blue-50 px-2.5 py-0.5 rounded-full">
                        Live: {formatPolicyDuration(draft.refundPolicyDays, refundUnit)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="e.g. 1, 3, 7"
                        value={refundDurationInput}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 3);
                          setRefundDurationInput(raw);
                          if (raw !== '') {
                            const parsed = Math.min(365, Math.max(1, Number(raw)));
                            if (parsed !== draft.refundPolicyDays) {
                              commitLive({ ...draft, refundPolicyDays: parsed, refundPolicyUnit: refundUnit });
                            }
                          }
                        }}
                        onBlur={() => {
                          if (!refundDurationInput || Number(refundDurationInput) < 1) {
                            setRefundDurationInput(String(draft.refundPolicyDays || 1));
                          }
                        }}
                        className="w-24 sm:w-28 h-11 px-4 rounded-xl bg-white border border-slate-200/80 text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                      <select
                        value={refundUnit}
                        onChange={(e) => {
                          const nextUnit = normalizePolicyUnit(e.target.value, 'days');
                          commitLive(
                            { ...draft, refundPolicyUnit: nextUnit },
                            `Return window set to ${formatPolicyDuration(draft.refundPolicyDays, nextUnit)}`
                          );
                        }}
                        className="flex-1 h-11 px-3.5 rounded-xl bg-white border border-slate-200/80 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 cursor-pointer"
                      >
                        <option value="days">{draft.refundPolicyDays === 1 ? 'Day' : 'Days'}</option>
                        <option value="weeks">{draft.refundPolicyDays === 1 ? 'Week' : 'Weeks'}</option>
                        <option value="months">{draft.refundPolicyDays === 1 ? 'Month' : 'Months'}</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {refundPresets.map((preset) => {
                        const active =
                          draft.refundPolicyDays === preset.value && refundUnit === preset.unit;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setRefundDurationInput(String(preset.value));
                              commitLive(
                                {
                                  ...draft,
                                  refundPolicyDays: preset.value,
                                  refundPolicyUnit: preset.unit,
                                },
                                `Return window set to ${preset.label}`
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1D4ED8] text-white'
                                : 'bg-white text-slate-600 border border-slate-200/80 hover:border-[#1D4ED8]/40 hover:text-[#1D4ED8]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const warrantyUnit = normalizePolicyUnit(draft.warrantyUnit, 'months');
                const warrantyPresets: Array<{ label: string; value: number; unit: PolicyDurationUnit }> = [
                  { label: '3 Days', value: 3, unit: 'days' },
                  { label: '1 Week', value: 1, unit: 'weeks' },
                  { label: '1 Month', value: 1, unit: 'months' },
                  { label: '3 Months', value: 3, unit: 'months' },
                  { label: '6 Months', value: 6, unit: 'months' },
                  { label: '12 Months', value: 12, unit: 'months' },
                ];
                return (
                  <div className="rounded-2xl bg-[#F8FAFF] border border-slate-100 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700">
                        Official Brand Warranty
                      </label>
                      <span className="text-[11px] font-bold text-[#1D4ED8] bg-blue-50 px-2.5 py-0.5 rounded-full">
                        Live: {formatPolicyDuration(draft.warrantyMonths, warrantyUnit)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="e.g. 1, 3, 7"
                        value={warrantyDurationInput}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 3);
                          setWarrantyDurationInput(raw);
                          if (raw !== '') {
                            const parsed = Math.min(365, Math.max(1, Number(raw)));
                            if (parsed !== draft.warrantyMonths) {
                              commitLive({ ...draft, warrantyMonths: parsed, warrantyUnit });
                            }
                          }
                        }}
                        onBlur={() => {
                          if (!warrantyDurationInput || Number(warrantyDurationInput) < 1) {
                            setWarrantyDurationInput(String(draft.warrantyMonths || 1));
                          }
                        }}
                        className="w-24 sm:w-28 h-11 px-4 rounded-xl bg-white border border-slate-200/80 text-sm font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                      />
                      <select
                        value={warrantyUnit}
                        onChange={(e) => {
                          const nextUnit = normalizePolicyUnit(e.target.value, 'months');
                          commitLive(
                            { ...draft, warrantyUnit: nextUnit },
                            `Warranty set to ${formatPolicyDuration(draft.warrantyMonths, nextUnit)}`
                          );
                        }}
                        className="flex-1 h-11 px-3.5 rounded-xl bg-white border border-slate-200/80 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 cursor-pointer"
                      >
                        <option value="days">{draft.warrantyMonths === 1 ? 'Day' : 'Days'}</option>
                        <option value="weeks">{draft.warrantyMonths === 1 ? 'Week' : 'Weeks'}</option>
                        <option value="months">{draft.warrantyMonths === 1 ? 'Month' : 'Months'}</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {warrantyPresets.map((preset) => {
                        const active =
                          draft.warrantyMonths === preset.value && warrantyUnit === preset.unit;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setWarrantyDurationInput(String(preset.value));
                              commitLive(
                                {
                                  ...draft,
                                  warrantyMonths: preset.value,
                                  warrantyUnit: preset.unit,
                                },
                                `Warranty set to ${preset.label}`
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1D4ED8] text-white'
                                : 'bg-white text-slate-600 border border-slate-200/80 hover:border-[#1D4ED8]/40 hover:text-[#1D4ED8]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Terms &amp; Conditions Summary
                  </label>
                  {renderClearBtn('termsSummary', 'Terms Summary', draft.termsSummary)}
                </div>
                <textarea
                  rows={3}
                  value={draft.termsSummary}
                  onChange={(e) => updateField('termsSummary', e.target.value)}
                  className="w-full p-4 rounded-xl bg-[#F4F8FF] text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Refund &amp; Exchange Policy Summary
                  </label>
                  {renderClearBtn('refundPolicySummary', 'Refund Summary', draft.refundPolicySummary)}
                </div>
                <textarea
                  rows={3}
                  value={draft.refundPolicySummary}
                  onChange={(e) => updateField('refundPolicySummary', e.target.value)}
                  className="w-full p-4 rounded-xl bg-[#F4F8FF] text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                />
              </div>
            </div>
          </div>

          {/* Add / Edit / Remove Custom Policy Clauses */}
          <div className="bg-white rounded-3xl p-6 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] space-y-5">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">
                Custom Policy Clauses ({customPolicyClauses.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Add extra rules, delivery terms, or customer notices — published immediately on your Terms &amp; Refund pages.
              </p>
            </div>

            {customPolicyClauses.length > 0 && (
              <div className="space-y-3">
                {customPolicyClauses.map((clause, i) => (
                  <div key={clause.id} className="rounded-2xl bg-[#F4F8FF] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                        Custom Clause #{i + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveClause(clause.id, clause.title)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E11D48] hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={clause.title}
                      onChange={(e) => handleUpdateClause(clause.id, { title: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                    <textarea
                      rows={2}
                      value={clause.body}
                      onChange={(e) => handleUpdateClause(clause.id, { body: e.target.value })}
                      className="w-full p-3 rounded-xl bg-white text-xs text-slate-700 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddClause} className="rounded-2xl bg-[#F4F8FF] p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Clause Title
                  </label>
                  <input
                    type="text"
                    value={newClauseTitle}
                    onChange={(e) => setNewClauseTitle(e.target.value)}
                    placeholder="e.g. Same-Day Express Delivery Guarantee"
                    className="w-full h-10 px-3.5 rounded-xl bg-white text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Clause Details
                  </label>
                  <input
                    type="text"
                    value={newClauseBody}
                    onChange={(e) => setNewClauseBody(e.target.value)}
                    placeholder="Write the full policy note shown to customers..."
                    className="w-full h-10 px-3.5 rounded-xl bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                  />
                </div>
                <div className="sm:col-span-2 flex items-end">
                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Clause</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
