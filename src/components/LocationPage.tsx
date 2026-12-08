import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Clock,
  Phone,
  Navigation,
  Copy,
  Check,
  CheckCircle2,
  Truck,
  Store,
  Wrench,
  Calendar,
  Sparkles,
  ExternalLink,
  RotateCcw,
  Car,
  Footprints,
  TrainFront,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { AppView, Product, SiteSettings } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { ShareLinkButton } from './ShareLinkButton';
import { CustomSelect } from './CustomSelect';
import { updateAccurateLocationFromCoords } from '../utils/activityTracker';

function haversineDistanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function buildOsmEmbedUrl(lat: number, lng: number, delta = 0.012): string {
  const minLng = (lng - delta).toFixed(6);
  const minLat = (lat - delta * 0.72).toFixed(6);
  const maxLng = (lng + delta).toFixed(6);
  const maxLat = (lat + delta * 0.72).toFixed(6);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng}%2C${minLat}%2C${maxLng}%2C${maxLat}&layer=mapnik&marker=${lat.toFixed(6)}%2C${lng.toFixed(6)}`;
}

const LOCATION_HERO_IMAGES: HeroSlideImage[] = [
  { src: '/src/assets/images/cat_home_bento_1794953199806.jpg', alt: 'Gladyns Marketplace Flagship Showrooms' },
  { src: '/src/assets/images/hero_studio_audio_1794782508381.jpg', alt: 'Cocody Riviera Listening Lounge' },
  { src: '/src/assets/images/prod_oled_monitor_1794782509161.jpg', alt: 'Abidjan Creator Experience Bar' },
  { src: '/src/assets/images/prod_laptop_silver_1794953195870.jpg', alt: 'Marcory Zone 4 Certified Tech Bar' },
  { src: '/src/assets/images/cat_phones_bento_1794953197990.jpg', alt: 'Express Local Pickup Counter' },
];

interface LocationPageProps {
  siteSettings?: SiteSettings;
  products?: Product[];
  onNavigate: (view: AppView) => void;
  onBackHome: () => void;
  onShowToast?: (message: string) => void;
}

type HubFilter = 'all' | 'flagship' | 'pickup' | 'service';
type RouteTravelMode = 'DRIVING' | 'WALKING' | 'TRANSIT';

interface StoreHub {
  id: string;
  name: string;
  badge: string;
  type: ('flagship' | 'pickup' | 'service')[];
  neighborhood: string;
  address: string;
  cityStateZip: string;
  phone: string;
  email: string;
  hours: { label: string; time: string }[];
  statusText: string;
  coordinates: { lat: number; lng: number };
  pickupReadyTime: string;
  highlights: string[];
  image: string;
  parkingNote: string;
}

const ABIDJAN_COORD_PRESETS = [
  { lat: 5.3599, lng: -3.9685 }, // Cocody Riviera
  { lat: 5.3025, lng: -3.9875 }, // Marcory Zone 4
  { lat: 5.3264, lng: -4.0205 }, // Plateau
  { lat: 5.3484, lng: -4.0853 }, // Yopougon
  { lat: 5.3552, lng: -3.8902 }, // Bingerville
];

const HUB_IMAGE_PRESETS = [
  '/src/assets/images/hero_keyboard_mouse_1794782506971.jpg',
  '/src/assets/images/hero_studio_audio_1794782508381.jpg',
  '/src/assets/images/cat_laptops_bento_1794953196110.jpg',
];

const DEFAULT_STORE_HUBS: StoreHub[] = [
  {
    id: 'hub-cocody-riviera',
    name: 'Gladyns Marketplace Cocody Riviera Flagship',
    badge: 'Flagship Showroom',
    type: ['flagship', 'pickup', 'service'],
    neighborhood: 'Cocody · Riviera Palmeraie',
    address: 'Boulevard François Mitterrand, Riviera Palmeraie',
    cityStateZip: "Abidjan, Côte d'Ivoire",
    phone: '+2250500619923',
    email: 'gladyns256@gmail.com',
    hours: [
      { label: 'Mon – Sat', time: '8:30 AM – 8:00 PM' },
      { label: 'Sunday', time: '10:00 AM – 6:00 PM' },
    ],
    statusText: 'Open Today · Hands-On Demo Floor',
    coordinates: { lat: 5.3599, lng: -3.9685 },
    pickupReadyTime: 'Ready in 30 mins',
    highlights: [
      'Full official brand live demo tables',
      '30-min express order pickup desk',
      'Certified warranty & repair bench',
    ],
    image: '/src/assets/images/hero_keyboard_mouse_1794782506971.jpg',
    parkingNote: 'Dedicated customer parking on Boulevard François Mitterrand',
  },
  {
    id: 'hub-marcory-zone4',
    name: 'Gladyns Marketplace Marcory Zone 4 Express Hub',
    badge: 'Express Pickup & Tech Bar',
    type: ['flagship', 'pickup', 'service'],
    neighborhood: 'Marcory · Zone 4C',
    address: 'Rue Pierre et Marie Curie, Zone 4C',
    cityStateZip: "Abidjan, Côte d'Ivoire",
    phone: '+2250500619923',
    email: 'gladyns256@gmail.com',
    hours: [
      { label: 'Mon – Sat', time: '9:00 AM – 7:30 PM' },
      { label: 'Sunday', time: '11:00 AM – 5:30 PM' },
    ],
    statusText: 'Open Today · Express Pickup & Audio Lab',
    coordinates: { lat: 5.3025, lng: -3.9875 },
    pickupReadyTime: 'Ready in 20 mins',
    highlights: [
      'Fast express pickup & serial verification',
      'Wave, Orange Money, MTN MoMo & Cash accepted',
      'Business & creator bulk workstation orders',
    ],
    image: '/src/assets/images/hero_studio_audio_1794782508381.jpg',
    parkingNote: 'Direct curbside pickup access in Marcory Zone 4C',
  },
];

const DEFAULT_MAP_CENTER = { lat: 5.331, lng: -3.985 };
const DEFAULT_MAP_ZOOM = 12;

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

/**
 * Keeps the Google Map camera synchronized when a hub is selected or reset.
 */
const MapCameraController: React.FC<{
  selectedHub: StoreHub | null;
  resetSignal: number;
  hasActiveRoute: boolean;
}> = ({ selectedHub, resetSignal, hasActiveRoute }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || hasActiveRoute) return;
    if (selectedHub) {
      map.panTo(selectedHub.coordinates);
      map.setZoom(14);
    }
  }, [map, selectedHub, hasActiveRoute]);

  useEffect(() => {
    if (!map || resetSignal === 0) return;
    map.panTo(DEFAULT_MAP_CENTER);
    map.setZoom(DEFAULT_MAP_ZOOM);
  }, [map, resetSignal]);

  return null;
};

type LatLngPoint = { lat: number; lng: number };

interface MapPolyline {
  setOptions: (options: Record<string, unknown>) => void;
  setMap: (map: unknown) => void;
}

/**
 * Modern Routes API polyline renderer using `useMapsLibrary('routes')` and `Route.computeRoutes()`.
 * Replaces deprecated DirectionsService/DirectionsRenderer (see GMP Zero-Legacy Mandate).
 */
const LiveRouteOverlay: React.FC<{
  origin: LatLngPoint | null;
  destination: LatLngPoint | null;
  travelMode: RouteTravelMode;
  onSummaryChange: (summary: RouteSummary | null) => void;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (error: string | null) => void;
}> = ({
  origin,
  destination,
  travelMode,
  onSummaryChange,
  onLoadingChange,
  onErrorChange,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<MapPolyline[]>([]);

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (!origin || !destination) {
      onSummaryChange(null);
      onErrorChange(null);
      onLoadingChange(false);
      return;
    }

    if (!routesLib || !map) return;

    let cancelled = false;
    onLoadingChange(true);
    onErrorChange(null);

    const request = {
      origin,
      destination,
      travelMode,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    // Modern Maps JS SDK Routes API wrapper (https://developers.google.com/maps/documentation/javascript/routes?utm_campaign=gmp_mcp_codeassist_v1_aistudio)
    const RouteClass = (routesLib as unknown as {
      Route?: {
        computeRoutes: (req: unknown) => Promise<{
          routes?: Array<{
            createPolylines: () => MapPolyline[];
            viewport?: Parameters<typeof map.fitBounds>[0];
            distanceMeters?: number;
            durationMillis?: number;
          }>;
        }>;
      };
    }).Route;

    if (!RouteClass?.computeRoutes) {
      onLoadingChange(false);
      onErrorChange('Interactive route preview is unavailable right now. Use "Open in Google Maps" below.');
      return;
    }

    RouteClass.computeRoutes(request)
      .then((response) => {
        if (cancelled) return;
        onLoadingChange(false);
        const primaryRoute = response?.routes?.[0];
        if (!primaryRoute) {
          onSummaryChange(null);
          onErrorChange('No route found for this travel mode. Try switching travel modes or opening Google Maps.');
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#1D4ED8',
            strokeOpacity: 0.92,
            strokeWeight: 6,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 64);
        }

        onSummaryChange({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        onLoadingChange(false);
        const errStr = err instanceof Error ? err.message : String(err);
        if (
          errStr.includes('RESOURCE_EXHAUSTED') ||
          errStr.includes('OVER_QUERY_LIMIT') ||
          errStr.includes('QuotaExceeded') ||
          errStr.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onSummaryChange(null);
        onErrorChange('Could not calculate live route preview. You can still open turn-by-turn directions in Google Maps.');
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [routesLib, map, origin, destination, travelMode, onSummaryChange, onLoadingChange, onErrorChange]);

  return null;
};

/**
 * Interactive AdvancedMarker + anchored InfoWindow for each ArcMarket showroom/pickup hub.
 */
const HubAdvancedMarker: React.FC<{
  hub: StoreHub;
  isSelected: boolean;
  isInfoOpen: boolean;
  onSelect: () => void;
  onCloseInfo: () => void;
  onStartRoute: () => void;
}> = ({ hub, isSelected, isInfoOpen, onSelect, onCloseInfo, onStartRoute }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={hub.coordinates}
        title={hub.name}
        zIndex={isSelected ? 40 : 10}
        onClick={onSelect}
      >
        <Pin
          background={isSelected ? '#1D4ED8' : '#0F172A'}
          borderColor={isSelected ? '#FFFFFF' : '#CBD5E1'}
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.25 : 1.05}
        />
      </AdvancedMarker>

      {isInfoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={270} onCloseClick={onCloseInfo}>
          <div className="p-1 text-slate-900">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
              {hub.badge}
            </p>
            <h4 className="font-display text-sm font-extrabold text-slate-900 mt-0.5 leading-snug">
              {hub.name}
            </h4>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {hub.address}, {hub.cityStateZip}
            </p>
            <p className="text-[11px] font-semibold text-emerald-700 mt-1.5">
              {hub.pickupReadyTime} · {hub.hours[0].time}
            </p>
            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={onStartRoute}
                className="flex-1 h-8 px-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold transition-colors cursor-pointer"
              >
                Route Here
              </button>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${hub.coordinates.lat},${hub.coordinates.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-8 px-2.5 rounded-lg bg-[#F4F8FF] hover:bg-slate-200 text-slate-800 text-[11px] font-semibold transition-colors"
              >
                Maps
              </a>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const LocationPage: React.FC<LocationPageProps> = ({
  siteSettings,
  products,
  onNavigate,
  onBackHome,
  onShowToast,
}) => {
  const locationHeroImages = React.useMemo(
    () =>
      buildLiveProductHeroSlides(products, {
        maxSlides: 6,
        fallbackSlides: LOCATION_HERO_IMAGES,
      }),
    [products]
  );
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const storeName = (siteSettings?.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const cityLabel = siteSettings?.city || 'Abidjan';
  const countryLabel = siteSettings?.country || "Côte d'Ivoire";

  const storeHubs: StoreHub[] = React.useMemo(() => {
    const configured = siteSettings?.showroomHubs;
    if (Array.isArray(configured) && configured.length > 0) {
      return configured.map((h, idx) => ({
        id: h.id,
        name: h.name,
        badge: h.badge || 'Showroom & Pickup',
        type: ['flagship', 'pickup', 'service'] as ('flagship' | 'pickup' | 'service')[],
        neighborhood: h.neighborhood || cityLabel,
        address: h.address,
        cityStateZip: `${cityLabel}, ${countryLabel}`,
        phone: h.phone || siteSettings?.whatsappPhone || '+2250500619923',
        email: h.email || siteSettings?.supportEmail || 'gladyns256@gmail.com',
        hours: [{ label: 'Hours', time: h.hours || 'Mon – Sat: 8:30 AM – 8:00 PM' }],
        statusText: 'Open Today · Verified Pickup & Demo',
        coordinates:
          typeof h.lat === 'number' &&
          typeof h.lng === 'number' &&
          Number.isFinite(h.lat) &&
          Number.isFinite(h.lng)
            ? { lat: h.lat, lng: h.lng }
            : ABIDJAN_COORD_PRESETS[idx % ABIDJAN_COORD_PRESETS.length],
        pickupReadyTime: idx === 0 ? 'Ready in 30 mins' : 'Ready in 20 mins',
        highlights: [
          'Factory-sealed brand inventory',
          'Express in-store order pickup desk',
          'Cash, Wave, Orange Money & MTN MoMo',
        ],
        image: HUB_IMAGE_PRESETS[idx % HUB_IMAGE_PRESETS.length],
        parkingNote: `Easy access in ${h.neighborhood || cityLabel}`,
      }));
    }
    return DEFAULT_STORE_HUBS;
  }, [siteSettings, cityLabel, countryLabel]);

  const [hubFilter, setHubFilter] = useState<HubFilter>('all');
  const [selectedHubId, setSelectedHubId] = useState<string>(storeHubs[0].id);
  const [openInfoHubId, setOpenInfoHubId] = useState<string | null>(storeHubs[0].id);
  const [resetSignal, setResetSignal] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // User-consented geolocation routing state
  const [userOrigin, setUserOrigin] = useState<LatLngPoint | null>(null);
  const [travelMode, setTravelMode] = useState<RouteTravelMode>('DRIVING');
  const [locatingUser, setLocatingUser] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  // In-store showroom visit booking state
  const [visitHubId, setVisitHubId] = useState<string>(storeHubs[0].id);
  const [visitPurpose, setVisitPurpose] = useState<string>('Hands-On Product Demo');
  const [visitName, setVisitName] = useState('');
  const [visitDate, setVisitDate] = useState('Tomorrow · 2:00 PM');
  const [visitSubmitted, setVisitSubmitted] = useState(false);

  const filteredHubs = storeHubs.filter((hub) =>
    hubFilter === 'all' ? true : hub.type.includes(hubFilter)
  );

  const selectedHub =
    storeHubs.find((h) => h.id === selectedHubId) ?? storeHubs[0];

  const handleSelectHub = (hub: StoreHub) => {
    setSelectedHubId(hub.id);
    setOpenInfoHubId(hub.id);
    setVisitHubId(hub.id);
  };

  const handleCopyAddress = (hub: StoreHub) => {
    const full = `${hub.name}, ${hub.address}, ${hub.cityStateZip}`;
    navigator.clipboard?.writeText(full).catch(() => {
      // Ignore clipboard failures in restricted frames
    });
    setCopiedId(hub.id);
    onShowToast?.(`Copied ${hub.name} address`);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === hub.id ? null : curr));
    }, 2000);
  };

  const handleRequestLiveRoute = useCallback(
    (hub: StoreHub) => {
      setSelectedHubId(hub.id);
      setOpenInfoHubId(hub.id);
      setRouteError(null);

      if (userOrigin) {
        if (!apiKey) {
          const distMeters = haversineDistanceMeters(userOrigin, hub.coordinates);
          const speedKmh = travelMode === 'WALKING' ? 4.8 : travelMode === 'TRANSIT' ? 22 : 34;
          const durationMillis = Math.max(60000, Math.round((distMeters / 1000 / speedKmh) * 3600000));
          setRouteSummary({ distanceMeters: distMeters, durationMillis });
        }
        return;
      }

      if (!navigator.geolocation) {
        setRouteError('Geolocation is not supported in this browser. Use "Open in Google Maps" for directions.');
        return;
      }

      setLocatingUser(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocatingUser(false);
          const origin = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setUserOrigin(origin);
          void updateAccurateLocationFromCoords(origin.lat, origin.lng);
          if (!apiKey) {
            const distMeters = haversineDistanceMeters(origin, hub.coordinates);
            const speedKmh = travelMode === 'WALKING' ? 4.8 : travelMode === 'TRANSIT' ? 22 : 34;
            const durationMillis = Math.max(60000, Math.round((distMeters / 1000 / speedKmh) * 3600000));
            setRouteSummary({ distanceMeters: distMeters, durationMillis });
          }
        },
        () => {
          setLocatingUser(false);
          setRouteError(
            'Location permission was declined. You can still open turn-by-turn directions directly in Google Maps.'
          );
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
      );
    },
    [userOrigin, apiKey, travelMode]
  );

  // Keep fallback Haversine distance/ETA updated when switching hubs or travel modes without a Google Maps key
  useEffect(() => {
    if (apiKey || !userOrigin) return;
    const distMeters = haversineDistanceMeters(userOrigin, selectedHub.coordinates);
    const speedKmh = travelMode === 'WALKING' ? 4.8 : travelMode === 'TRANSIT' ? 22 : 34;
    const durationMillis = Math.max(60000, Math.round((distMeters / 1000 / speedKmh) * 3600000));
    setRouteSummary({ distanceMeters: distMeters, durationMillis });
  }, [apiKey, userOrigin, selectedHub, travelMode]);

  const handleClearRoute = () => {
    setUserOrigin(null);
    setRouteSummary(null);
    setRouteError(null);
    setResetSignal((n) => n + 1);
  };

  const handleBookVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitName.trim()) return;
    setVisitSubmitted(true);
    const chosen = storeHubs.find((h) => h.id === visitHubId)?.name ?? storeName;
    onShowToast?.(`Visit confirmed at ${chosen}`);
  };

  const formatDuration = (millis: number) => {
    const totalMins = Math.max(1, Math.round(millis / 60000));
    if (totalMins < 60) return `${totalMins} min`;
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
  };

  return (
    <div className="w-full bg-white">
      {/* FULL-BLEED EDGE-TO-EDGE ROYAL-BLUE EDITORIAL HERO (Vertical-Blinds shutter transition) */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={locationHeroImages}
          transitionStyle="vertical-blinds"
          intervalMs={4900}
          scrimClassName="bg-gradient-to-r from-[#0B1F4D]/66 via-[#1E3A8A]/28 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-blue-400/20 blur-3xl"
        />

        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-7 pb-12 sm:pt-10 sm:pb-16">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Marketplace</span>
            </button>
            <ShareLinkButton route={{ view: 'location' }} label="Copy Locations Link" variant="glass" />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-blue-200 mb-3">
                <MapPin className="w-3.5 h-3.5" />
                <span>Our Locations &amp; Pickup Hubs</span>
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06] text-balance text-white">
                Experience {storeName} In Person.
              </h1>
              <p className="text-sm sm:text-base text-blue-100/85 leading-relaxed mt-4 max-w-xl">
                Visit our showrooms in {cityLabel}, {countryLabel} for hands-on product demos,
                30-minute express order pickup, or certified technical care.
              </p>
            </motion.div>

            {/* Quick Location Highlights */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
              <div className="rounded-2xl bg-white/10 backdrop-blur-sm px-4 py-3.5">
                <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                  {storeHubs.length}
                </p>
                <p className="text-[11px] text-blue-100/80 font-medium mt-0.5">Local Hubs</p>
              </div>
              <div className="rounded-2xl bg-white/10 backdrop-blur-sm px-4 py-3.5">
                <p className="font-display text-2xl font-extrabold text-white tabular-nums">30m</p>
                <p className="text-[11px] text-blue-100/80 font-medium mt-0.5">Express Pickup</p>
              </div>
              <div className="rounded-2xl bg-white/10 backdrop-blur-sm px-4 py-3.5">
                <p className="font-display text-2xl font-extrabold text-white tabular-nums">7d</p>
                <p className="text-[11px] text-blue-100/80 font-medium mt-0.5">Open Weekly</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE GOOGLE MAPS STORE LOCATOR SPLIT WORKSPACE */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8]">
              Interactive Map &amp; Directory
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              Choose Your Nearest Hub
            </h2>
          </div>

          {/* Filter Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {(
              [
                { id: 'all', label: 'All Locations' },
                { id: 'flagship', label: 'Flagship Showroom' },
                { id: 'pickup', label: 'Express Pickup' },
                { id: 'service', label: 'Repair & Care' },
              ] as const
            ).map((tab) => {
              const active = hubFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setHubFilter(tab.id);
                    const nextList = storeHubs.filter((h) =>
                      tab.id === 'all' ? true : h.type.includes(tab.id)
                    );
                    if (nextList.length > 0 && !nextList.some((h) => h.id === selectedHubId)) {
                      handleSelectHub(nextList[0]);
                    }
                  }}
                  className={`px-3.5 h-9 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white shadow-xs'
                      : 'bg-[#F4F8FF] text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: INTERACTIVE HUB CARDS */}
          <div className="lg:col-span-5 space-y-4">
            {filteredHubs.map((hub) => {
              const isSelected = hub.id === selectedHub.id;
              return (
                <div
                  key={hub.id}
                  onClick={() => handleSelectHub(hub)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectHub(hub);
                    }
                  }}
                  className={`rounded-3xl p-5 sm:p-6 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white shadow-[0_20px_50px_-18px_rgba(29,78,216,0.28)] ring-2 ring-[#1D4ED8]'
                      : 'bg-[#F4F8FF] hover:bg-white hover:shadow-[0_14px_34px_-16px_rgba(15,23,42,0.12)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                          isSelected
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-white text-[#1D4ED8]'
                        }`}
                      >
                        {hub.badge}
                      </span>
                      <h3 className="font-display text-lg font-extrabold text-slate-900 mt-2">
                        {hub.name}
                      </h3>
                      <p className="text-xs font-medium text-slate-500">{hub.neighborhood}</p>
                    </div>

                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-200 shrink-0">
                      <ResilientImage
                        src={hub.image}
                        alt={hub.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-slate-700">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-slate-900">{hub.address}</p>
                        <p className="text-slate-500">{hub.cityStateZip}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <div className="flex flex-wrap gap-x-4 gap-y-0.5">
                        {hub.hours.map((h) => (
                          <span key={h.label} className="text-slate-600">
                            <span className="font-semibold text-slate-800">{h.label}:</span>{' '}
                            {h.time}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Phone className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                      <a
                        href={`tel:${hub.phone.replace(/[^+\d]/g, '')}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold text-slate-800 hover:text-[#1D4ED8] transition-colors"
                      >
                        {hub.phone}
                      </a>
                      <span className="text-slate-300">·</span>
                      <span className="text-emerald-700 font-semibold">{hub.pickupReadyTime}</span>
                    </div>
                  </div>

                  {/* Expanded Highlights & Actions for Active Hub */}
                  {isSelected && (
                    <div className="mt-4 pt-4 bg-[#F4F8FF] -mx-5 sm:-mx-6 -mb-5 sm:-mb-6 px-5 sm:px-6 pb-5 sm:pb-6 rounded-b-3xl space-y-4">
                      <div className="space-y-1.5">
                        {hub.highlights.map((item) => (
                          <div
                            key={item}
                            className="flex items-center gap-2 text-xs font-medium text-slate-700"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>

                      <p className="text-[11px] text-slate-500">{hub.parkingNote}</p>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRequestLiveRoute(hub);
                          }}
                          disabled={locatingUser}
                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {locatingUser ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Navigation className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {locatingUser ? 'Locating...' : 'Route From My Location'}
                          </span>
                        </button>

                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${hub.coordinates.lat},${hub.coordinates.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold shadow-xs transition-colors"
                        >
                          <span>Google Maps</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyAddress(hub);
                          }}
                          aria-label={`Copy address for ${hub.name}`}
                          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                        >
                          {copiedId === hub.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* RIGHT: INTERACTIVE GOOGLE MAP CANVAS (EXPLICIT HEIGHT PER CF2) */}
          <div className="lg:col-span-7 lg:sticky lg:top-20">
            <div className="relative rounded-3xl overflow-hidden bg-[#F4F8FF] shadow-[0_24px_60px_-24px_rgba(15,23,42,0.2)]">
              {/* Top Floating Map Controls Bar */}
              <div className="absolute top-3.5 left-3.5 right-3.5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 backdrop-blur-md shadow-md">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8]" />
                  <span className="text-xs font-bold text-slate-900">
                    {selectedHub.name}
                  </span>
                </div>

                <div className="pointer-events-auto flex items-center gap-1.5">
                  {userOrigin && (
                    <div className="inline-flex items-center p-1 rounded-2xl bg-white/95 backdrop-blur-md shadow-md">
                      {(
                        [
                          { id: 'DRIVING', label: 'Drive', icon: Car },
                          { id: 'WALKING', label: 'Walk', icon: Footprints },
                          { id: 'TRANSIT', label: 'Transit', icon: TrainFront },
                        ] as const
                      ).map((mode) => {
                        const Icon = mode.icon;
                        const active = travelMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setTravelMode(mode.id)}
                            className={`inline-flex items-center gap-1 px-2.5 h-7 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1D4ED8] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">{mode.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleClearRoute}
                    title={`View all ${storeName} hubs`}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-2xl bg-white/95 hover:bg-white backdrop-blur-md shadow-md text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">
                      {userOrigin ? 'Clear Route' : 'All Hubs'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Explicit Responsive Map Height Container (Prevents 0x0 Map Collapse) */}
              <div className="w-full h-[380px] sm:h-[460px] lg:h-[580px]">
                {apiKey ? (
                  <APIProvider
                    apiKey={apiKey}
                    libraries={['marker', 'routes']}
                    language="en"
                    region="CI"
                  >
                    <GoogleMap
                      mapId="DEMO_MAP_ID"
                      defaultCenter={DEFAULT_MAP_CENTER}
                      defaultZoom={DEFAULT_MAP_ZOOM}
                      gestureHandling="cooperative"
                      streetViewControl={false}
                      mapTypeControl={false}
                      fullscreenControl={true}
                      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                      className="w-full h-full"
                    >
                      <MapCameraController
                        selectedHub={selectedHub}
                        resetSignal={resetSignal}
                        hasActiveRoute={Boolean(userOrigin)}
                      />

                      {filteredHubs.map((hub) => (
                        <HubAdvancedMarker
                          key={hub.id}
                          hub={hub}
                          isSelected={hub.id === selectedHub.id}
                          isInfoOpen={openInfoHubId === hub.id}
                          onSelect={() => handleSelectHub(hub)}
                          onCloseInfo={() => setOpenInfoHubId(null)}
                          onStartRoute={() => handleRequestLiveRoute(hub)}
                        />
                      ))}

                      {userOrigin && (
                        <AdvancedMarker position={userOrigin} title="Your Location" zIndex={50}>
                          <div className="w-4 h-4 rounded-full bg-[#E11D48] ring-4 ring-white shadow-lg" />
                        </AdvancedMarker>
                      )}

                      <LiveRouteOverlay
                        origin={userOrigin}
                        destination={userOrigin ? selectedHub.coordinates : null}
                        travelMode={travelMode}
                        onSummaryChange={setRouteSummary}
                        onLoadingChange={setRouteLoading}
                        onErrorChange={setRouteError}
                      />
                    </GoogleMap>
                  </APIProvider>
                ) : (
                  <div className="relative w-full h-full bg-[#F4F8FF]">
                    <iframe
                      key={`${selectedHub.id}-${selectedHub.coordinates.lat}-${selectedHub.coordinates.lng}`}
                      title={`Interactive map for ${selectedHub.name}`}
                      src={buildOsmEmbedUrl(selectedHub.coordinates.lat, selectedHub.coordinates.lng)}
                      className="w-full h-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                    {!routeSummary && !routeLoading && !routeError && (
                      <div className="absolute bottom-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                        <span className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 backdrop-blur-md shadow-md text-[11px] font-mono font-semibold text-slate-700 tabular-nums">
                          <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          <span>
                            {selectedHub.coordinates.lat.toFixed(5)},{' '}
                            {selectedHub.coordinates.lng.toFixed(5)}
                          </span>
                        </span>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1${
                            userOrigin ? `&origin=${userOrigin.lat},${userOrigin.lng}` : ''
                          }&destination=${selectedHub.coordinates.lat},${selectedHub.coordinates.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="pointer-events-auto inline-flex items-center gap-1.5 h-8 px-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold shadow-md transition-colors"
                        >
                          <span>Directions in Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Floating Live Route Telemetry / Error Pill */}
              {(routeLoading || routeSummary || routeError) && (
                <div className="absolute bottom-4 left-4 right-4 z-10 pointer-events-none flex justify-center">
                  <div className="pointer-events-auto max-w-lg w-full sm:w-auto rounded-2xl bg-slate-950/92 backdrop-blur-xl text-white px-4 py-3 shadow-2xl flex items-center justify-between gap-4">
                    {routeLoading ? (
                      <div className="flex items-center gap-2.5 text-xs font-semibold">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-300" />
                        <span>Calculating {travelMode.toLowerCase()} route to {selectedHub.name}...</span>
                      </div>
                    ) : routeError ? (
                      <p className="text-xs text-rose-200 leading-snug">{routeError}</p>
                    ) : routeSummary ? (
                      <>
                        <div className="flex items-center gap-3">
                          <span className="w-9 h-9 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                            <Navigation className="w-4 h-4" />
                          </span>
                          <div>
                            <p className="text-xs font-extrabold text-white tabular-nums">
                              {formatDuration(routeSummary.durationMillis)} ·{' '}
                              {(routeSummary.distanceMeters / 1000).toFixed(1)} km
                            </p>
                            <p className="text-[11px] text-slate-300">
                              {travelMode.charAt(0) + travelMode.slice(1).toLowerCase()} to{' '}
                              {selectedHub.name}
                            </p>
                          </div>
                        </div>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1${
                            userOrigin ? `&origin=${userOrigin.lat},${userOrigin.lng}` : ''
                          }&destination=${selectedHub.coordinates.lat},${selectedHub.coordinates.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 h-8 rounded-xl bg-white text-[#1D4ED8] text-[11px] font-bold hover:bg-slate-100 whitespace-nowrap shrink-0 transition-colors"
                        >
                          <span>Start</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            {/* Subtle End-User Notice */}
            <p className="text-[11px] text-slate-400 mt-3 px-1">
              {apiKey
                ? 'Interactive maps powered by Google Maps Platform.'
                : 'Interactive live map powered by OpenStreetMap with Google Maps turn-by-turn directions.'}{' '}
              Your GPS location is only accessed when you click &ldquo;Route From My Location&rdquo;.
            </p>
          </div>
        </div>
      </section>

      {/* LOCAL EXPRESS DELIVERY & PICKUP PERKS BAND */}
      <section className="w-full bg-white border-t border-slate-100 py-14 sm:py-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6">
          <div className="max-w-xl mb-9">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8] mb-1.5">
              Fulfillment &amp; In-Store Care
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Shop Online, Pick Up Or Test In Store
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-3xl bg-white ring-1 ring-slate-200/75 p-6 sm:p-7 shadow-[0_12px_30px_-20px_rgba(15,23,42,0.08)]">
              <div className="w-11 h-11 rounded-2xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center mb-5">
                <Store className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-extrabold text-slate-900">
                30-Min Express Pickup
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-2">
                Order online and choose in-store pickup at any {storeName} hub in {cityLabel}. We
                verify your serial seal and hold it at the express desk.
              </p>
            </div>

            <div className="rounded-3xl bg-white ring-1 ring-slate-200/75 p-6 sm:p-7 shadow-[0_12px_30px_-20px_rgba(15,23,42,0.08)]">
              <div className="w-11 h-11 rounded-2xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center mb-5">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-extrabold text-slate-900">
                2-Hour Metro Dispatch
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-2">
                Orders placed before 5:00 PM ship directly from our nearest metro hub with cash on
                delivery, Mobile Money, or card at your door.
              </p>
            </div>

            <div className="rounded-3xl bg-white ring-1 ring-slate-200/75 p-6 sm:p-7 shadow-[0_12px_30px_-20px_rgba(15,23,42,0.08)]">
              <div className="w-11 h-11 rounded-2xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center mb-5">
                <Wrench className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-extrabold text-slate-900">
                Certified Tech Bar
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-2">
                Drop in for complimentary device setup, data transfer, display calibration, or
                official brand warranty support with certified engineers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BOOK A SHOWROOM VISIT SECTION */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-14 sm:py-18">
        <div className="rounded-3xl bg-gradient-to-br from-[#0B1F4D] via-[#1E40AF] to-[#1D4ED8] text-white p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-hidden relative">
          <div className="lg:col-span-6 space-y-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Personal Concierge</span>
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.1]">
              Book A Private Demo Or Express Pickup Slot.
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/85 leading-relaxed max-w-md">
              Want to compare OLED displays side by side, test ANC headphones in our sound room, or
              pick up a high-value workstation with zero wait? Reserve a 1-on-1 slot.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-blue-100/90">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                No deposit required
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Calendar className="w-4 h-4 text-blue-300" />
                Instant confirmation
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            {visitSubmitted ? (
              <div className="rounded-3xl bg-white text-slate-900 p-7 text-center shadow-2xl">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3.5">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  Showroom Visit Reserved
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  We&apos;ll be ready for <span className="font-bold text-slate-900">{visitName}</span>{' '}
                  at{' '}
                  <span className="font-bold text-[#1D4ED8]">
                    {storeHubs.find((h) => h.id === visitHubId)?.name ?? storeHubs[0]?.name}
                  </span>{' '}
                  ({visitDate}) for {visitPurpose}.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setVisitSubmitted(false);
                      setVisitName('');
                    }}
                    className="h-10 px-4 rounded-xl bg-[#F4F8FF] hover:bg-slate-200/70 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Book Another Slot
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('categories')}
                    className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <span>Browse Catalog</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleBookVisit}
                className="rounded-3xl bg-white text-slate-900 p-6 sm:p-7 shadow-2xl space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="visit-hub"
                      className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                    >
                      Location Hub
                    </label>
                    <CustomSelect
                      id="visit-hub"
                      ariaLabel="Choose Location Hub"
                      sheetKicker="Showroom Locator"
                      sheetTitle="Choose Location Hub"
                      value={visitHubId}
                      onChange={setVisitHubId}
                      options={storeHubs.map((h) => ({
                        value: h.id,
                        label: h.name,
                        description: `${h.neighborhood} · ${h.hours[0]?.time || ''}`,
                      }))}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] hover:bg-slate-100 text-xs font-semibold text-slate-900"
                      align="left"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="visit-purpose"
                      className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                    >
                      Visit Purpose
                    </label>
                    <CustomSelect
                      id="visit-purpose"
                      ariaLabel="Choose Visit Purpose"
                      sheetKicker="In-Store Experience"
                      sheetTitle="Visit Purpose"
                      value={visitPurpose}
                      onChange={setVisitPurpose}
                      options={[
                        { value: 'Hands-On Product Demo', label: 'Hands-On Product Demo', description: 'Try laptops, headphones & displays live' },
                        { value: 'Express Order Pickup', label: 'Express Order Pickup', description: 'Collect your reserved order in 30 mins' },
                        { value: 'Warranty & Technical Care', label: 'Warranty & Technical Care', description: 'Certified Tech Bar diagnostics & care' },
                        { value: 'Business / Bulk Inquiry', label: 'Business / Bulk Inquiry', description: 'Team hardware & corporate pricing' },
                      ]}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] hover:bg-slate-100 text-xs font-semibold text-slate-900"
                      align="left"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="visit-name"
                      className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                    >
                      Your Name
                    </label>
                    <input
                      id="visit-name"
                      type="text"
                      required
                      value={visitName}
                      onChange={(e) => setVisitName(e.target.value)}
                      placeholder="e.g. Amara Diallo"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="visit-time"
                      className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
                    >
                      Preferred Window
                    </label>
                    <CustomSelect
                      id="visit-time"
                      ariaLabel="Choose Preferred Window"
                      sheetKicker="Appointment Slot"
                      sheetTitle="Preferred Window"
                      value={visitDate}
                      onChange={setVisitDate}
                      options={[
                        { value: 'Today · 4:30 PM', label: 'Today · 4:30 PM', description: 'Late afternoon express slot' },
                        { value: 'Tomorrow · 11:00 AM', label: 'Tomorrow · 11:00 AM', description: 'Quiet morning showroom session' },
                        { value: 'Tomorrow · 2:00 PM', label: 'Tomorrow · 2:00 PM', description: 'Mid-day specialist demo' },
                        { value: 'This Weekend · 1:00 PM', label: 'This Weekend · 1:00 PM', description: 'Weekend open lounge slot' },
                      ]}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] hover:bg-slate-100 text-xs font-semibold text-slate-900"
                      align="left"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
                >
                  <span>Confirm Showroom Visit</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
