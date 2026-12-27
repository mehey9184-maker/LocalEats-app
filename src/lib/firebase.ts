import {rejectLegacyOrderWrite} from "./legacyOrderWrite";
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getAuth,
  Auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  signInAnonymously
} from "firebase/auth";
import { getMessaging, getToken, onMessage, isSupported, Messaging } from "firebase/messaging";
import firebaseConfigJson from "../../firebase-applet-config.json";

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfigJson.apiKey || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfigJson.authDomain || "localeats-5e26e.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfigJson.projectId || "localeats-5e26e",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfigJson.storageBucket || "localeats-5e26e.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfigJson.messagingSenderId || "281496568360",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfigJson.appId || "",
};

export const firestoreDatabaseId = import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || firebaseConfigJson.firestoreDatabaseId || "(default)";

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let messagingInstance: Messaging | null = null;

/**
 * Lazily initializes and returns Firebase App
 */
export function getFirebaseApp(): FirebaseApp {
  if (!appInstance) {
    if (!getApps().length) {
      try {
        appInstance = initializeApp(firebaseConfig);
      } catch (err) {
        console.warn("[Firebase] Init error, retrieving default app:", err);
        appInstance = getApp();
      }
    } else {
      appInstance = getApp();
    }
  }
  return appInstance;
}
/**
 * Returns the Firebase Auth instance
 */
export function getFirebaseAuth(): Auth {
  if (!authInstance) {
    const app = getFirebaseApp();
    authInstance = getAuth(app);
  }
  return authInstance;
}

export const auth: Auth = getFirebaseAuth();

export interface CreateOrderItemInput {
  menu_item_id: string;
  quantity: number;
  variant_id?: string;
  notes?: string;
}

export interface CreateOrderRequestData {
  user_id?: string;
  _clientPricing?: any;
  idempotency_key: string;
  shop_id: string | number;
  items: CreateOrderItemInput[];
  delivery_type: "delivery" | "collection";
  delivery_schedule_mode: "standard" | "express";
  delivery_coordinates?: {
    lat: number;
    lng: number;
  };
  promo_code?: string;
  tip_amount: number;
  payment_method: string;
  customer_details: {
    name: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    delivery_instructions?: string;
  };
}

export interface CreateOrderResponse {
  success: boolean;
  order_id: string;
  subtotal: number;
  delivery_fee: number;
  service_fee: number;
  discount_amount: number;
  tip_amount: number;
  total_price: number;
  status: string;
  delivery_status: string;
  message?: string;
}

/**
 * Ensures a valid Firebase Auth user exists (either active user or anonymous guest user).
 * Does not create duplicate anonymous sessions if already signed in.
 */
export async function ensureAnonymousAuth(): Promise<FirebaseUser> {
  const currentAuth = getFirebaseAuth();
  if (currentAuth.currentUser) {
    return currentAuth.currentUser;
  }
  const credential = await signInAnonymously(currentAuth);
  return credential.user;
}


export {signInAnonymously};
export type {FirebaseUser};

// Only load the document database when a customer uses a feature that needs it.
// Local order guards remain synchronous to load and never depend on the network.
type DataService = typeof import("./firestoreData").FirestoreService;
const dataService = async () => (await import("./firestoreData")).FirestoreService;
export const FirestoreService = {
  async createAuthoritativeOrder(_request: CreateOrderRequestData): Promise<CreateOrderResponse> {
    return rejectLegacyOrderWrite();
  },
  async saveOrder(_order: unknown): Promise<void> { return rejectLegacyOrderWrite(); },
  async updateOrder(_orderId: string, _data: unknown): Promise<void> { return rejectLegacyOrderWrite(); },
  async getReviewsForShop(...args: Parameters<DataService["getReviewsForShop"]>) {
    return (await dataService()).getReviewsForShop(...args);
  },
  async addReview(...args: Parameters<DataService["addReview"]>) {
    return (await dataService()).addReview(...args);
  },
  async followShop(...args: Parameters<DataService["followShop"]>) {
    return (await dataService()).followShop(...args);
  },
  async unfollowShop(...args: Parameters<DataService["unfollowShop"]>) {
    return (await dataService()).unfollowShop(...args);
  },
  async submitContactMessage(...args: Parameters<DataService["submitContactMessage"]>) {
    return (await dataService()).submitContactMessage(...args);
  },
};

/**
 * Gets FCM Messaging instance if supported in browser
 */
export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (typeof window === "undefined") return null;
  try {
    const supported = await isSupported().catch(() => false);
    if (!supported) return null;

    if (!messagingInstance) {
      const app = getFirebaseApp();
      if (app) {
        try {
          messagingInstance = getMessaging(app);
        } catch (err) {
          console.debug("[FCM] Failed to get messaging instance:", err);
          return null;
        }
      }
    }
    return messagingInstance;
  } catch (_) {
    return null;
  }
}

/**
 * The Firebase registration uses a separate scope from the root offline PWA.
 * Browser-only diagnostics may call this after a user's explicit click.
 * Do not use navigator.serviceWorker.ready: it resolves the root PWA worker,
 * not necessarily the custom Firebase registration.
 */
export async function ensureCustomerPushWorkerActive(): Promise<ServiceWorkerRegistration> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    throw new Error("This browser does not support service workers.");
  }
  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
    scope: "/firebase-cloud-messaging-push-scope/",
  });
  if (registration.active?.state === "activated") return registration;
  return new Promise<ServiceWorkerRegistration>((resolve, reject) => {
    const workers = [registration.installing, registration.waiting, registration.active]
      .filter((worker): worker is ServiceWorker => !!worker);
    let finished = false;
    let timer: ReturnType<typeof setTimeout>;
    const cleanup = () => {
      clearTimeout(timer);
      workers.forEach(worker => worker.removeEventListener("statechange", check));
    };
    const finish = (error?: Error) => {
      if (finished) return;
      finished = true;
      cleanup();
      if (error) reject(error);
      else resolve(registration);
    };
    const check = () => {
      if (registration.active?.state === "activated") {
        finish();
      } else if (workers.length > 0 && workers.every(worker => worker.state === "redundant")) {
        finish(new Error("Firebase notification worker installation failed."));
      }
    };
    workers.forEach(worker => worker.addEventListener("statechange", check));
    timer = setTimeout(() => finish(new Error("Firebase notification worker did not activate.")), 10000);
    check();
  });
}

/**
 * Checks browser support, requests permission, registers service worker, and retrieves FCM token.
 */
export async function requestNotificationPermissionAndGetToken(customVapidKey?: string): Promise<string | null> {
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) {
    return null;
  }

  try {
    const supported = await isSupported().catch(() => false);
    if (!supported) return null;

    if (Notification.permission !== "granted") {
      return null;
    }

    // Never replace the root PWA/offline worker. Firebase needs the custom
    // registration to be ACTIVE before calling getToken (fresh install race).
    const registration = await ensureCustomerPushWorkerActive();
    const messaging = await getFirebaseMessaging().catch(() => null);
    if (!messaging) return null;

    // The matching public Web Push certificate must be configured in Firebase.
    // Never silently use the SDK's generic/default VAPID key in Production.
    const vapidKey = customVapidKey || import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (!vapidKey) return null;

    const token = await getToken(messaging, {
      serviceWorkerRegistration: registration,
      vapidKey,
    }).catch(() => null);

    return token || null;
  } catch (_) {
    return null;
  }
}

/**
 * Subscribes to foreground push messages from Firebase Cloud Messaging
 */
export async function onForegroundMessage(callback: (payload: any) => void): Promise<(() => void) | void> {
  try {
    const messaging = await getFirebaseMessaging().catch(() => null);
    if (!messaging) return;

    return onMessage(messaging, (payload) => {
      // Do not log push payloads: they can contain per-order metadata.
      try {
        callback(payload);
      } catch (_) {}
    });
  } catch (_) {
    return;
  }
}

// FCM tokens are sensitive bearer-like device identifiers: do not write them
// to localStorage or public Firestore collections. Only a random installation
// ID (not an auth token) is persisted to support retries and sign-out revocation.
function pickupPushInstallationKey(uid: string): string {
  return "localeats-pickup-push-installation:" + uid;
}
function pickupPushInstallationId(uid: string): string | null {
  if (typeof window === "undefined" || !uid || !crypto?.randomUUID) return null;
  const key = pickupPushInstallationKey(uid);
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(existing)) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(key, created);
    return created;
  } catch { return null; }
}

/** Server-owned pickup push subscription: only success after API persistence. */
export async function syncPushTokenToSupabase(userId: string, fcmToken: string): Promise<boolean> {
  if (!userId || !fcmToken || auth.currentUser?.uid !== userId) return false;
  const installationId = pickupPushInstallationId(userId);
  if (!installationId) return false;
  try {
    const {customerPickupApi} = await import("../services/customerPickup");
    const result = await customerPickupApi.subscribe(installationId, fcmToken);
    return result?.success === true;
  } catch { return false; }
}

/** Explicitly revoke the current account's server subscription before logout. */
export async function revokePickupPushSubscription(userId: string): Promise<boolean> {
  if (!userId || auth.currentUser?.uid !== userId) return false;
  let installationId: string | null = null;
  try { installationId = localStorage.getItem(pickupPushInstallationKey(userId)); }
  catch { return false; }
  if (!installationId) return true;
  try {
    const {customerPickupApi} = await import("../services/customerPickup");
    const result = await customerPickupApi.revoke(installationId);
    return result?.success === true;
  } catch { return false; }
}

/** Returns an FCM token only after the protected pickup API registered it. */
export async function registerAndSyncPushToken(userId?: string): Promise<string | null> {
  if (!userId || auth.currentUser?.uid !== userId) return null;
  const token = await requestNotificationPermissionAndGetToken();
  if (!token) return null;
  return await syncPushTokenToSupabase(userId, token) ? token : null;
}
