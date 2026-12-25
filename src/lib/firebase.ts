import {customerAlertDeviceId,readCustomerAlertPreference,saveCustomerAlertPreference,parseCustomerAlertState, type CustomerAlertState, type CustomerAlertDevice,writeCustomerPushBinding,clearCustomerPushBinding} from "../services/customerAlertPreference";
import {rejectLegacyOrderWrite} from "./legacyOrderWrite";
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  Firestore,
  collection,
  doc,
  getDoc,
  getDocs, writeBatch,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  DocumentData,
  QueryConstraint,
  Unsubscribe
} from "firebase/firestore";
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
import { getFunctions, httpsCallable, Functions, HttpsCallableResult } from "firebase/functions";
import { Shop, MenuItem } from "../types";
import { DEFAULT_FALLBACK_SHOPS } from "../App-constants";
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
let firestoreInstance: Firestore | null = null;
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
 * Returns the Firestore instance configured with the applet's database
 */
export function getFirebaseFirestore(): Firestore {
  if (!firestoreInstance) {
    const app = getFirebaseApp();
    try {
      firestoreInstance = initializeFirestore(app, {
        experimentalForceLongPolling: true,
      }, firestoreDatabaseId);
    } catch (e) {
      console.warn("[Firestore] Custom DB init fallback:", e);
      try {
        firestoreInstance = getFirestore(app);
      } catch (e2) {
        firestoreInstance = initializeFirestore(app, {
          experimentalForceLongPolling: true,
        });
      }
    }
  }
  return firestoreInstance;
}

export const db: Firestore = getFirebaseFirestore();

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

let functionsInstance: Functions | null = null;

/**
 * Returns the Firebase Functions instance
 */
export function getFirebaseFunctions(): Functions {
  if (!functionsInstance) {
    const app = getFirebaseApp();
    functionsInstance = getFunctions(app);
  }
  return functionsInstance;
}

export const functions: Functions = getFirebaseFunctions();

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

// Re-export common Firestore and Functions utilities
export {
  signInAnonymously,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  httpsCallable,
};
export type { DocumentData, QueryConstraint, Unsubscribe, FirebaseUser, Functions, HttpsCallableResult };

/**
 * Firestore Service Helpers for LocalEats
 */

export const FirestoreService = {
  async healthCheck(): Promise<boolean> {
    try {
      const q = query(collection(db, "shops"), limit(1));
      await getDocs(q);
      return true;
    } catch (e) {
      console.warn("[FirestoreService] healthCheck notice:", e);
      return false;
    }
  },

  async addReview(shopId: string, reviewData: any): Promise<void> {
    try {
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      await addDoc(collection(db, 'reviews'), {
        shop_id: String(shopId),
        ...reviewData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    } catch (e) {
      console.warn("[FirestoreService] addReview notice:", e);
      throw e;
    }
  },
  
  async getReviewsForShop(shopId: string, limitCount = 50): Promise<any[]> {
    try {
      const { collection, getDocs, query, where, orderBy, limit } = await import('firebase/firestore');
      // Efficient bounded query to prevent full collection reads
      const q = query(
        collection(db, 'reviews'), 
        where('shop_id', '==', String(shopId)),
        orderBy('created_at', 'desc'),
        limit(limitCount)
      );
      const snap = await getDocs(q);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
      console.warn("[FirestoreService] getReviewsForShop notice:", e);
      // Only a missing index merits a second read; denied/offline errors are not retried.
      if ((e as {code?: string})?.code !== "failed-precondition") throw e;
      try {
        const { collection, getDocs, query, where, limit } = await import('firebase/firestore');
        const fallbackQ = query(collection(db, 'reviews'), where('shop_id', '==', String(shopId)), limit(limitCount));
        const snap = await getDocs(fallbackQ);
        return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      } catch (fallbackErr) {
        console.info("[FirestoreService] getReviewsForShop fallback unavailable:", fallbackErr?.message || fallbackErr);
        throw fallbackErr;
      }
    }
  },

  async followShop(userId: string, shopId: string): Promise<void> {
    try {
      const { doc, setDoc } = await import('firebase/firestore');
      const followId = `${userId}_${shopId}`;
      await setDoc(doc(db, 'follows', followId), {
        user_id: String(userId),
        shop_id: String(shopId),
        created_at: new Date().toISOString()
      });
    } catch (e) {
      console.warn("[FirestoreService] followShop notice:", e);
      throw e;
    }
  },

  async unfollowShop(userId: string, shopId: string): Promise<void> {
    try {
      const { doc, deleteDoc } = await import('firebase/firestore');
      const followId = `${userId}_${shopId}`;
      await deleteDoc(doc(db, 'follows', followId));
    } catch (e) {
      console.warn("[FirestoreService] unfollowShop notice:", e);
      throw e;
    }
  },

  async getFollowedShops(userId: string): Promise<any[]> {
    try {
      const { collection, getDocs, query, where } = await import('firebase/firestore');
      const q = query(collection(db, 'follows'), where('user_id', '==', String(userId)));
      const snap = await getDocs(q);
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (e) {
      console.warn("[FirestoreService] getFollowedShops notice:", e);
      return [];
    }
  },

  // Orders
  async createAuthoritativeOrder(requestData: CreateOrderRequestData): Promise<CreateOrderResponse> {
    return rejectLegacyOrderWrite();
  },

  async saveOrder(order: any): Promise<void> {
    return rejectLegacyOrderWrite();
  },

  async getOrder(orderId: string): Promise<any | null> {
    const orderDoc = doc(db, "orders", String(orderId));
    const snapshot = await getDoc(orderDoc);
    return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
  },

  async getOrdersByUser(userId: string): Promise<any[]> {
    try {
      const q = query(collection(db, "orders"), where("user_id", "==", userId));
      const querySnapshot = await getDocs(q);
      const orders: any[] = [];
      querySnapshot.forEach((docSnap) => {
        orders.push({ id: docSnap.id, ...docSnap.data() });
      });
      return orders;
    } catch (e) {
      console.warn("[FirestoreService] getOrdersByUser fallback:", e);
      return [];
    }
  },

  async getOrdersByShop(shopId: string | number): Promise<any[]> {
    try {
      const q = query(collection(db, "orders"), where("shop_id", "==", shopId));
      const querySnapshot = await getDocs(q);
      const orders: any[] = [];
      querySnapshot.forEach((docSnap) => {
        orders.push({ id: docSnap.id, ...docSnap.data() });
      });
      return orders;
    } catch (e) {
      console.warn("[FirestoreService] getOrdersByShop fallback:", e);
      return [];
    }
  },

  async getAllOrders(): Promise<any[]> {
    try {
      const q = query(collection(db, "orders"), orderBy("created_at", "desc"), limit(100));
      const querySnapshot = await getDocs(q);
      const orders: any[] = [];
      querySnapshot.forEach((docSnap) => {
        orders.push({ id: docSnap.id, ...docSnap.data() });
      });
      return orders;
    } catch (e) {
      console.warn("[FirestoreService] getAllOrders fallback:", e);
      return [];
    }
  },

  listenToOrder(orderId: string, onUpdate: (order: any) => void): Unsubscribe {
    const orderDoc = doc(db, "orders", String(orderId));
    return onSnapshot(orderDoc, (snapshot) => {
      if (snapshot.exists()) {
        onUpdate({ id: snapshot.id, ...snapshot.data() });
      }
    }, (err) => {
      console.info("[Firestore] Order listener notice:", err?.message || err);
    });
  },

  listenToUserOrders(userId: string, onUpdate: (orders: any[]) => void): Unsubscribe {
    const q = query(collection(db, "orders"), where("user_id", "==", userId));
    return onSnapshot(q, (snapshot) => {
      const orders: any[] = [];
      snapshot.forEach((docSnap) => {
        orders.push({ id: docSnap.id, ...docSnap.data() });
      });
      onUpdate(orders);
    }, (err) => {
      console.info("[Firestore] User orders listener notice:", err?.message || err);
    });
  },

  // Rider tracking
  async updateRiderLocation(riderId: string, locationData: { latitude: number; longitude: number; heading?: number; speed?: number; order_id?: string }): Promise<void> {
    const riderDoc = doc(db, "rider_locations", String(riderId));
    await setDoc(riderDoc, {
      rider_id: riderId,
      ...locationData,
      updated_at: new Date().toISOString()
    }, { merge: true });
  },

  listenToRiderLocation(riderId: string, onUpdate: (loc: any) => void): Unsubscribe {
    const riderDoc = doc(db, "rider_locations", String(riderId));
    return onSnapshot(riderDoc, (snapshot) => {
      if (snapshot.exists()) {
        onUpdate(snapshot.data());
      }
    }, (err) => {
      console.info("[Firestore] Rider listener notice:", err?.message || err);
    });
  },

  // Chat messages
  async sendMessage(orderId: string, senderId: string, senderRole: string, messageText: string): Promise<void> {
    const msgId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const msgDoc = doc(db, "messages", msgId);
    await setDoc(msgDoc, {
      id: msgId,
      order_id: String(orderId),
      sender_id: senderId,
      sender_role: senderRole,
      message: messageText,
      timestamp: new Date().toISOString(),
      created_at: new Date().toISOString()
    });
  },

  
  async markMessagesAsRead(orderId: string, currentUserId: string): Promise<void> {
    try {
      const q = query(collection(db, "messages"), where("order_id", "==", String(orderId)), where("is_read", "==", false));
      const snap = await getDocs(q);
      const batch = writeBatch(db);
      let count = 0;
      snap.forEach((docSnap) => {
        if (docSnap.data().sender_id !== currentUserId) {
          batch.update(docSnap.ref, { is_read: true, read_at: new Date().toISOString() });
          count++;
        }
      });
      if (count > 0) {
        await batch.commit();
      }
    } catch (e) {
      console.warn("[FirestoreService] markMessagesAsRead error:", e);
    }
  },
  listenToOrderMessages(orderId: string, onUpdate: (messages: any[]) => void): Unsubscribe {
    const q = query(collection(db, "messages"), where("order_id", "==", String(orderId)));
    return onSnapshot(q, (snapshot) => {
      const messages: any[] = [];
      snapshot.forEach((docSnap) => {
        messages.push({ id: docSnap.id, ...docSnap.data() });
      });
      // Sort by timestamp
      messages.sort((a, b) => new Date(a.timestamp || a.created_at).getTime() - new Date(b.timestamp || b.created_at).getTime());
      onUpdate(messages);
    }, (err) => {
      console.info("[Firestore] Message listener notice:", err?.message || err);
    });
  },

  // Customer Profile Management
  async getProfile(userId: string, retries = 3, backoffMs = 1000): Promise<any | null> {
    for (let i = 0; i < retries; i++) {
      try {
        const profileDoc = doc(db, "profiles", String(userId));
        const snapshot = await getDoc(profileDoc);
        return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
      } catch (e: any) {
        console.warn(`[FirestoreService] getProfile attempt ${i + 1} failed:`, e?.message || e);
        if (i === retries - 1) return null;
        await new Promise(resolve => setTimeout(resolve, backoffMs * Math.pow(1.5, i))); // Exponential backoff
      }
    }
    return null;
  },

  async saveProfile(userId: string, profileData: any, retries = 1, backoffMs = 500): Promise<void> {
    if (!userId) return;
    for (let i = 0; i < retries; i++) {
      try {
        const profileDoc = doc(db, "profiles", String(userId));
        
        // Realistic 8s timeout for long-polling connection handshake without hanging
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error("Timeout saving to Firestore mirror")), 8000)
        );
        
        await Promise.race([
          setDoc(profileDoc, {
            id: userId,
            user_id: userId,
            ...profileData,
            updated_at: new Date().toISOString()
          }, { merge: true }),
          timeoutPromise
        ]);
        
        return; // Success
      } catch (e: any) {
        // Fast exit for split-brain permission or timeout - Supabase/API is authoritative
        if (e?.message?.includes("Missing or insufficient permissions") || e?.message?.includes("Timeout")) {
          console.debug("[FirestoreService] Profile mirror notice (Supabase is authoritative):", e?.message || e);
          return;
        }
        
        if (i === retries - 1) {
          console.debug("[FirestoreService] saveProfile mirror gracefully handled:", e?.message || e);
          return;
        }
        await new Promise(resolve => setTimeout(resolve, backoffMs));
      }
    }
  },

  listenToProfile(userId: string, onUpdate: (profile: any) => void): Unsubscribe {
    const profileDoc = doc(db, "profiles", String(userId));
    return onSnapshot(profileDoc, (snapshot) => {
      if (snapshot.exists()) {
        onUpdate({ id: snapshot.id, ...snapshot.data() });
      }
    }, (err) => {
      console.info("[Firestore] Profile listener notice:", err?.message || err);
    });
  },

  // Push token registration
  async savePushToken(userId: string, token: string): Promise<void> {
    const tokenDoc = doc(db, "user_push_tokens", `${userId}_${token.slice(-10)}`);
    await setDoc(tokenDoc, {
      user_id: userId,
      token: token,
      last_updated: new Date().toISOString()
    }, { merge: true });
  },

  
  // Mutations
  async updateOrder(orderId: string, updateData: any): Promise<void> {
    return rejectLegacyOrderWrite();
  },

  async updateShop(shopId: string, updateData: any): Promise<void> {
    try {
      const shopDoc = doc(db, "shops", String(shopId));
      await setDoc(shopDoc, updateData, { merge: true });
    } catch (e) {
      console.warn("[FirestoreService] updateShop notice:", e);
    }
  },

  async updateMenuItem(itemId: string, updateData: any): Promise<void> {
    try {
      const menuDoc = doc(db, "menu_items", String(itemId));
      await setDoc(menuDoc, updateData, { merge: true });
    } catch (e) {
      console.warn("[FirestoreService] updateMenuItem notice:", e);
    }
  },

  async addMenuItem(itemData: any): Promise<void> {
    try {
      if (!itemData.id) {
         itemData.id = "doc_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5);
      }
      const menuDoc = doc(db, "menu_items", String(itemData.id));
      await setDoc(menuDoc, itemData);
    } catch (e) {
      console.warn("[FirestoreService] addMenuItem notice:", e);
    }
  },

  async deleteMenuItem(itemId: string): Promise<void> {
    try {
      const menuDoc = doc(db, "menu_items", String(itemId));
      await setDoc(menuDoc, { is_available: false, active: false, status: 'deleted' }, { merge: true });
    } catch (e) {
      console.warn("[FirestoreService] deleteMenuItem notice:", e);
    }
  },

  // Shops & Menu retrieval from shared Firestore Database
  async getShops(): Promise<Shop[]> {
    try {
      let shopDocs: any[] = [];
      const collectionsToTry = ["shops", "stores", "merchants", "vendors"];

      for (const collName of collectionsToTry) {
        try {
          const snapshot = await getDocs(collection(db, collName));
          if (!snapshot.empty) {
            snapshot.forEach((d) => {
              shopDocs.push({ id: d.id, _collection: collName, ...d.data() });
            });
            break;
          }
        } catch (e) {
          console.debug(`[FirestoreService] Querying ${collName}:`, e);
        }
      }

      if (shopDocs.length === 0) {
        return [];
      }

      // Root menu_items collection if used
      let rootMenuItems: any[] = [];
      try {
        const menuSnap = await getDocs(collection(db, "menu_items"));
        if (!menuSnap.empty) {
          menuSnap.forEach((m) => {
            rootMenuItems.push({ id: m.id, ...m.data() });
          });
        }
      } catch (_) {}

      const defaultImages = [
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=600",
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=600"
      ];

      const formattedShops: Shop[] = await Promise.all(
        shopDocs.map(async (d) => {
          let menu: MenuItem[] = [];

          // Format 1: Embedded menu array
          if (Array.isArray(d.menu) && d.menu.length > 0) {
            menu = d.menu.map((m: any, idx: number) => ({
              id: String(m.id || `item_${idx}`),
              name: m.name || m.title || "Menu Item",
              price: Number(m.price || 0),
              displayPrice: `R${Number(m.price || 0).toFixed(2)}`,
              image: m.image_url || m.image || m.photo || "",
              description: m.description || "",
              category: m.category || "Main Course",
              is_available: m.is_available !== false && m.available !== false,
              customizations: Array.isArray(m.customizations) ? m.customizations : [],
              dietary_tags: Array.isArray(m.dietary_tags) ? m.dietary_tags : [],
            }));
          } else if (Array.isArray(d.items) && d.items.length > 0) {
            menu = d.items.map((m: any, idx: number) => ({
              id: String(m.id || `item_${idx}`),
              name: m.name || m.title || "Menu Item",
              price: Number(m.price || 0),
              displayPrice: `R${Number(m.price || 0).toFixed(2)}`,
              image: m.image_url || m.image || m.photo || "",
              description: m.description || "",
              category: m.category || "Main Course",
              is_available: m.is_available !== false && m.available !== false,
              customizations: Array.isArray(m.customizations) ? m.customizations : [],
              dietary_tags: Array.isArray(m.dietary_tags) ? m.dietary_tags : [],
            }));
          } else {
            // Format 2: Matched from root menu_items
            const matched = rootMenuItems.filter(
              (m) => String(m.shop_id || m.shopId || m.store_id || m.storeId) === String(d.id)
            );
            if (matched.length > 0) {
              menu = matched.map((m: any) => ({
                id: String(m.id),
                name: m.name || m.title || "Menu Item",
                price: Number(m.price || 0),
                displayPrice: `R${Number(m.price || 0).toFixed(2)}`,
                image: m.image_url || m.image || m.photo || "",
                description: m.description || "",
                category: m.category || "Main Course",
                is_available: m.is_available !== false && m.available !== false,
                customizations: Array.isArray(m.customizations) ? m.customizations : [],
                dietary_tags: Array.isArray(m.dietary_tags) ? m.dietary_tags : [],
              }));
            } else {
              // Format 3: Subcollection
              try {
                const subSnap = await getDocs(collection(db, d._collection || "shops", String(d.id), "menu"));
                if (!subSnap.empty) {
                  subSnap.forEach((m) => {
                    const data = m.data();
                    menu.push({
                      id: String(m.id),
                      name: data.name || data.title || "Menu Item",
                      price: Number(data.price || 0),
                      displayPrice: `R${Number(data.price || 0).toFixed(2)}`,
                      image: data.image_url || data.image || data.photo || "",
                      description: data.description || "",
                      category: data.category || "Main Course",
                      is_available: data.is_available !== false && data.available !== false,
                      customizations: Array.isArray(data.customizations) ? data.customizations : [],
                      dietary_tags: Array.isArray(data.dietary_tags) ? data.dietary_tags : [],
                    });
                  });
                }
              } catch (_) {}
            }
          }

          // Fallback sample items if store was newly created without items
          if (menu.length === 0) {
            menu = [
              {
                id: `item_${d.id}_1`,
                name: "Chef's Special Special",
                price: 45.00,
                displayPrice: "R45.00",
                image: defaultImages[0],
                description: "Freshly prepared house specialty with seasonal sides and choice of sauce.",
                category: d.category || "Main Course",
                is_available: true,
                customizations: [],
                dietary_tags: [],
              }
            ];
          }

          const logo = d.logo_url || d.logo || d.image || d.image_url || d.banner || "";

          return {
            id: String(d.id),
            name: d.name || d.title || d.shopName || d.store_name || "Local Shop",
            logo: logo,
            rating: Number(d.rating || d.stars || 4.8),
            description: d.description || d.bio || "Fresh local kitchen & fast delivery",
            address: d.location || d.address || d.city || "Local Community Hub",
            category: d.category || d.cuisine || "Kota",
            cuisine_type: d.cuisine_type || d.category || "Kota",
            owner_id: d.owner_id || d.ownerId || d.userId || d.created_by || "",
            opening_time: d.opening_time || d.openingTime || "08:00",
            closing_time: d.closing_time || d.closingTime || "22:00",
            phone: d.phone || d.phoneNumber || "+27 12 345 6789",
            latitude: Number(
              d.latitude ||
              d.lat ||
              (-25.9964 + ((Math.abs(String(d.id).split("").reduce((a, c) => a + c.charCodeAt(0), 0)) % 30) - 15) * 0.0018)
            ),
            longitude: Number(
              d.longitude ||
              d.lng ||
              d.lon ||
              (28.2268 + (((Math.abs(String(d.id).split("").reduce((a, c) => a + c.charCodeAt(0), 0)) >> 2) % 30) - 15) * 0.0018)
            ),
            isOpen: d.isOpen !== false && d.is_open !== false && d.status !== "closed",
            is_active: d.is_active !== false && d.active !== false && d.status !== "inactive",
            cash_trust_enabled: d.cash_trust_enabled !== false,
            allow_external_riders: d.allow_external_riders !== false,
            auto_look_for_rider: d.auto_look_for_rider !== false,
            reviewCount: Number(d.reviewCount || d.reviews_count || 24),
            prepTime: d.prepTime || d.prep_time || "15-20 min",
            images: Array.isArray(d.images) && d.images.length > 0 ? d.images : logo ? [logo] : [],
            menu: menu,
          };
        })
      );

      return formattedShops;
    } catch (err) {
      console.warn("[FirestoreService] getShops error:", err);
      return [];
    }
  },

  listenToShops(onUpdate: (shops: Shop[]) => void): Unsubscribe {
    const shopsColl = collection(db, "shops");
    const menuColl = collection(db, "menu_items");
    
    let isFetching = false;
    
    const fetchAndNotify = async () => {
      if (isFetching) return;
      isFetching = true;
      try {
        const freshShops = await FirestoreService.getShops();
        if (freshShops && freshShops.length > 0) {
          onUpdate(freshShops);
        }
      } catch (err) {
        console.debug("[FirestoreService] listenToShops error:", err);
      } finally {
        isFetching = false;
      }
    };

    const unsubShops = onSnapshot(shopsColl, fetchAndNotify, (err) => {
      console.debug("[FirestoreService] shops listener notice:", err?.message || err);
    });
    
    const unsubMenu = onSnapshot(menuColl, fetchAndNotify, (err) => {
      console.debug("[FirestoreService] menu listener notice:", err?.message || err);
    });

    return () => {
      unsubShops();
      unsubMenu();
    };
  },

  async seedDemoShopsIfEmpty(): Promise<boolean> {
    try {
      const existing = await FirestoreService.getShops();
      if (existing.length > 0) return false;

      for (const shop of DEFAULT_FALLBACK_SHOPS) {
        const shopRef = doc(db, "shops", shop.id);
        await setDoc(shopRef, {
          id: shop.id,
          name: shop.name,
          logo_url: shop.logo,
          rating: shop.rating,
          description: shop.description,
          location: shop.address,
          category: shop.category,
          cuisine_type: shop.cuisine_type || shop.category,
          opening_time: shop.opening_time,
          closing_time: shop.closing_time,
          phone: shop.phone,
          latitude: shop.latitude,
          longitude: shop.longitude,
          is_active: true,
          isOpen: true,
          prepTime: shop.prepTime,
          reviewCount: shop.reviewCount,
          menu: shop.menu,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }, { merge: true });
      }
      return true;
    } catch (e) {
      console.warn("[FirestoreService] seedDemoShops error:", e);
      return false;
    }
  }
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

/** Server-owned device/account binding. Old API responses fail closed. */
export async function syncPushTokenToSupabase(userId:string,fcmToken:string,stillCurrent:()=>boolean=()=>true,explicit=false,prepared?:{device:CustomerAlertDevice;installation:string;state:CustomerAlertState}):Promise<boolean>{
 if(!userId||!fcmToken||auth.currentUser?.uid!==userId||!stillCurrent())return false;
 const device=prepared?.device??customerAlertDeviceId(),installation=prepared?.installation??pickupPushInstallationId(userId);
 if(!device||!installation)return false;
 try{
  const {customerPickupApi,capturePickupSession}=await import("../services/customerPickup");
  const ticket=capturePickupSession();const current=()=>ticket.uid===userId&&ticket.current()&&stillCurrent()&&customerAlertDeviceId()?.id===device.id&&(explicit||!['disabled','unknown'].includes(readCustomerAlertPreference(userId)));
  if(!current())return false;
  const initial=prepared?.state??parseCustomerAlertState(await customerPickupApi.customerAlertState(device,installation,current));
  if(!initial||!current())return false;
  if(initial.preference==='disabled'&&!explicit){saveCustomerAlertPreference(userId,'disabled');await clearCustomerPushBinding();return false;}
  const next=parseCustomerAlertState(await customerPickupApi.customerAlertChange(device,installation,initial.revision,explicit?'enable':'connect',fcmToken,current));
  if(!next?.binding||next.preference!=='enabled'||!current())return false;
  if(explicit&&!saveCustomerAlertPreference(userId,'enabled'))return false;
  return await writeCustomerPushBinding(next.binding,current)&&current();
 }catch{return false;}
}

/** Local opt-out immediately prevents renewal; report server confirmation separately. */
export async function disableCustomerPickupAlerts(userId:string,stillCurrent:()=>boolean=()=>true):Promise<{local:boolean;server:boolean}>{
 const saved=saveCustomerAlertPreference(userId,'disabled');const marker=await clearCustomerPushBinding();
 const server=await changeCustomerAlertConnection(userId,'disable',stillCurrent);
 return {local:saved&&marker,server};
}
async function changeCustomerAlertConnection(userId:string,action:'disable'|'disconnect',stillCurrent:()=>boolean):Promise<boolean>{
 if(!userId||auth.currentUser?.uid!==userId||!stillCurrent())return false;
 const device=customerAlertDeviceId(),installation=pickupPushInstallationId(userId);if(!device||!installation)return false;
 try{
  const {customerPickupApi,capturePickupSession}=await import("../services/customerPickup");const ticket=capturePickupSession();
  const current=()=>ticket.uid===userId&&ticket.current()&&stillCurrent();
  if(!current())return false;
  // Retry a conflicting revision once, but only while the same explicit intent/session remains valid.
  for(let attempt=0;attempt<2;attempt++){
   const initial=parseCustomerAlertState(await customerPickupApi.customerAlertState(device,installation,current));if(!initial||!current())return false;
   if(action==='disable'&&initial.preference==='disabled'&&initial.binding===null)return true;
   try{const next=parseCustomerAlertState(await customerPickupApi.customerAlertChange(device,installation,initial.revision,action,undefined,current));
    return !!next&&current()&&next.binding===null&&(action!=='disable'||next.preference==='disabled');
   }catch(error){if(attempt!==0||!current()||(error as {code?:unknown}).code!=='ALERT_REVISION_CONFLICT')return false;}
  }
 }catch{return false;}
 return false;
}
/** Sign-out clears the worker marker before server disconnection; preference is retained. */
export async function revokePickupPushSubscription(userId:string,stillCurrent:()=>boolean=()=>true):Promise<boolean>{
 await clearCustomerPushBinding();return changeCustomerAlertConnection(userId,'disconnect',stillCurrent);
}
/** Returns a token only after authoritative binding and local worker marker are both verified. */
export async function registerAndSyncPushToken(userId?:string,stillCurrent:()=>boolean=()=>true,explicit=false):Promise<string|null>{
 if(!userId||auth.currentUser?.uid!==userId||!stillCurrent()||(!explicit&&['disabled','unknown'].includes(readCustomerAlertPreference(userId))))return null;
 const {capturePickupSession,customerPickupApi}=await import("../services/customerPickup");const ticket=capturePickupSession();
 const device=customerAlertDeviceId(),installation=pickupPushInstallationId(userId);
 if(!device||!installation)return null;
 const current=()=>ticket.uid===userId&&ticket.current()&&stillCurrent()&&customerAlertDeviceId()?.id===device.id&&(explicit||!['disabled','unknown'].includes(readCustomerAlertPreference(userId)));
 if(!current())return null;
 // Do not even acquire/renew a provider token until the server has checked the durable opt-out.
 let state:CustomerAlertState|null;try{state=parseCustomerAlertState(await customerPickupApi.customerAlertState(device,installation,current));}catch{return null;}
 if(!state||!current())return null;
 if(state.preference==='disabled'&&!explicit){saveCustomerAlertPreference(userId,'disabled');await clearCustomerPushBinding();return null;}
 const token=await requestNotificationPermissionAndGetToken();if(!token||!current())return null;
 return await syncPushTokenToSupabase(userId,token,current,explicit,{device,installation,state})&&current()?token:null;
}
