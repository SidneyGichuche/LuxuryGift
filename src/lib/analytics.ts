import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export type AnalyticsEventType =
  | 'page_view'
  | 'bouquet_view'
  | 'room_view'
  | 'add_to_box'
  | 'remove_from_box'
  | 'whatsapp_click'
  | 'social_click'
  | 'box_open'
  | 'theme_change'
  | 'lightbox_open';

export type AnalyticsCategory =
  | 'page'
  | 'package'
  | 'bouquet'
  | 'bundle'
  | 'room'
  | 'contact'
  | 'theme'
  | 'box'
  | 'gallery';

export type DeviceType = 'mobile' | 'tablet' | 'desktop';

export interface AnalyticsRecord {
  id: string;
  eventType: AnalyticsEventType;
  itemLabel: string;
  itemCategory: AnalyticsCategory;
  valueKes: number;
  themeId: string;
  deviceType: DeviceType;
  referrerSource: string;
  sessionId: string;
  createdAt: Date;
}

export interface AdminMember {
  email: string;
  role: 'admin';
  addedBy: string;
  createdAt: Date;
}

const SESSION_KEY = 'lgd_analytics_sid_v1';
const COLLECTION = 'analyticsEvents';
const ADMIN_EMAILS_COLLECTION = 'adminEmails';
const EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;

function getSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) {
      return existing;
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '').slice(0, 20)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    const next = `s_${randomPart}`;
    window.sessionStorage.setItem(SESSION_KEY, next);
    return next;
  } catch {
    return `s_${Date.now().toString(36)}`;
  }
}

function getDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function getReferrerSource(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = params.get('utm_source')?.trim();
    if (utm) return utm.slice(0, 80);

    const ref = document.referrer?.toLowerCase() ?? '';
    if (!ref) return 'Direct';
    if (ref.includes('instagram')) return 'Instagram';
    if (ref.includes('tiktok')) return 'TikTok';
    if (ref.includes('whatsapp') || ref.includes('wa.me')) return 'WhatsApp';
    if (ref.includes('facebook') || ref.includes('fb.')) return 'Facebook';
    if (ref.includes('google')) return 'Google';
    if (ref.includes('vercel')) return 'Direct';
    try {
      return new URL(document.referrer).hostname.slice(0, 80) || 'Referral';
    } catch {
      return 'Referral';
    }
  } catch {
    return 'Direct';
  }
}

function sanitizeLabel(input: string, max = 120): string {
  const cleaned = String(input || 'Unknown').trim().slice(0, max);
  return cleaned.length > 0 ? cleaned : 'Unknown';
}

export async function trackEvent(params: {
  eventType: AnalyticsEventType;
  itemLabel: string;
  itemCategory: AnalyticsCategory;
  valueKes?: number;
  themeId?: string;
}): Promise<void> {
  try {
    const clampedValue = Math.max(0, Math.min(500000, Math.round(Number(params.valueKes ?? 0) || 0)));
    await addDoc(collection(db, COLLECTION), {
      eventType: params.eventType,
      itemLabel: sanitizeLabel(params.itemLabel, 120),
      itemCategory: params.itemCategory,
      valueKes: clampedValue,
      themeId: sanitizeLabel(params.themeId || 'champagne_ivory', 40),
      deviceType: getDeviceType(),
      referrerSource: getReferrerSource(),
      sessionId: getSessionId(),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Analytics write skipped:', err instanceof Error ? err.message : String(err));
  }
}

/** Verifies admin access purely against Firestore rules without exposing emails in client code */
export async function verifyAdminAccess(rawEmail: string | null | undefined): Promise<boolean> {
  const current = auth.currentUser;
  if (!current || !current.emailVerified || !rawEmail) return false;
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) return false;

  try {
    const selfDoc = await getDoc(doc(db, ADMIN_EMAILS_COLLECTION, email));
    if (selfDoc.exists()) return true;
  } catch {
    // Continue to rule-gated probe
  }

  try {
    await getDocs(query(collection(db, COLLECTION), limit(1)));
    return true;
  } catch {
    return false;
  }
}

export async function fetchAnalyticsEvents(maxDocs = 400): Promise<AnalyticsRecord[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(Math.max(1, Math.min(500, maxDocs))),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const rawTs = data.createdAt;
      const createdAt =
        rawTs instanceof Timestamp
          ? rawTs.toDate()
          : rawTs && typeof rawTs.toDate === 'function'
            ? rawTs.toDate()
            : new Date();
      return {
        id: d.id,
        eventType: data.eventType as AnalyticsEventType,
        itemLabel: String(data.itemLabel ?? 'Unknown'),
        itemCategory: data.itemCategory as AnalyticsCategory,
        valueKes: Number(data.valueKes ?? 0) || 0,
        themeId: String(data.themeId ?? 'champagne_ivory'),
        deviceType: (data.deviceType as DeviceType) ?? 'desktop',
        referrerSource: String(data.referrerSource ?? 'Direct'),
        sessionId: String(data.sessionId ?? 'unknown'),
        createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}

export async function deleteAnalyticsEvent(eventId: string): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await deleteDoc(doc(db, COLLECTION, eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${eventId}`);
  }
}

export async function fetchAdminTeam(): Promise<AdminMember[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(collection(db, ADMIN_EMAILS_COLLECTION), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const rawTs = data.createdAt;
        const createdAt =
          rawTs instanceof Timestamp
            ? rawTs.toDate()
            : rawTs && typeof rawTs.toDate === 'function'
              ? rawTs.toDate()
              : new Date();
        return {
          email: String(data.email ?? d.id),
          role: 'admin' as const,
          addedBy: String(data.addedBy ?? 'owner'),
          createdAt,
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMIN_EMAILS_COLLECTION);
  }
}

export async function addAdminEmail(rawEmail: string): Promise<AdminMember> {
  const actor = auth.currentUser?.email?.trim().toLowerCase();
  if (!actor) {
    throw new Error('Sign in required.');
  }
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 160) {
    throw new Error('Please enter a valid email address.');
  }
  const ref = doc(db, ADMIN_EMAILS_COLLECTION, email);
  try {
    await setDoc(ref, {
      email,
      role: 'admin',
      addedBy: actor,
      createdAt: serverTimestamp(),
    });
    return {
      email,
      role: 'admin',
      addedBy: actor,
      createdAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${ADMIN_EMAILS_COLLECTION}/${email}`);
  }
}

export async function removeAdminEmail(rawEmail: string): Promise<void> {
  if (!auth.currentUser) return;
  const email = rawEmail.trim().toLowerCase();
  try {
    await deleteDoc(doc(db, ADMIN_EMAILS_COLLECTION, email));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ADMIN_EMAILS_COLLECTION}/${email}`);
  }
}
