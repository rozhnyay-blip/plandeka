/**
 * First-party, anonymous visit tracking.
 * - visitorId: random id kept in localStorage (no personal data, no IP).
 * - sessionId: new after 30 minutes of inactivity.
 * Events are batched and sent to POST /api/track. Tracking is switched off
 * while the shop owner is signed in so their own clicks don't skew numbers.
 */

export type TrackType =
  | 'pageview'
  | 'size_select'
  | 'density_select'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'phone_click'
  | 'checkout_start'
  | 'section_view';

type TrackEvent = {
  type: TrackType;
  path: string;
  sizeId?: number;
  densityGrams?: number;
  label?: string;
};

const VISITOR_KEY = 'plandeka-vid';
const SESSION_KEY = 'plandeka-sid';
const SESSION_TS_KEY = 'plandeka-sid-ts';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const ENDPOINT = `${import.meta.env.BASE_URL}api/track`;

let enabled = true;
let queue: TrackEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let attribution: Record<string, string> | null = null;

function randomId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage disabled: tracking still works for this page load */
  }
}

function getVisitorId(): string {
  let id = safeGet(VISITOR_KEY);
  if (!id) {
    id = randomId();
    safeSet(VISITOR_KEY, id);
  }
  return id;
}

/** Current anonymous session id (rotates after 30 min of inactivity). */
export function getSessionId(): string {
  const now = Date.now();
  let id = safeGet(SESSION_KEY);
  const last = Number(safeGet(SESSION_TS_KEY) || 0);
  if (!id || now - last > SESSION_TIMEOUT_MS) {
    id = randomId();
    safeSet(SESSION_KEY, id);
    attribution = null;
  }
  safeSet(SESSION_TS_KEY, String(now));
  return id;
}

function captureAttribution(): Record<string, string> {
  if (attribution) return attribution;
  const params = new URLSearchParams(window.location.search);
  const a: Record<string, string> = {};
  const ref = document.referrer;
  if (ref && !ref.startsWith(window.location.origin)) a.referrer = ref.slice(0, 500);
  const src = params.get('utm_source');
  const med = params.get('utm_medium');
  const camp = params.get('utm_campaign');
  if (src) a.utmSource = src.slice(0, 100);
  if (med) a.utmMedium = med.slice(0, 100);
  if (camp) a.utmCampaign = camp.slice(0, 150);
  attribution = a;
  return a;
}

function currentPath(): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  let p = window.location.pathname;
  if (base && p.startsWith(base)) p = p.slice(base.length) || '/';
  return (p + window.location.hash).slice(0, 300);
}

function flush(useBeacon = false) {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (!queue.length || !enabled) {
    queue = [];
    return;
  }
  const events = queue.splice(0, 50);
  let timezone: string | undefined;
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timezone = undefined;
  }
  const body = JSON.stringify({
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    ...captureAttribution(),
    screenWidth: window.innerWidth,
    language: navigator.language?.slice(0, 20),
    timezone,
    events,
  });
  if (useBeacon && navigator.sendBeacon) {
    navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }));
  } else {
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
      credentials: 'omit',
    }).catch(() => {
      /* analytics must never break the shop */
    });
  }
  if (queue.length) schedule();
}

function schedule() {
  if (!timer) timer = setTimeout(() => flush(), 1500);
}

/** Record an event. Safe to call anywhere; does nothing while disabled. */
export function track(type: TrackType, data: Omit<TrackEvent, 'type' | 'path'> & { path?: string } = {}) {
  if (!enabled || typeof window === 'undefined') return;
  if (navigator.webdriver) return;
  queue.push({ type, path: data.path ?? currentPath(), sizeId: data.sizeId, densityGrams: data.densityGrams, label: data.label?.slice(0, 120) });
  schedule();
}

/** Turn tracking on/off (off while the owner is signed in). */
export function setTrackingEnabled(on: boolean) {
  enabled = on;
  if (!on) queue = [];
}

if (typeof window !== 'undefined') {
  // Capture referrer/UTM of the landing page before client-side navigation changes the URL.
  getSessionId();
  captureAttribution();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush(true);
  });
  window.addEventListener('pagehide', () => flush(true));
  // Any click on a tel: link counts as a phone call intent.
  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="tel:"]');
      if (a) track('phone_click', { label: a.getAttribute('aria-label') ?? undefined });
    },
    true,
  );
}
