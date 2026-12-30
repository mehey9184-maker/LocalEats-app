import {PickupLocationProgress} from "./components/PickupLocationProgress";
import {acquirePickupLocation} from "./services/pickupLocationAcquisition";
import {shouldRefreshPickupLocation,LOCATION_CHECK_INTERVAL_MS} from "./services/pickupLocationRefresh";
import {pickupLocationFailure,pickupLocationQualityRecovery} from "./services/pickupLocationFailure";
import {readCustomerAlertPreference,saveCustomerAlertPreference,customerAlertPreferenceKey,clearCustomerPushBinding} from "./services/customerAlertPreference";
import {restorePickupCart,attachCartUnits,addPickupCartLine,changePickupCartLine} from "./services/pickupCartRules";
import {readMenuCategoryOrder,storeDirectionsUrl,copyStoreAddress} from "./services/storefrontTools";
import {mergeProfileDraft} from "./services/profileDraft";
import {removeStartupStorage, startupStorageKeys, withSessionDeadline} from "./services/startupSafety";
import {syncNotificationDataSaver} from "./services/notificationDataSaver";
import {StorePriceSort} from "./components/StorePriceSort";
import { StoreMenuActions } from "./components/StoreMenuActions";
import { BottomSheet } from "./components/BottomSheet";
import "./components/homePolish.css";
import {usePickupMealReview} from "./hooks/usePickupMealReview";
import {LocationActionCard,OrderAlertActionCard,CatalogRecoveryActionCard,AppUpdateActionCard,isLocationRecoveryMessage} from "./components/CustomerActionCards";
import {shopWarningGuidance} from "./services/shopCardTrustState";
import {isRootAppWorker,observeRootUpdate,rootPageEntryAssets} from "./services/appUpdate";
import {CUSTOMER_RELEASE} from "./services/customerRelease";
import {AppUpdateExperience} from "./components/AppUpdateExperience";
import {AppRecoveryNotice} from "./components/AppRecoveryNotice";
import type { PickupOrder, PickupTrackingOrder } from "./pickup/client";
import {MAX_PICKUP_ITEM_QUANTITY, retryPickupDiscovery, isOutsidePickupArea, isWithinPickupArea} from "./services/pickupMapping";
import {readPickupCatalog, readPublicBrowseCatalogProgressive, customerPickupApi, pickupOrderingEnabled, cancelCustomerPickup, hasPendingPickupCancellation, capturePickupSession} from "./services/customerPickup";
import {DATA_SAVER_CHANGE_EVENT} from "./services/dataSaverPreference";
import {saveOfflineShopDirectory} from "./services/offlineShopDirectory";
import {OfflineShopDirectory} from "./components/OfflineShopDirectory";
import {createNotificationInbox,notificationLedgerKey,unreadNotificationCount,latestUnreadPickupEventId} from "./services/notificationInbox";
import {trackingPickups,pickupAttentionCount} from "./services/pickupOrderViews";
import {readTrackingPickups} from "./services/pickupTrackingCompleteness";
import {usePickupReadyReminder} from "./hooks/usePickupReadyReminder";
import {createPickupStageObserver,acceptedPickupStatusAlerts} from "./services/pickupStageAlerts";
import {compareShopUpdates, type ShopUpdateBaseline, readShopUpdatesPreference, saveShopUpdatesPreference, reserveShopUpdate, consumePickupAlert, isCustomerPushOpenMessage, syncCustomerAppBadge, closeReadPickupNotifications} from "./services/customerNotificationExperience";
import {nearbyCatalogKey} from "./services/nearbyCatalogCache";
import {shopRatingLabel,shopRatingFacts,restaurantMetadata} from "./services/catalogFacts";
import {normalizedRecentSearchTerms,readRecentSearchTerms,writeRecentSearchTerms} from "./services/recentSearchTerms";
import {verifiedShopPoint,mapShopStatus} from "./services/mapShopFacts";
import {readFreshPickupLocation,pickupLocationExpiryDelay,applyPickupLocationUncertainty,pickupCheckoutLocationIssue,type FreshPickupLocation} from "./services/pickupLocationQuality";
import {readPickupWithDeadline} from './services/pickupRead';
import {shouldPollCustomerHistory,ACTIVE_HISTORY_MS} from "./services/historyPollingPolicy";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// removed CheckoutScreen import
import {AppNotificationToast} from "./components/AppNotificationToast";
import { CircuitBreaker } from "./utils/circuitBreaker";
import { IdempotencyManager } from "./utils/idempotency";
import { DualSyncEngine, dualSyncEngine } from "./utils/dualSync";
import {
  useState,
  Dispatch,
  SetStateAction,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
  ChangeEvent,
  FormEvent,
  memo,
  lazy,
  Suspense,
} from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Toaster, toast } from "sonner";
import { MapLegend } from "./components/MapLegend";

import type { Html5Qrcode } from "html5-qrcode";


import {
  Home,
  Store,
  Compass,
  Bell,
  X,
  CheckCircle,
  Target,
  Info,
  Utensils,
  User,
  Mail,
  Lock,
  Flag,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Truck,
  RefreshCw,
  Settings,
  History,
  MapPin,
  MoreVertical,
  UserMinus,
  UserPlus,
  Navigation2,
  AlertCircle,
  Star,
  Minus,
  Plus,
  ChevronDown,
  ChevronUp,
  ShoppingCart,
  Clock,
  CreditCard,
  Loader2,
  Search,
  ShoppingBag,
  ChevronRight,
  LayoutDashboard,
  Phone,
  LogOut,
  Save,
  SearchX,
  Database,
  MessageCircle,
  MessageSquare,
  Navigation,
  PhoneCall,
  Layers,
  Heart,
  Share2,
  Sparkles,
  BookOpen,
  Camera,
  Award,
  Moon,
  Sun,
  RotateCcw,
  ClipboardList,
  BarChart3,
  Copy,
  StickyNote,
  AlertTriangle,
  Check,
  Pencil,
  Smartphone,
  Map as MapIcon,
  List,
  Tag,
  ShoppingBasket,
  Ban,
  Bike,
  Timer,
  Megaphone,
  Package,
  Delete,
  Send,
  CheckCircle2,
  CheckSquare,
  XCircle,
  Hourglass,
  ArrowUpDown,
  TrendingUp,
  TrendingDown,
  LogIn,
  Locate,
  LocateFixed,
  Banknote,
  Wallet,
  ChevronLeft,
  Bug,
  Server,
  Eye,
  EyeOff,
  FileText,
  Shield,
  QrCode,
  Download,
  Gift,
  Fingerprint,
  Headset,
  Zap,
  WifiOff,
  Filter,
  Calendar,
  Edit,
  Edit2,
  SlidersHorizontal,
  Languages,
  HelpCircle,
  Apple,
  ExternalLink,
  Wifi,
  RotateCw,
  Volume2,
  VolumeX,
  Activity,
  BellOff,
  Upload,
  Maximize2,
  Minimize2,
  FolderOpen,
} from "lucide-react";
import { supabase, supabaseUrl, supabaseAnonKey, APP_URL, getFreshChannel, getResilientSession, saveCustomSupabaseConfig, resetToDefaultSupabaseConfig, isCustomSupabaseConfigured } from "./lib/supabase";
import { Session } from "@supabase/supabase-js";
import { LocalEatsLogo } from "./components/LocalEatsLogo";
import { WidgetErrorBoundary } from "./components/WidgetErrorBoundary";

// These full-page modules are not needed to paint Home or Discover.
// Their existing Suspense/loading and error boundaries remain unchanged.
const CheckoutScreen = lazy(() =>
  import("./screens/CheckoutScreen").then(({ CheckoutScreen }) => ({ default: CheckoutScreen }))
);
const PickupTrackingScreen = lazy(() =>
  import("./screens/PickupTrackingScreen").then(({ PickupTrackingScreen }) => ({ default: PickupTrackingScreen }))
);
import { RiderHandshakeInstructionPrompt } from "./components/SecureDeliveryHandshake";

const SignUpScreen = lazy(() => import("./screens/auth/SignUpScreen").then(m=>({default:m.SignUpScreen})));
const LoginScreen = lazy(() => import("./screens/auth/LoginScreen").then(m=>({default:m.LoginScreen})));
const SetupPasswordScreen = lazy(() => import("./screens/auth/SetupPasswordScreen").then(m=>({default:m.SetupPasswordScreen})));
const SuccessScreen = lazy(() => import("./screens/auth/SuccessScreen").then(m=>({default:m.SuccessScreen})));
const CompleteProfileScreen = lazy(() => import("./screens/auth/CompleteProfileScreen").then(m=>({default:m.CompleteProfileScreen})));
const LoginSuccessScreen = lazy(() => import("./screens/auth/LoginSuccessScreen").then(m=>({default:m.LoginSuccessScreen})));
const ResetPasswordScreen = lazy(() => import("./screens/auth/ResetPasswordScreen").then(m=>({default:m.ResetPasswordScreen})));

import { SplashScreen } from "./screens/SplashScreen";

import { CustomerHeaderActions } from "./components/CustomerHeaderActions";
import { AppSkeletonLoader, CatalogLoadingCard } from "./components/AppSkeletonLoader";
import { AuthSkeleton } from "./components/AuthSkeleton";
import { AdminErrorLogsSection } from "./components/AdminErrorLogsSection";
import { useTranslation } from "./contexts/LanguageContext";
export type { UserProfile } from "./types";
import {
  Screen,
  AppNotification,
  StatusHistoryItem,
  Order,
  MenuItem,
  CartItem,
  Review,
  Shop,
  UserProfile,
  NotificationState,
  SignUpData,
} from "./types";
import { useNetworkHeartbeat, NetworkHealthMetrics } from "./hooks/useNetworkHeartbeat";
import { NetworkHeartbeatMonitor } from "./components/NetworkHeartbeatMonitor";
import {
  hashString,
  handleSupabaseError,
  calculateDistance,
  getShopStatus,
  isShopAway,
  SUPPORTED_CITIES,
  DEFAULT_COORDS,
  DEFAULT_MENU_IMAGE,
  DEFAULT_SHOP_LOGO,
  formatSAPhone,
  editSAPhone,
  validateSAPhone,
  toDBPhone,
  safeLocalStorageGet,
  safeLocalStorageSet,
  pruneLargeKeys,
  cleanCacheStorage,
  DEFAULT_FALLBACK_SHOPS,
  MY_KOTA_TEST_STORE,
  mergeShopsCatalogs,
} from "./utils";
import { auth, onForegroundMessage, registerAndSyncPushToken, disableCustomerPickupAlerts, revokePickupPushSubscription } from "./lib/firebase";
import {CustomerPostOrderPushPrompt} from "./components/CustomerPostOrderPushPrompt";
import { canManageCustomerProfile, profileDestination, profileTabDestination, shouldRedirectProtectedProfile } from "./lib/profileAccess";
import { upsertProfileWithRPC, customerProfileWritesEnabled } from "./lib/profileService";
import { hostedProfileRequest } from "./services/customerProfileApi";

import { LOCAL_PROMO_DB, urlBase64ToUint8Array } from "./constants/promos";

// Static fallback cache loaded dynamically from ./utils

// Address lookup is only needed within profile editing.
const AddressSearch = lazy(() => import("./components/MapComponents").then(({AddressSearch}) => ({default:AddressSearch})));
const NotificationsScreen = lazy(() => import("./screens/NotificationsScreen").then(module => ({default:module.NotificationsScreen})));
const OrderRating = lazy(() => import("./screens/OrderRating").then(module => ({default:module.OrderRating})));
const SettingsScreen = lazy(() => import("./screens/SettingsScreen").then(module => ({default:module.SettingsScreen})));
const ContactScreen = lazy(() => import("./screens/ContactScreen").then(module => ({default:module.ContactScreen})));
const OrderHistoryScreen = lazy(() => import("./screens/OrderHistoryScreen").then(module => ({default:module.OrderHistoryScreen})));
import {
  TOWNSHIPS,
  TownshipConfig,
} from "./lib/townshipHelper";
import { BlurUpImage } from "./components/BlurUpImage";
import type { DiscoverMealsScreen as DiscoverMeals } from "./screens/DiscoverMealsScreen";
import { resolveMenuFlyer } from "./services/customerDiscovery";
// Photo editing is optional; do not parse the cropper on Home/Discover startup.
// Preserve the original map interface while deferring Leaflet until a map is shown.
const DiscoverMealsScreen = lazy(() => import("./screens/DiscoverMealsScreen").then(({DiscoverMealsScreen})=>({default:DiscoverMealsScreen})));
const AddressPickerMapCanvas = lazy(() => import("./components/OptionalMapCanvases").then(({AddressPickerMapCanvas}) => ({default:AddressPickerMapCanvas})));
const ExploreMapCanvas = lazy(() => import("./components/OptionalMapCanvases").then(({ExploreMapCanvas}) => ({default:ExploreMapCanvas})));
import { TrustBadge } from "./components/TrustBadge";
import { AppHelp } from "./components/AppHelp";
import { StartupExperience } from "./components/StartupExperience";
import {CustomerInstallOffer} from "./components/CustomerInstallOffer";
import {createMenuInstallInvite} from "./services/menuInstallInvite";
import {qrShopId, withoutShopLink, createCheckoutReturn, signedInCustomer, checkoutNavigationStack, trackingAfterCheckout, completedSignInScreen} from "./services/customerEntry";
import {ENTRY_CHANGED, ENTRY_COOKIES,readRememberedCart,persistRememberedCart,hasActivePickup} from "./services/entryConsent";
import {mergeHostedProfile} from "./services/customerProfileHydration";
import { BottomNavigation } from "./components/BottomNavigation";
import { useCustomerPreference } from "./hooks/useCustomerPreference";
import { buildOrderAgainSuggestions, resolveCustomerPreference, persistCustomerPreference } from "./services/customerDefaults";
import { ScreenSkeleton } from "./components/ScreenSkeleton";
import { useScreenScrollMemory, useRememberedElementScroll } from "./hooks/useScreenScrollMemory";
import { ActiveOrderMiniTracker } from "./components/ActiveOrderMiniTracker";

import { ShopChatModal } from "./components/ShopChatModal";
import { QuickReorderWidget } from "./components/QuickReorderWidget";
import { CartDrawer } from "./components/CartDrawer";
import { FloatingCartButton } from "./components/FloatingCartButton";

import { QuantityValue } from "./components/QuantityValue";
import {
  OrderHistorySkeleton,
  ShopOrdersSkeleton,
StatsSkeleton,
} from "./components/FacebookSkeleton";
import { audioHelper } from "./lib/audioHelper";
import { cacheBusinessResults, getCachedBusinessResults } from "./lib/offlineCache";

import { ShopCard, MenuItemCard } from "./components/ShopCard";
import { searchAddress } from "./utils/imageUtils";
import { LocalAvatarPicker } from "./components/LocalAvatar";
import { autoAssignClosestRiderService } from "./services/riderAssignment";
import { ModalAction, ModalState, ModalContent } from "./components/ActionModal";

// Dynamic South African slang category delighter helper based on language selection
const getCategorySlang = (category: string, lang: string) => {
  const c = category.toLowerCase().trim();
  if (c === "kota" || c === "kotas") {
    if (lang === "st" || lang === "tn" || lang === "nso" || lang === "ts") {
      return "Spatlo 🍞";
    }
    if (lang === "zu" || lang === "xh" || lang === "ss" || lang === "nr") {
      return "Ikota 🍞";
    }
    return "Kota 🍞";
  }
  if (c === "braai") {
    if (lang === "st" || lang === "tn" || lang === "nso") {
      return "Dijo tša bo-braai 🔥";
    }
    if (lang === "zu" || lang === "xh" || lang === "ss" || lang === "nr") {
      return "Shisa Nyama 🔥";
    }
    return "Braai 🔥";
  }
  if (c === "all") {
    if (lang === "zu") return "Zonke 🍽️";
    if (lang === "xh") return "Zonke 🍽️";
    if (lang === "st" || lang === "tn" || lang === "nso") return "Tšohle 🍽️";
    return "All 🍽️";
  }
  if (c === "favorites") {
    if (lang === "zu") return "Izintandokazi ❤️";
    if (lang === "xh") return "Ezithandwayo ❤️";
    if (lang === "st" || lang === "tn" || lang === "nso") return "Tse di Ratiwang ❤️";
    return "Favorites ❤️";
  }
  if (c === "nearby") {
    if (lang === "zu") return "Eduze 📍";
    if (lang === "xh") return "Kufuphi 📍";
    if (lang === "st" || lang === "tn" || lang === "nso") return "Kgauswi 📍";
    return "Nearby 📍";
  }
  return category;
};

const getShopCategoryIcon = (category: string) => {
  const c = category.toLowerCase().trim();
  if (c.includes("kota")) return "🍞";
  if (c.includes("braai") || c.includes("shisa") || c.includes("grill") || c.includes("meat")) return "🔥";
  if (c.includes("burger") || c.includes("fast") || c.includes("sandwich")) return "🍔";
  if (c.includes("pizza") || c.includes("italian")) return "🍕";
  if (c.includes("drink") || c.includes("beverage") || c.includes("coffee") || c.includes("juice") || c.includes("shake")) return "🥤";
  if (c.includes("dessert") || c.includes("sweet") || c.includes("cake") || c.includes("bakery")) return "🍰";
  if (c.includes("salad") || c.includes("healthy") || c.includes("veg")) return "🥗";
  if (c.includes("chicken") || c.includes("poultry") || c.includes("wing")) return "🍗";
  if (c.includes("seafood") || c.includes("fish")) return "🐟";
  if (c.includes("traditional") || c.includes("local")) return "🇿🇦";
  return "🍽️";
};

// Storage utilities and cache cleaners outsourced to ./utils

export default function App() {
  const reduceScreenMotion=useReducedMotion();
  // Screen selection is deferred until Firebase finishes restoring its
  // persisted session. Never infer sign-in from legacy cached token keys.
  const [currentScreenStack, setCurrentScreenStack] = useState<Screen[]>(["splash"]);
  const currentScreen = currentScreenStack[currentScreenStack.length - 1];
  const previousScreen = currentScreenStack.length > 1 ? currentScreenStack[currentScreenStack.length - 2] : null;

  const transitionHistoryRef = useRef<{ screen: Screen; timestamp: number }[]>([]);

  // Pure navigation state updater
  const setCurrentScreen = useCallback((target: Screen | ((prev: Screen) => Screen)) => {
    setCurrentScreenStack((prevStack) => {
      const current = prevStack[prevStack.length - 1];
      const nextScreen = typeof target === "function" ? target(current) : target;
      
      if (current === nextScreen) {
        return prevStack;
      }
      
      if (nextScreen === "home" || nextScreen === "splash") {
        return [nextScreen];
      }
      
      if (nextScreen === "checkout") return checkoutNavigationStack(prevStack) as Screen[];

      const existingIndex = prevStack.indexOf(nextScreen);
      if (existingIndex !== -1) {
        return prevStack.slice(0, existingIndex + 1);
      }
      
      return [...prevStack, nextScreen];
    });
  }, []);

  // Safe navigation side effects executed outside the render/state update phase
  useEffect(() => {
    if (!currentScreen) return;

    if (typeof window !== "undefined") {
      const pushLog = (window as any).__pushDebugLog;
      if (pushLog) {
        pushLog("navigation", `Transition to screen: '${currentScreen}'`);
      }
    }

    // Safeguard against navigation loops
    const now = Date.now();
    const transitionHistory = transitionHistoryRef.current;
    
    // Keep only last 10 transitions
    const updatedHistory = [...transitionHistory, { screen: currentScreen, timestamp: now }].slice(-10);
    transitionHistoryRef.current = updatedHistory;

    // Check for rapid alternating cycles (e.g., home -> other -> home -> other)
    if (updatedHistory.length >= 6) {
      const last6 = updatedHistory.slice(-6);
      const screenSet = new Set(last6.map(item => item.screen));
      const timeSpan = last6[5].timestamp - last6[0].timestamp;
      
      if (screenSet.size <= 2 && timeSpan < 2000) {
        console.error(`[Navigation Safeguard] Detected rapid navigation loop: ${Array.from(screenSet).join(" <-> ")} within ${timeSpan}ms. Forcing clean break to 'home' screen.`);
        transitionHistoryRef.current = [{ screen: "home", timestamp: now }];
        if (currentScreen !== "home") {
          setCurrentScreenStack(["home"]);
        }
      }
    }
  }, [currentScreen]);

  const setPreviousScreen = useCallback((_screen: Screen | null) => {
    // Handled automatically by the navigation stack
  }, []);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const signupDraft=useRef<{fullName:string;email:string;phone:string}|undefined>(undefined);
  const [signupVerificationEmailSent, setSignupVerificationEmailSent] = useState(false);
  const [signupCompletionEmail,setSignupCompletionEmail]=useState<string>();
  useEffect(()=>{if(currentScreen==="setup-password"&&!signupDraft.current)setCurrentScreen("signup");},[currentScreen,setCurrentScreen]);
  const checkoutReturn = useRef(createCheckoutReturn());
  const checkoutVisited = useRef(false);
  const qrEntry = useRef(qrShopId(window.location.search));
  const qrOpened = useRef(false);
  const [menuInvite] = useState(() => {
    let storage: Storage | null = null;
    try { storage = window.localStorage; } catch { /* Guest browsing needs no storage permission. */ }
    return createMenuInstallInvite(storage);
  });
  const [, refreshMenuInvite] = useState(0);
  const [checkoutRecoveryOnly,setCheckoutRecoveryOnly]=useState(false);
  const requestCheckout = () => {
    setCheckoutRecoveryOnly(false);
    setIsCartDrawerOpen(false);
    if (!signedInCustomer(auth.currentUser, session?.user?.id)) {
      checkoutReturn.current.request();
      setCurrentScreen("login");
      return;
    }
    setCurrentScreen("checkout");
  };
  useEffect(() => {
    if (currentScreen === "checkout") checkoutVisited.current = true;
    else if (!["login", "login-success", "signup", "setup-password", "success"].includes(currentScreen)) {
      checkoutReturn.current.complete(); checkoutVisited.current = false;
    }
  }, [currentScreen]);
  // A guest tapping Profile must go straight to Login. Registered users are
  // shown editors only after Firebase identity and active session agree.
  const navigateToProfile = useCallback((requested: "profile" | "complete-profile") => {
    setCurrentScreen(profileDestination(auth.currentUser, session?.user?.id, requested));
  }, [setCurrentScreen, session?.user?.id]);

  // Protect direct screen navigation too (e.g. a child given setCurrentScreen).
  // A missing session during Firebase restoration keeps the editor hidden.
  useEffect(() => {
    if ((currentScreen === "profile" || currentScreen === "complete-profile") &&
        !canManageCustomerProfile(auth.currentUser, session?.user?.id) &&
        shouldRedirectProtectedProfile(auth.currentUser, session?.user?.id)) {
      setCurrentScreen("login");
    }
  }, [currentScreen, session?.user?.id, setCurrentScreen]);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState(false);
  const appVersion = CUSTOMER_RELEASE.version;
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    return safeLocalStorageGet("userProfile", {
      fullName: "",
      email: "",
      phone: "",
      city: SUPPORTED_CITIES[0],
      address: "",
      country: "South Africa",
      role: "user",
    });
  });

  const customerAccountVerified=canManageCustomerProfile(auth.currentUser,session?.user?.id);
  const profileVerified=customerAccountVerified&&userProfile.id===session?.user?.id;
  const visibleCustomerProfile:UserProfile=profileVerified?userProfile:{fullName:"",email:"",phone:"",city:SUPPORTED_CITIES[0],address:"",country:"South Africa",role:"user"};


  // Always hold the first render until Firebase knows whether this is a
  // returning customer or a guest; IndexedDB auth is not synchronous.
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const [authRestoreSlow, setAuthRestoreSlow] = useState(false);
  const [authRestoreAttempt,setAuthRestoreAttempt]=useState(0);
  const [pendingPickupOpen,setPendingPickupOpen]=useState(()=>typeof window!=="undefined"&&consumePickupAlert(window.location.href).requested);
  const [favorites, setFavorites] = useState<string[]>(() => {
    return safeLocalStorageGet("favorites", []);
  });

  useEffect(() => {
    const pushDebugLog = (type: "navigation" | "network", message: string, status?: "pending" | "success" | "error", details?: string) => {
      const newLog = {
        type,
        message,
        timestamp: new Date().toLocaleTimeString(),
        status,
        details
      };
      const logs = (window as any).__devDebugLogs || [];
      const updated = [newLog, ...logs].slice(0, 50);
      (window as any).__devDebugLogs = updated;
      window.dispatchEvent(new CustomEvent("dev-debug-log", { detail: updated }));
    };

    (window as any).__pushDebugLog = pushDebugLog;
  }, []);

  const [isDarkMode, chooseDarkMode] = useCustomerPreference("dark_mode","theme");
  const notifyPreferenceStorageFailure=()=>toast.info("Preference applied now. Saving it for next time was not confirmed.");
  const setIsDarkMode=(value:boolean)=>{if(!chooseDarkMode(value))notifyPreferenceStorageFailure();};

  const [hapticEnabled, setHapticEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem("haptic_enabled");
      if (saved === null) return true;
      return saved === "true";
    } catch {
      return true;
    }
  });

  const [dataSaverEnabled, chooseDataSaver, systemDataSaver] = useCustomerPreference("data_saver_enabled","data");
  const setDataSaverEnabled=(value:boolean|null)=>{if(!chooseDataSaver(value))notifyPreferenceStorageFailure();};

  const [orderAgainEnabled, setOrderAgainEnabled] = useState(() => {
    try { return resolveCustomerPreference(localStorage.getItem("order_again_enabled"),true); }
    catch { return true; }
  });

  const [hapticButtonPress, setHapticButtonPress] = useState(() => {
    try {
      const saved = localStorage.getItem("haptic_button_press");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });

  const [hapticOrderUpdate, setHapticOrderUpdate] = useState(() => {
    try {
      const saved = localStorage.getItem("haptic_order_update");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });

  const [hapticCartAnimation, setHapticCartAnimation] = useState(() => {
    try {
      const saved = localStorage.getItem("haptic_cart_animation");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });

  const [biometricsEnabled, setBiometricsEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem("biometrics_enabled");
      if (saved === null) return true;
      return saved === "true";
    } catch {
      return true;
    }
  });

  const [showQRScanner, setShowQRScanner] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [minRating, setMinRating] = useState(0);
  const [showOnlyOpen, setShowOnlyOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [shops, setShops] = useState<Shop[]>([]);
  const [loadingShops, setLoadingShops] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [locationIssue, setLocationIssue] = useState<string | null>(null);
  const [locationChecking, setLocationChecking] = useState(false);
  const locationRequestGeneration = useRef(0);
  const locationRequestInFlight = useRef(false);
  const locationPermission=useRef<PermissionState|"unknown">("unknown");
  const [locationNeedsPermission,setLocationNeedsPermission]=useState(false);
  const locationAutoAllowed=useRef(false);
  const locationAutoStopped=useRef(false);
  const locationLastAttempt=useRef<number|null>(null);
  const locationAutoFailures=useRef(0);

  const locationRequestCancel=useRef<(()=>void)|null>(null);
  const [locationProgressOpen,setLocationProgressOpen]=useState(false);
  const [locationAccuracy,setLocationAccuracy]=useState<number|null>(null);
  // A draft is visible only to its verified owner, never during auth restoration.
  const cartScope=isRestoringSession||(!customerAccountVerified&&!!auth.currentUser&&!auth.currentUser.isAnonymous)
    ? null : customerAccountVerified ? "account:"+session?.user?.id : "guest";
  const [ownedCart,setOwnedCart]=useState<{owner:string|null;items:CartItem[]}>({owner:null,items:[]});
  const cart=useMemo(()=>ownedCart.owner===cartScope?ownedCart.items:[],[ownedCart,cartScope]);
  const setCart=useCallback<Dispatch<SetStateAction<CartItem[]>>>((next)=>{
    setOwnedCart(previous=>{
      if(!cartScope||previous.owner!==cartScope)return previous;
      return {owner:cartScope,items:attachCartUnits(previous.items,typeof next==="function"?next(previous.items):next)};
    });
  },[cartScope]);
  useLayoutEffect(()=>{
    if(!cartScope)return;
    let storage:Storage|null=null;
    try{storage=window.localStorage;}catch{}
    const restored=restorePickupCart(readRememberedCart(storage,cartScope));
    if(restored.repaired)toast.error("Saved basket could not be restored safely. Choose items again.");
    setOwnedCart(previous=>{
      if(previous.owner===cartScope)return previous;
      const guestTransfer=previous.owner==="guest"&&cartScope.startsWith("account:")&&checkoutReturn.current.destination()==="checkout";
      return {owner:cartScope,items:guestTransfer?previous.items:attachCartUnits([],restored.items)};
    });
  },[cartScope]);

  const [isSyncing, setIsSyncing] = useState(false);

  // Public Settings no longer renders network diagnostics. Do not query the legacy
  // database on a guest visit or periodic timer; keep explicit manual recovery only.
  const { metrics: heartbeatMetrics, isPinging: isPingingHeartbeat, runHeartbeatPing } = useNetworkHeartbeat(15000, false);

  // Continuous background offline cart synchronization and network state monitoring
  // Retained carts are local only. Legacy order/cancellation replay is disabled.
  const [modal, setModal] = useState<ModalState>({
    isOpen: false,
    title: "",
    message: "",
    type: "alert",
  });

  const [processingState, setProcessingState] = useState<
    "idle" | "saving" | "success"
  >("idle");

  const activeTransactionsRef = useRef<Set<string>>(new Set());

  const runWithProcessing = useCallback(async <T,>(
    action: () => Promise<T>,
    successCallback?: () => void,
    loadingLabel?: string,
    idempotencyKey?: string,
  ) => {
    const key = idempotencyKey || "generic_" + Math.random().toString(36).substr(2, 9);
    
    // Check in-memory fast set and persistent IdempotencyManager
    if (activeTransactionsRef.current.has(key)) {
      console.warn(`[Idempotency Protection] Prevented duplicate in-memory execution for lock key: ${key}`);
      const cached = IdempotencyManager.getCachedResult<T>(key);
      if (cached !== null && successCallback) {
        successCallback();
      }
      return cached;
    }

    if (!IdempotencyManager.acquireLock(key, 12000)) {
      console.warn(`[Idempotency Protection] Prevented duplicate execution for lock key: ${key}`);
      const cached = IdempotencyManager.getCachedResult<T>(key);
      if (cached !== null) {
        if (successCallback) successCallback();
        return cached;
      }
    }
    
    activeTransactionsRef.current.add(key);
    setProcessingState("saving");
    try {
      const result = await action();
      IdempotencyManager.recordResult(key, result, 12000);
      setProcessingState("success");
      await new Promise((resolve) => setTimeout(resolve, 800));
      setProcessingState("idle");
      activeTransactionsRef.current.delete(key);
      if (successCallback) {
        try {
          successCallback();
        } catch (cbErr) {
          console.warn("Success callback execution notice:", cbErr);
        }
      }
      return result;
    } catch (err: any) {
      setProcessingState("idle");
      activeTransactionsRef.current.delete(key);
      IdempotencyManager.releaseLock(key);
      console.error("runWithProcessing caught error:", err);
      let rawMsg = err?.message || err?.error_description || "";
      if (typeof rawMsg === "object") {
        try {
          rawMsg = JSON.stringify(rawMsg);
        } catch(e) {
          rawMsg = String(rawMsg);
        }
      }
      if (rawMsg === "{}" || !rawMsg) {
        if (err?.code) rawMsg = "Error code: " + err.code;
        else if (err?.msg) rawMsg = err.msg;
        else rawMsg = "An unexpected error occurred.";
      }
      const rawLower = String(rawMsg).toLowerCase();
      const isFetchErr = 
        rawLower.includes("failed to fetch") || 
        rawLower.includes("network error") || 
        rawLower.includes("upstream connect error") ||
        rawLower.includes("rpc_timeout") ||
        rawLower.includes("timeout") ||
        rawLower.includes("econnrefused");
      const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
      const isAuthErr = 
        rawLower.includes("jwt") || 
        rawLower.includes("invalid_grant") || 
        rawLower.includes("not logged in") || 
        rawLower.includes("session expired") ||
        rawLower.includes("unauthorized");
      const isPermissionErr = 
        rawLower.includes("permission denied") || 
        rawLower.includes("forbidden") || 
        rawLower.includes("row-level security") ||
        rawLower.includes("policy");

      let errorCause = "Operation interrupted";
      let dialogTitle = "Action Interrupted";
      let dialogMessage = "We encountered an issue while trying to complete this request. You can retry or head back home.";
      let iconType: "wifi-off" | "server-off" | "lock" | "alert" = "alert";

      if (isOffline) {
        errorCause = "Network connection lost";
        dialogTitle = "Connection Lost";
        dialogMessage = "Your device appears to be offline. Please check your signal or Wi-Fi connection and tap Retry.";
        iconType = "wifi-off";
      } else if (isFetchErr) {
        errorCause = "Database connection unavailable";
        dialogTitle = "Server Connection Issue";
        dialogMessage = "Unable to connect to the database server. The service may be momentarily busy or reconnecting. Tap Retry to try again.";
        iconType = "server-off";
      } else if (isAuthErr) {
        errorCause = "Authentication session expired";
        dialogTitle = "Authentication Required";
        dialogMessage = "Your session credentials have expired or are invalid. Please log in again to continue.";
        iconType = "lock";
      } else if (isPermissionErr) {
        errorCause = "Insufficient user permissions";
        dialogTitle = "Access Restricted";
        dialogMessage = "You do not have permission to execute this operation. Please verify your account privileges.";
        iconType = "lock";
      } else if (rawMsg && rawMsg.length > 0) {
        errorCause = rawMsg.length <= 45 ? rawMsg : "Request validation error";
        dialogTitle = "Request Notice";
        dialogMessage = rawMsg;
        iconType = "alert";
      }

      setModal({
        isOpen: true,
        title: dialogTitle,
        message: dialogMessage,
        type: "action-dialog",
        errorCause,
        iconType,
        actions: [
          {
            label: "Retry Action",
            variant: "primary",
            onClick: () => {
              // Re-run the action
              runWithProcessing(action, successCallback, loadingLabel, idempotencyKey);
            },
          },
          {
            label: "Go Home",
            variant: "outline",
            onClick: () => {
              setCurrentScreen("home");
            },
          },
          {
            label: "Dismiss",
            variant: "ghost",
            onClick: () => {},
          },
        ],
      });
      return null as any;
    }
  }, [setCurrentScreen]);

  const showAlert = (title: string, message: string) => {
    setModal({ isOpen: true, title, message, type: "alert" });
  };

  const showConfirm = (
    title: string,
    message: string,
    onConfirm: () => void,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
  ) => {
    setModal({
      isOpen: true,
      title,
      message,
      type: "confirm",
      onConfirm: () => onConfirm(),
      confirmLabel,
      cancelLabel,
    });
  };

  const showPrompt = (
    title: string,
    message: string,
    onConfirm: (value: string) => void,
    defaultValue = "",
  ) => {
    setModal({
      isOpen: true,
      title,
      message,
      type: "prompt",
      onConfirm: (val) => onConfirm(val || ""),
      defaultValue,
    });
  };

  const showPasswordPrompt = (
    title: string,
    message: string,
    onConfirm: (value: string) => void,
  ) => {
    setModal({
      isOpen: true,
      title,
      message,
      type: "password-prompt",
      onConfirm: (val) => onConfirm(val || ""),
      defaultValue: "",
    });
  };

  const [orderAcceptedModal, setOrderAcceptedModal] = useState<{
    isOpen: boolean;
    productName: string;
    ownerMessage: string;
  }>({
    isOpen: false,
    productName: "",
    ownerMessage: "",
  });

  const [notification, setNotification] = useState<NotificationState>(null);
  // Set only after a server-verified pickup; this never affects order state.
  const [postOrderPushPrompt, setPostOrderPushPrompt] = useState<{uid:string;orderId:string}|null>(null);
  useEffect(() => {
    // Never retain a previous account's unshown notification reminder.
    if (postOrderPushPrompt && postOrderPushPrompt.uid !== session?.user?.id) {
      setPostOrderPushPrompt(null);
    }
  }, [session?.user?.id, postOrderPushPrompt]);

  // Ordinary feedback is brief; pickup-ready and errors stay long enough
  // to read. Persistent action prompts never auto-dismiss.
  useEffect(() => {
    if (notification && !notification.persistent) {
      const durationMs = notification.type === "error" || notification.type === "ready" ? 7000 : 4000;
      const timer = setTimeout(() => setNotification(null), durationMs);
      return () => clearTimeout(timer);
    }
  }, [notification]);
  const [userLocation, setUserLocation] = useState<FreshPickupLocation|null>(null);
  const latestPickupLocation=useRef(userLocation);
  latestPickupLocation.current=userLocation;
  const displayedCatalogKeyRef=useRef<string|null>(null);
  const noVisibleShops=useMemo<Shop[]>(()=>[],[]);
  // Browse-only is a DIFFERENT catalog from the exact verified GPS catalog.
  // A location change never inherits stale distance/ordering claims.
  const currentCatalogKey=userLocation ? nearbyCatalogKey(userLocation) : "browse-only:no-gps";
  const locationQualifiedShops=useMemo(()=>applyPickupLocationUncertainty(shops,userLocation),[shops,userLocation]);
  const visibleShops=currentCatalogKey===displayedCatalogKeyRef.current
    ? locationQualifiedShops : noVisibleShops;
  const selectedStore = visibleShops.find(shop => shop.id === selectedStoreId);
  const checkoutLocation=userLocation&&pickupLocationExpiryDelay(userLocation)>0&&visibleShops.some(shop=>shop.id===cart[0]?.shopId&&isWithinPickupArea(shop))
    ? {lat:userLocation.lat,lng:userLocation.lng} : null;
  const checkoutLocationIssue=pickupCheckoutLocationIssue({location:userLocation,locationIssue,catalogCurrent:currentCatalogKey===displayedCatalogKeyRef.current,shop:visibleShops.find(shop=>shop.id===cart[0]?.shopId)});
  const [notificationFeed,setNotificationFeed] = useState<{uid:string;items:AppNotification[];loading:boolean;error:boolean} | null>(null);
  const notifications = useMemo(()=>notificationFeed?.uid === session?.user?.id ? notificationFeed?.items ?? [] : [],[notificationFeed,session?.user?.id]);
  const [notificationInbox] = useState(()=>createNotificationInbox({
    getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value),
  }));
  const [orders, setOrders] = useState<Order[]>([]);
  const ordersRef = useRef<Order[]>(orders);
  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const shopsRef = useRef<Shop[]>(shops);
  useEffect(() => {
    shopsRef.current = shops;
  }, [shops]);

  // Audio state for notifications
  const notificationAudio = useRef<HTMLAudioElement | null>(null);
  const [audioInitialized, setAudioInitialized] = useState(false);

  // Programmatic Self-Cleaning Engine to prevent physical Webview Lock-ups / Freezes
  useEffect(() => {
    pruneLargeKeys();
    cleanCacheStorage();
  }, []);

  const playNotificationSound = useCallback(() => {
    audioHelper.play("alert");
  }, []);

  // Initialize the same audio context quietly on first gesture.
  useEffect(() => {
    const handleFirstInteraction = () => {
      audioHelper.unlock();
      window.removeEventListener("click", handleFirstInteraction);
    };
    window.addEventListener("click", handleFirstInteraction);
    return () => window.removeEventListener("click", handleFirstInteraction);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + (item?.quantity || 0), 0);
  const cartTotal = cart.reduce(
    (sum, item) => sum + (item?.price || 0) * (item?.quantity || 0),
    0,
  );

  const [isCartBouncing, setIsCartBouncing] = useState(false);
  const prevCartCountRef = useRef(cartCount);

  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setIsCartBouncing(true);
      const timer = setTimeout(() => setIsCartBouncing(false), 600);
      prevCartCountRef.current = cartCount;
      return () => clearTimeout(timer);
    }
    prevCartCountRef.current = cartCount;
  }, [cartCount]);

  // PERSISTENCE SYNCING
  useEffect(() => {
    if(profileVerified)safeLocalStorageSet("userProfile", JSON.stringify(userProfile));
  }, [profileVerified,userProfile]);

  useEffect(() => {
    const syncCartRecovery=()=>{
      let storage:Storage|null=null;
      try{storage=window.localStorage;}catch{}
      if(cartScope&&ownedCart.owner===cartScope)persistRememberedCart(storage,cart,cartScope);
    };
    const onStorage=(event:StorageEvent)=>{if(event.key===ENTRY_COOKIES||event.key===null)syncCartRecovery();};
    syncCartRecovery();
    window.addEventListener(ENTRY_CHANGED,syncCartRecovery);
    window.addEventListener("storage",onStorage);
    return ()=>{
      window.removeEventListener(ENTRY_CHANGED,syncCartRecovery);
      window.removeEventListener("storage",onStorage);
    };
  }, [cart,cartScope,ownedCart.owner]);

  useEffect(() => {
    safeLocalStorageSet("favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    syncNotificationDataSaver(dataSaverEnabled);
    // Shared photo components react immediately without persisting image data.
    window.dispatchEvent(new Event(DATA_SAVER_CHANGE_EVENT));
  }, [dataSaverEnabled]);

  useLayoutEffect(() => {
    try {
      const root = window.document.documentElement;
      const body = window.document.body;
      
      root.classList.remove("dark", "high-contrast");
      body.classList.remove("dark", "high-contrast");
      
      if (isDarkMode) {
        root.classList.add("dark");
        body.classList.add("dark");
      }
    } catch (e) {
      console.warn("DOM Dark class toggle failed:", e);
    }
  }, [isDarkMode]);

  const triggerHaptic = useCallback((
    pattern: number | number[] = 10,
    actionType?: "button_press" | "order_update" | "cart_animation"
  ) => {
    if (!hapticEnabled || reduceScreenMotion) return;
    if (actionType === "button_press" && !hapticButtonPress) return;
    if (actionType === "order_update" && !hapticOrderUpdate) return;
    if (actionType === "cart_animation" && !hapticCartAnimation) return;

    if ("vibrate" in navigator) {
      navigator.vibrate(pattern);
    }
  }, [hapticEnabled, hapticButtonPress, hapticOrderUpdate, hapticCartAnimation, reduceScreenMotion]);

  const handleQRScanSuccess = useCallback((text: string) => {
    const id=resolveMenuFlyer(text, visibleShops);
    if(id){
      triggerHaptic([15,15],"button_press");
      setSelectedStoreId(id);setPreviousScreen(currentScreen);setCurrentScreen("store-info");setShowQRScanner(false);
      toast.success("Menu found");
    }else{
      setShowQRScanner(false);
      toast.error("Menu code not found",{description:"Scan a LocalEats shop flyer or enter its exact shop code. Pickup discounts are not available yet."});
    }
  }, [visibleShops, currentScreen, triggerHaptic]);

  const logEmptyShopListDiagnostic = useCallback((reason: string) => {
    console.warn(`🔍 [Shop List Diagnostic] Shop list is currently empty. Reason/Context: ${reason}`, {
      timestamp: new Date().toISOString(),
      isOnline: navigator.onLine,
      supabaseUrl: supabaseUrl || "Not configured",
      localStorageKeys: typeof localStorage !== "undefined" ? Object.keys(localStorage).filter(k => k.includes("shop") || k.includes("sb")) : [],
    });
  }, []);

  const lastFetchedShopsTimeRef = useRef<number | null>(null);
  const [stalenessThresholdMs, setStalenessThresholdMs] = useState<number>(30000); // 30 seconds default staleness threshold

  const catalogGeneration=useRef(0);
  const nearbyAlertBaseline=useRef<ShopUpdateBaseline|null>(null);
  const nearbyAlertToast=useRef<string|number|null>(null);
  const shopUpdatesUid=customerAccountVerified?session?.user?.id:undefined;
  const [shopUpdatePreference,setShopUpdatePreference]=useState<{uid:string;enabled:boolean}|null>(null);
  const nearbyShopAlerts=!!shopUpdatesUid&&shopUpdatePreference?.uid===shopUpdatesUid&&shopUpdatePreference.enabled;
  const shopUpdateContext=useRef({uid:shopUpdatesUid,enabled:nearbyShopAlerts,favorites:new Set<string>()});
  shopUpdateContext.current={uid:shopUpdatesUid,enabled:nearbyShopAlerts,favorites:new Set(profileVerified?favorites:[])};
  useEffect(()=>{
    nearbyAlertBaseline.current=null;
    if(nearbyAlertToast.current!==null){toast.dismiss(nearbyAlertToast.current);nearbyAlertToast.current=null;}
    let enabled=false;try{enabled=readShopUpdatesPreference(shopUpdatesUid,window.localStorage);}catch{}
    setShopUpdatePreference(shopUpdatesUid?{uid:shopUpdatesUid,enabled}:null);
  },[shopUpdatesUid]);
  const toggleNearbyShopAlerts=(enabled:boolean)=>{
    nearbyAlertBaseline.current=null;
    if(!shopUpdatesUid)return;
    let saved=false;try{saved=saveShopUpdatesPreference(shopUpdatesUid,enabled,window.localStorage);}catch{}
    // Revocation always silences the current device, even when storage fails.
    const effective=enabled&&saved;
    shopUpdateContext.current={...shopUpdateContext.current,enabled:effective};
    setShopUpdatePreference({uid:shopUpdatesUid,enabled:effective});
    if(!effective&&nearbyAlertToast.current!==null){toast.dismiss(nearbyAlertToast.current);nearbyAlertToast.current=null;}
    if(!saved)toast.info("Shop updates are off now, but the preference could not be saved. Try again later.");
  };
  const catalogScreenActive=["home","explore","discover","store-info"].includes(currentScreen);
  // Optional marketing preferences must not add polling or silent background reads.
  const catalogReadNeeded=catalogScreenActive;
  const catalogReadNeededRef=useRef(catalogReadNeeded);
  catalogReadNeededRef.current=catalogReadNeeded;
  const fetchShopsData = useCallback(async (_retries=0,_force=false) => {
    const generation=++catalogGeneration.current;
    const key=userLocation ? nearbyCatalogKey(userLocation) : "browse-only:no-gps";
    const sameLocation=!!key && key===displayedCatalogKeyRef.current;
    if(typeof navigator!=="undefined" && navigator.onLine===false){
      // Offline is not a verified live catalog. Never replay stale shop prices,
      // open states, GPS distances or last-known menus as current.
      displayedCatalogKeyRef.current=null;
      setShops([]);
      setLoadingShops(false);
      setIsSyncing(false);
      setFetchError("You're offline. Reconnect to view current shop menus and prices.");
      return;
    }

    // Keep the previous verified cards visible during same-location refreshes,
    // avoiding a blank/flash every minute. Location changes always fail closed.
    if(!sameLocation){
      displayedCatalogKeyRef.current=null;
      setShops([]);
      setLoadingShops(true);
      if(nearbyAlertBaseline.current?.locationKey!==key){
        nearbyAlertBaseline.current=null;
        if(nearbyAlertToast.current!==null)toast.dismiss(nearbyAlertToast.current);
        nearbyAlertToast.current=null;
      }
    }
    setIsSyncing(true);
    setFetchError(null);
    const showVerifiedProgress=(partial:{shops:Shop[];incomplete:boolean})=>{
      if(generation!==catalogGeneration.current)return;
      if(sameLocation)return;
      displayedCatalogKeyRef.current=key;
      setShops(partial.shops);
      setLoadingShops(false);
    };
    try {
      const result=!userLocation
        ? await readPublicBrowseCatalogProgressive(showVerifiedProgress,{force:_force})
        : await readPickupCatalog(userLocation,{force:_force,onProgress:showVerifiedProgress});
      if(generation!==catalogGeneration.current)return;
      displayedCatalogKeyRef.current=key;
      setShops(result.shops);
      if(!result.incomplete){
        // Public directory only: never persist menu prices, availability,
        // exact customer GPS or personal order/account information.
        try{saveOfflineShopDirectory(result.shops,window.localStorage);}catch{/* optional storage */}
      }
      const context=shopUpdateContext.current;
      if(userLocation && key && !result.incomplete && context.enabled && context.uid){
        const {baseline,candidate}=compareShopUpdates(nearbyAlertBaseline.current,key,result.shops,context.favorites);
        nearbyAlertBaseline.current=baseline;
        const uid=context.uid;
        if(candidate&&document.visibilityState==="visible"&&catalogReadNeededRef.current&&navigator.locks){
          // One account/device claim across tabs; skip if a shared lock is unavailable.
          void navigator.locks.request("localeats-shop-update:"+uid,{ifAvailable:true},lock=>{
            if(!lock||generation!==catalogGeneration.current||displayedCatalogKeyRef.current!==key||
              document.visibilityState!=="visible"||!catalogReadNeededRef.current||
              shopUpdateContext.current.uid!==uid||!shopUpdateContext.current.enabled||
              auth.currentUser?.uid!==uid)return;
            if(candidate.kind!=="new_shop"&&!shopUpdateContext.current.favorites.has(candidate.shop.id))return;
            try{if(!reserveShopUpdate(uid,window.localStorage))return;}catch{return;}
            if(nearbyAlertToast.current!==null)toast.dismiss(nearbyAlertToast.current);
            nearbyAlertToast.current=toast.info(candidate.kind==="reopened"?"Your favourite shop is open":candidate.kind==="new_meal"?"New meal at a favourite shop":"New nearby shop",{
              description:candidate.shop.name+" · Browse the current menu.",
              action:{label:"View menu",onClick:()=>{
                if(shopUpdateContext.current.uid!==uid||!shopUpdateContext.current.enabled||
                  auth.currentUser?.uid!==uid||displayedCatalogKeyRef.current!==key||
                  generation!==catalogGeneration.current)return;
                setSelectedStoreId(candidate.shop.id);setPreviousScreen("home");setCurrentScreen("store-info");
              }},
            });
          }).catch(()=>{/* fail closed; no optional alert */});
        }
      }
      setFetchError(result.incomplete ? "Some pickup menus couldn’t load. Showing the shops we could verify." : null);
      // A successful empty catalog is not a network failure.
    } catch(error) {
      if(generation===catalogGeneration.current){
        // Never keep outdated open/available/price claims after failed refresh.
        displayedCatalogKeyRef.current=null;
        setShops([]);
        setFetchError(error instanceof Error ? error.message : "Pickup shops could not be loaded. Please retry.");
      }
    } finally {
      if(generation===catalogGeneration.current){setLoadingShops(false);setIsSyncing(false);}
    }
  }, [userLocation?.lat,userLocation?.lng]);

  const handleManualSync = useCallback(async () => {
    triggerHaptic?.([40, 40]);
    if (!navigator.onLine) {
      toast.info("Reconnect to refresh shop information.");
      return;
    }
    // Refresh verified browsing data only. Old offline intents must never be sent as orders.
    await fetchShopsData(3, true);
  }, [fetchShopsData, triggerHaptic]);

  // Connectivity monitoring consolidated
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setNotification({
        message: "Back online! Refreshing current shop information.",
        type: "success",
      });
      if(catalogReadNeededRef.current && document.visibilityState==="visible")void fetchShopsData();
    };
    const handleOffline = () => {
      setIsOnline(false);
      // Revoke any potentially outdated menu/pricing/location claims.
      catalogGeneration.current++;
      displayedCatalogKeyRef.current=null;
      setShops([]);
      setLoadingShops(false);
      setIsSyncing(false);
      setFetchError("You're offline. Reconnect to view current shop menus and prices.");
      setNotification({
        message: "Offline. Your last-seen shop names are for reference only; no ordering.",
        type: "info",
      });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [fetchShopsData]);

  const requestLocation = useCallback((silent = false) => {
    if(locationRequestInFlight.current)return;
    if(silent!==true){locationAutoStopped.current=false;locationAutoFailures.current=0;}
    locationLastAttempt.current=Date.now();
    const generation = ++locationRequestGeneration.current;
    if (!navigator.geolocation) {
      locationAutoAllowed.current=false;locationAutoFailures.current++;
      setLocationChecking(false);
      setUserLocation(null);
      setLocationIssue("Location is unavailable in this browser. Use a browser with location access to find pickup shops.");
      if (silent !== true) {
        setNotification({
          message: "Geolocation is not supported by your browser",
          type: "info",
        });
      }
      return;
    }

    locationRequestInFlight.current=true;
    setLocationChecking(true);setLocationIssue(null);setLocationAccuracy(null);setLocationProgressOpen(silent!==true);
    try {locationRequestCancel.current=acquirePickupLocation(navigator.geolocation,{
      position:
      (position) => {
        if(generation!==locationRequestGeneration.current)return;
        locationRequestInFlight.current=false;
        setLocationChecking(false);setLocationProgressOpen(false);
        const fresh=readFreshPickupLocation(position);
        if(!fresh){
          locationAutoFailures.current++;
          setUserLocation(null);
          setLocationIssue(pickupLocationQualityRecovery(position));
          return;
        }
        locationAutoAllowed.current=true;
        locationAutoStopped.current=false;
        locationAutoFailures.current=0;
        setLocationNeedsPermission(false);
        setLocationIssue(null);
        // Clear only a previous location error; never dismiss an order alert.
        setNotification(previous=>previous?.type==="info" && /^(Location access denied|Location timed out|Could not get your location automatically|Geolocation is not supported|Location is unavailable)/i.test(previous.message) ? null : previous);
        setUserLocation(fresh);
        // Notification removed to keep it in the background as requested
      },
      error:(error) => {
        if(generation!==locationRequestGeneration.current)return;
        locationRequestInFlight.current=false;
        setLocationChecking(false);setLocationProgressOpen(false);
        if (error?.message && error.message.includes("permissions policy")) {
          console.log("Geolocation disabled by iframe permissions policy.");
        } else {
          console.log("Error getting location (graceful fallback):", error?.message);
        }
        // Any denied/timed-out GPS must revoke previously displayed
        // distance/ordering claims; fall back only to public browse-only data.
        locationAutoFailures.current++;
        if(error.code===1){locationAutoAllowed.current=false;locationPermission.current="denied";setLocationNeedsPermission(false);}
        setUserLocation(null);
        const failure=pickupLocationFailure(error.code);
        setLocationIssue(failure.issue);
        if (silent === true) return; // Keep existing non-intrusive automatic location behavior.
        setNotification({
          message: failure.notification,
          type: "info",
        });
      },
      progress:accuracy=>{if(generation===locationRequestGeneration.current)setLocationAccuracy(accuracy);},
    },undefined,{allowRecentFix:!latestPickupLocation.current});}catch{locationAutoFailures.current++;locationRequestInFlight.current=false;setLocationChecking(false);setLocationProgressOpen(false);setUserLocation(null);setLocationIssue("Location is unavailable. Check device settings and try again.");}
  }, []);

  const cancelPickupLocationCheck=useCallback(()=>{
    locationAutoStopped.current=true;
    ++locationRequestGeneration.current;locationRequestCancel.current?.();locationRequestCancel.current=null;
    locationRequestInFlight.current=false;setLocationChecking(false);setLocationProgressOpen(false);setUserLocation(null);
    setLocationIssue("Location check stopped. You can still browse or check again.");
  },[]);
  useEffect(()=>()=>{++locationRequestGeneration.current;locationRequestCancel.current?.();locationRequestInFlight.current=false;},[]);
  const explainPickupLocation=()=>showConfirm("Check pickup location","Allow your device location to check whether this shop is within 4 km. You can still browse without it.",()=>requestLocation(false),"Check location","Not now");
  // The first Home card already explains why we ask; one tap opens the native
  // permission dialog, without a second app modal or blocking the catalog.
  const requestHomeLocation=()=>{
    if(locationPermission.current==="prompt"||locationNeedsPermission){
      locationAutoStopped.current=false;locationAutoFailures.current=0;
      requestLocation(true);
    }else if(locationAutoAllowed.current){
      locationAutoStopped.current=false;locationAutoFailures.current=0;
      requestLocation(true);
    }else explainPickupLocation();
  };

  useEffect(()=>{
    if(!userLocation)return;
    const expire=()=>{
      if(pickupLocationExpiryDelay(userLocation)>0)return;
      setUserLocation(null);
      setLocationIssue(locationAutoAllowed.current&&!locationAutoStopped.current&&locationAutoFailures.current<2?"Location expired. Refreshing when your device is ready. You can still browse.":"Location expired. Check again to confirm pickup availability.");
    };
    const timer=setTimeout(expire,pickupLocationExpiryDelay(userLocation));
    document.addEventListener("visibilitychange",expire);
    window.addEventListener("focus",expire);
    return ()=>{
      clearTimeout(timer);
      document.removeEventListener("visibilitychange",expire);
      window.removeEventListener("focus",expire);
    };
  },[userLocation]);

  useEffect(() => {
    if (searchQuery.length > 1) {
      const filtered = visibleShops
        .map((s) => s.name)
        .filter((name) =>
          name.toLowerCase().includes(searchQuery.toLowerCase()),
        )
        .slice(0, 5);
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  }, [searchQuery, visibleShops]);

  const [pushRegistration,setPushRegistration]=useState<{uid:string;current:()=>boolean;confirmed:boolean;busy:boolean}|null>(null);
  const pushLogoutPending=useRef(false);
  const pushControl=useRef(0);
  const localOffIntent=useRef<string|null>(null);
  const confirmedOff=useRef<string|null>(null);
  const [alertOffState,setAlertOffState]=useState<{uid:string;local:boolean;server:boolean}|null>(null);
  const [alertPreferenceRevision,setAlertPreferenceRevision]=useState(0);
  const alertUid=session?.user?.id;
  const orderAlertsDisabled=!!alertUid&&(alertOffState?.uid===alertUid||readCustomerAlertPreference(alertUid)==="disabled");
  const orderAlertsOffConfirmed=alertOffState?.uid===alertUid&&!!alertOffState?.local&&!!alertOffState?.server;
  useEffect(()=>{pushControl.current++;localOffIntent.current=null;confirmedOff.current=null;setAlertOffState(null);void clearCustomerPushBinding();},[alertUid]);
  useEffect(()=>{
    if(!alertUid)return;const changed=(event:StorageEvent)=>{
      if(event.key!==customerAlertPreferenceKey(alertUid))return;
      pushControl.current++;localOffIntent.current=null;confirmedOff.current=null;setAlertOffState(null);setPushRegistration(null);setAlertPreferenceRevision(v=>v+1);
      if(readCustomerAlertPreference(alertUid)==="disabled")void clearCustomerPushBinding();
    };window.addEventListener("storage",changed);return()=>window.removeEventListener("storage",changed);
  },[alertUid]);
  const runningPush=useRef<{uid:string;current:()=>boolean;promise:Promise<string|null>}|null>(null);
  const registerCustomerPush=useCallback((uid:string,explicit=false):Promise<string|null>=>{
    if(typeof window==="undefined"||!["localeatssa.co.za","www.localeatssa.co.za"].includes(window.location.hostname))return Promise.resolve(null);
    if(!explicit&&(localOffIntent.current===uid||["disabled","unknown"].includes(readCustomerAlertPreference(uid))))return Promise.resolve(null);
    if(explicit){pushControl.current++;confirmedOff.current=null;}
    const generation=pushControl.current,ticket=capturePickupSession();const current=()=>ticket.uid===uid&&ticket.current()&&!pushLogoutPending.current&&pushControl.current===generation&&(explicit||!["disabled","unknown"].includes(readCustomerAlertPreference(uid)));
    if(!current())return Promise.resolve(null);
    const running=runningPush.current;if(running?.uid===uid&&running.current())return running.promise;
    setPushRegistration({uid,current,confirmed:false,busy:true});
    const promise=registerAndSyncPushToken(uid,current,explicit).catch(()=>null).then(token=>{
      if(ticket.current()&&!pushLogoutPending.current&&pushControl.current===generation){setPushRegistration({uid,current,confirmed:!!token,busy:false});if(token){localOffIntent.current=null;setAlertOffState(null);}setAlertPreferenceRevision(v=>v+1);}
      return current()?token:null;
    }).finally(()=>{if(runningPush.current?.promise===promise)runningPush.current=null;});
    runningPush.current={uid,current,promise};return promise;
  },[]);
  const pushRegistrationCurrent=pushRegistration?.uid===session?.user?.id&&pushRegistration?.current();
  const disableOrderAlerts=useCallback(async(uid:string)=>{
    if(typeof window==="undefined"||!["localeatssa.co.za","www.localeatssa.co.za"].includes(window.location.hostname))return false;
    const ticket=capturePickupSession();const generation=++pushControl.current;const current=()=>ticket.uid===uid&&ticket.current()&&generation===pushControl.current&&!pushLogoutPending.current;
    if(!current())return false;
    // Persist the user's explicit opt-out synchronously, before any network await.
    localOffIntent.current=uid;confirmedOff.current=null;saveCustomerAlertPreference(uid,"disabled");setAlertOffState({uid,local:false,server:false});setPushRegistration(null);
    const result=await disableCustomerPickupAlerts(uid,current).catch(()=>({local:false,server:false}));
    if(current()){setAlertOffState({uid,...result});if(result.local&&result.server)confirmedOff.current=uid;}return current()&&result.local&&result.server;
  },[]);
  // Browser alert consent is independent of the real-order activation gate.
  // Request permission only after a click. Preview never registers its device
  // token with the Production pickup API; Orders is always the status fallback.
  const subscribeToPushNotifications = useCallback(
    async (customUserId?: string): Promise<boolean> => {
      if (typeof window === "undefined" || !("Notification" in window) ||
          !("serviceWorker" in navigator) || !window.isSecureContext) {
        toast.error("Browser notifications are unavailable here. Orders still show updates.");
        return false;
      }
      try {
        const permission = Notification.permission === "default"
          ? await Notification.requestPermission() : Notification.permission;
        if (permission !== "granted") {
          toast.error(permission === "denied"
            ? "Notifications blocked. Allow LocalEats in browser site settings and your device notification settings."
            : "Notifications not enabled. You can turn them on later.");
          return false;
        }
        if (!["localeatssa.co.za", "www.localeatssa.co.za"].includes(window.location.hostname)) {
          toast.info("Browser permission allowed for Preview. Live pickup alerts use the Production site.");
          return false;
        }
        const uid = customUserId || session?.user?.id;
        if (!uid || uid !== auth.currentUser?.uid) {
          toast.info("Sign in to LocalEats to connect alerts to your account.");
          return false;
        }
        const saved = await registerCustomerPush(uid,true);
        if (saved) toast.success("Pickup notifications registered for this device.");
        else toast.error("Registration not confirmed. Follow your pickup in Orders.");
        return !!saved;
      } catch {
        toast.error("Push could not connect. Orders remain available.");
        return false;
      }
    },
    [session?.user?.id,registerCustomerPush]
  );

  // Listen for FCM foreground hints only. FCM is a wake-up hint only. Do not echo arbitrary provider text or
  // double-alert alongside the OS notification. The verified inbox updates UI.
  useEffect(() => {
    let unsubscribe: (() => void) | void;
    let disposed=false;
    onForegroundMessage((payload) => {
      if (!disposed&&payload.data?.type === "pickup_ready") window.dispatchEvent(new Event("localeats-pickup-ready"));
    }).then((unsub) => {
      if(disposed){if(typeof unsub==="function")unsub();}else unsubscribe=unsub;
    }).catch(console.warn);

    const workerMessage = (event: MessageEvent) => {
      if (isCustomerPushOpenMessage(event,window.location.origin)){
        setPendingPickupOpen(true);
      }else if(event.data?.type === "localeats-pickup-ready"){
        window.dispatchEvent(new Event("localeats-pickup-ready"));
      }
    };
    navigator.serviceWorker?.addEventListener("message", workerMessage);
    return () => {
      disposed=true;
      navigator.serviceWorker?.removeEventListener("message", workerMessage);
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);
  useEffect(()=>{
    if(!pendingPickupOpen||isRestoringSession||modal.isOpen||isCartDrawerOpen||
      !["splash","home","discover","explore","store-info","notifications","order-tracking","order-history","settings","profile"].includes(currentScreen))return;
    // The route contains no identifier. Guest entry remains gated by Orders;
    // an active checkout, signup or dialog is never interrupted.
    const link=consumePickupAlert(window.location.href);
    if(link.requested)window.history.replaceState(window.history.state,"",link.cleanPath);
    setPendingPickupOpen(false);
    if(currentScreen==="order-tracking")window.dispatchEvent(new Event("localeats-pickup-ready"));
    else setCurrentScreen("order-tracking");
  },[pendingPickupOpen,isRestoringSession,currentScreen,modal.isOpen,isCartDrawerOpen,setCurrentScreen]);

  const fetchUserProfile = useCallback(async (userId: string, retries = 2) => {
    const sameProfileOwner=(profile:UserProfile):UserProfile=>profile.id===userId?profile:{fullName:"",email:"",phone:"",city:"Johannesburg",address:"",country:"South Africa",role:"user"};
    try {
      let data: any = null;
      let error: any = null;

      // The public Customer SPA rewrites /api/* to index.html.
      // The authenticated API owns profiles, never the SPA host or a browser
      // Firestore fallback. Read the verified current user's record only.
      try {
        if(auth.currentUser?.uid!==userId)throw new Error("PROFILE_OWNER_MISMATCH");
        data=await hostedProfileRequest(
          import.meta.env.VITE_LOCALEATS_API_URL || "",
          auth.currentUser,
          "GET",undefined,fetch,import.meta.env.PROD,
        );
      } catch (apiErr) {
        error=apiErr;
        console.info("[Profile] Hosted profile read notice:",
          apiErr instanceof Error ? apiErr.message : "PROFILE_API_ERROR");
      }

      const isTransientSchemaNotice =
        (error?.message &&
          (error.message.toLowerCase().includes("schema cache") ||
           error.message.toLowerCase().includes("retrying") ||
           error.message.toLowerCase().includes("pgrst"))) ||
        error?.code === "PGRST116" ||
        error?.code === "PGRST301";

      if (error && !isTransientSchemaNotice) {
        console.info("[Profile] Database query note:", error.message || error);
      }

      if(auth.currentUser?.uid!==userId)return;
      if (data) {
        setUserProfile(previous=>mergeHostedProfile(previous,userId,data));
        if (data.favorites && Array.isArray(data.favorites)) {
          setFavorites(data.favorites);
        }
      } else if (!error || error.code === "PGRST116" || !data) {
        // If profile row doesn't exist in database yet (e.g. wiped database or trigger delayed),
        // sync from current session metadata and auto-upsert to prevent empty state.
        try {
          const { data: authUserData } = await supabase.auth.getUser();
          const authUser = authUserData?.user;
          if (authUser && authUser.id === userId && auth.currentUser?.uid===userId) {
            // Auth may provide a display name while the profile endpoint is
            // unavailable. Never trust editable user_metadata for roles and
            // never silently create a profile during a read-only page load.
            const userMeta=authUser.user_metadata || {};
            const fallbackName=userMeta.full_name || userMeta.fullName ||
              userMeta.name || authUser.email?.split("@")[0] || "";
            setUserProfile(previous=>{const prev=sameProfileOwner(previous);return ({
              ...prev,id:userId,
              email:authUser.email || prev.email || "",
              fullName:fallbackName || prev.fullName || "",
              phone:typeof userMeta.phone==="string" ? userMeta.phone : prev.phone,
            });});
          }
        } catch (authFetchErr) {
          console.warn("[Profile Sync from Auth Notice]", authFetchErr);
        }
      }
    } catch (err: any) {
      const errStr = (err?.message || String(err)).toLowerCase();
      const isNetworkError =
        errStr.includes("failed to fetch") ||
        errStr.includes("network error") ||
        errStr.includes("load failed") ||
        errStr.includes("upstream connect error") ||
        errStr.includes("connection timeout") ||
        errStr.includes("disconnect/reset") ||
        errStr.includes("timeout") ||
        errStr.includes("schema cache") ||
        errStr.includes("retrying") ||
        err?.name === "TypeError";

      if (errStr.includes("jwt expired") || errStr.includes("invalid jwt") || errStr.includes("token expired")) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("supabase-jwt-expired"));
        }
      }

      if (!isNetworkError) {
        console.info("[Profile] Notice fetching user profile:", err?.message || err);
      }

      if (isNetworkError && retries > 0) {
        setTimeout(() => fetchUserProfile(userId, retries - 1), 3000);
      }
    }
  }, []);

  // Customer push is on by default once the browser has already granted it.
  // Never ask permission on startup; only a customer click may trigger that.
  // The production-origin gate prevents Preview from writing device tokens to
  // a Production API. Inbox/status polling is the fallback if push is missing.
  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid || typeof window === "undefined" || typeof Notification === "undefined") return;
    if (!["localeatssa.co.za", "www.localeatssa.co.za"].includes(window.location.hostname)) return;
    let stopped = false;
    let inFlight = false;
    let lastAttempt = 0;
    const revalidateAllowedPush = () => {
      if (stopped || inFlight || !navigator.onLine || auth.currentUser?.uid !== uid) return;
      const preference=localOffIntent.current===uid?"disabled":readCustomerAlertPreference(uid);
      if(preference==="disabled"&&confirmedOff.current===uid)return;
      if(preference!=="disabled"&&(preference==="unknown"||Notification.permission!=="granted"))return;
      const now = Date.now();
      // Avoid re-registering on every focus or repeated visibility changes.
      if (now - lastAttempt < 300000) return;
      lastAttempt = now;
      inFlight = true;
      const task=preference==="disabled"?disableOrderAlerts(uid):registerCustomerPush(uid);
      void task.catch(()=>null).finally(()=>{inFlight=false;});
    };
    revalidateAllowedPush();
    const onVisible = () => {
      if (document.visibilityState === "visible") revalidateAllowedPush();
    };
    window.addEventListener("focus", revalidateAllowedPush);
    window.addEventListener("online", revalidateAllowedPush);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.removeEventListener("focus", revalidateAllowedPush);
      window.removeEventListener("online", revalidateAllowedPush);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session?.user?.id,disableOrderAlerts,registerCustomerPush]);

  // Account switch detection: Clear old user profile and sync immediately with new active session
  useEffect(() => {
    if (session?.user?.id && userProfile?.id && session.user.id !== userProfile.id) {
      console.info("[Auth] Account switch detected. Clearing old user data and syncing new user profile.");
      const uMeta = session.user.user_metadata || {};
      const newFullName = uMeta.full_name || uMeta.fullName || uMeta.name || session.user.email?.split("@")[0] || "";
      const freshProfile: UserProfile = {
        id: session.user.id,
        email: session.user.email || "",
        fullName: newFullName,
        phone: uMeta.phone || "",
        city: SUPPORTED_CITIES[0] || "Johannesburg",
        address: "",
        country: "South Africa",
        role: "user"
      };
      setUserProfile(freshProfile);
      setFavorites([]);
      localStorage.setItem("userProfile", JSON.stringify(freshProfile));
      localStorage.removeItem("favorites");
      localStorage.removeItem("offline_orders_queue");
      fetchUserProfile(session.user.id);
    }
  }, [session?.user?.id, userProfile?.id, fetchUserProfile]);

  // Pickup-only launch. No delivery conversion action, fee, rider
  // assignment or direct order write is exposed to the Home screen.
  // Revisit delivery only after six months of real pickup use and new approval.

  // Both sign-out entry points must end the real Firebase session.
  // A failed logout must not pretend success or expose a stale guest view.
  const logoutCustomer = async () => {
    pushLogoutPending.current=true;pushControl.current++;
    setPushRegistration(null);
    try {
      let locallySuppressed=await Promise.race([clearCustomerPushBinding(),new Promise<boolean>(resolve=>setTimeout(()=>resolve(false),250))]);
      // Revoke while the account's Firebase identity still exists. Cap the
      // attempt so a network outage cannot prevent a user from signing out.
      if (session?.user?.id && typeof navigator !== "undefined" && navigator.onLine && typeof window!=="undefined" && ["localeatssa.co.za","www.localeatssa.co.za"].includes(window.location.hostname)) {
        const revocationTicket=capturePickupSession();
        await Promise.race([
          revokePickupPushSubscription(session.user.id,revocationTicket.current).catch(() => false),
          new Promise(resolve => setTimeout(resolve, 1200)),
        ]);
      }
      const { error } = await supabase.auth.signOut();
      if (error) {
        setNotification({ type: "error", message: "Sign out failed. Please try again." });
        return;
      }
      setSession(null);
      if(!locallySuppressed)toast.warning("Signed out. Device alert suppression was not confirmed. Block LocalEats notifications in browser settings if needed.");
      mealReview.clear();
      setPostOrderPushPrompt(null);
      setCart([]);
      setFavorites([]);
      setOrders([]);
      setNotificationFeed(null);
      setUserProfile({
        fullName: "", email: "", phone: "", city: "", address: "",
        country: "South Africa", role: "user"
      });
      for (const key of [
        "userProfile", "remember_me_secure_token", "localeats_session",
        "favorites", "cart", "cached_orders", "app_notifications",
        "pending_review", "pending_cancellation", "offline_orders_queue",
        "offline_profile_queue", "localeats_saved_cards", "localeats_saved_addresses"
      ]) {
        try { localStorage.removeItem(key); } catch {}
      }
      setCurrentScreen("splash");
    } catch {
      setNotification({ type: "error", message: "Sign out failed. Please try again." });
    } finally {pushLogoutPending.current=false;}
  };

  const handleUpdateProfile = async (
    data: Partial<UserProfile>,
    showSuccess: boolean = true,
    successCallback?: () => void,
  ) => {
    const ticket=capturePickupSession();
    const account=auth.currentUser;
    if(!account || account.isAnonymous || ticket.uid!==session?.user?.id || !ticket.current())
      throw new Error("Sign in to save your own profile.");
    // The server independently permits only the controlled pilot customer unless
    // the separate public profile capability is enabled. Do not enable old queues.
    if(!customerProfileWritesEnabled() && !pickupOrderingEnabled())
      throw new Error("Profile saving is not available yet.");
    const updates:Record<string,unknown>={};
    for(const key of ["fullName","phone","city","address","country","language"] as const)
      if(typeof data[key]==="string")updates[key]=data[key];
    if(data.photoURL!==undefined)updates.photo_url=data.photoURL||null;
    if(Object.hasOwn(data,"latitude")||Object.hasOwn(data,"longitude")){
      updates.latitude=data.latitude??null;
      updates.longitude=data.longitude??null;
    }
    if(Object.keys(updates).length===0)throw new Error("No profile changes to save.");
    if(showSuccess)setProcessingState("saving");
    try{
      const confirmed=await hostedProfileRequest(import.meta.env.VITE_LOCALEATS_API_URL||"",account,"POST",updates,fetch,import.meta.env.PROD);
      if(!confirmed || !ticket.current())throw new Error("Profile save was not confirmed for your current account.");
      // Server echoes the authorized saved fields; never show an optimistic save.
      setUserProfile(previous=>{
        const next={...previous};
        for(const key of ["fullName","phone","city","address","country","language"] as const)
          if(Object.hasOwn(confirmed,key))next[key]=typeof confirmed[key]==="string"?confirmed[key] as string:"";
        if(Object.hasOwn(confirmed,"photo_url"))next.photoURL=typeof confirmed.photo_url==="string"?confirmed.photo_url:"";
        if(Object.hasOwn(updates,"latitude")){
          next.latitude=typeof confirmed.latitude==="number"?confirmed.latitude:undefined;
          next.longitude=typeof confirmed.longitude==="number"?confirmed.longitude:undefined;
        }
        return next;
      });
      successCallback?.();
      if(showSuccess)setNotification({message:"Profile saved.",type:"success"});
    }catch(error){
      if(showSuccess)setNotification({message:"Profile save was not confirmed. Please try again.",type:"error"});
      throw error;
    }finally{if(showSuccess)setProcessingState("idle");}
  };

  useEffect(() => {
    let active = true;
    // Show a retry prompt if Firebase restoration is slow, but never reveal
    // the splash/login route before auth state is actually known.
    let startupAccount: typeof auth.currentUser = null;
    const runInitialAccountWork=(uid:string)=>{
      const account=auth.currentUser;
      if(!account || account.uid!==uid || account===startupAccount)return;
      startupAccount=account;
      void fetchUserProfile(uid);
      if (typeof Notification !== "undefined" && Notification.permission === "granted") void registerCustomerPush(uid);
    };
    const slowTimer = setTimeout(() => {if(active)setAuthRestoreSlow(true);}, 8000);

    const hasToken = startupStorageKeys().some(
      (key) => (key.startsWith("sb-") && (key.endsWith("-auth-token") || key.includes("auth-token"))) ||
               key === "supabase.auth.token"
    );
    const cachedProfile = safeLocalStorageGet("userProfile", null);
    const hasCachedUser = !!(cachedProfile && (cachedProfile.fullName || cachedProfile.email || cachedProfile.phone));

    {
      getResilientSession(3000).then(async ({ data: { session } }) => {
        if (!active || (session?.user?.id ? auth.currentUser?.uid !== session.user.id : auth.currentUser)) return;
        if (session) {
          // Verify session validity with Supabase auth service to catch wiped DB or revoked tokens
          try {
            const { data: userData, error: userError } = await withSessionDeadline<{data?:{user?:unknown};error?:{message?:string}}>(supabase.auth.getUser(),3000);
            if (!active) return;
            if (userError || !userData?.user) {
              const errMsg = (userError?.message || "").toLowerCase();
              if (errMsg.includes("invalid") || errMsg.includes("not found") || errMsg.includes("sub claim") || errMsg.includes("jwt") || errMsg.includes("user_not_found")) {
                console.warn("[Auth] Stale or invalid session detected after database reset. Purging obsolete session.");
                // Clear stale tokens and stale profile
                startupStorageKeys().forEach((k) => {
                  if ((k.startsWith("sb-") && k.includes("auth-token")) || k === "supabase.auth.token" || k === "localeats_session") {
                    removeStartupStorage(k);
                  }
                });
                removeStartupStorage("remember_me_secure_token");
                removeStartupStorage("userProfile");
                setSession(null);
                setUserProfile({
                  fullName: "",
                  email: "",
                  phone: "",
                  city: SUPPORTED_CITIES[0] || "Johannesburg",
                  address: "",
                  country: "South Africa",
                  role: "user",
                });
                setIsRestoringSession(false);
                setCurrentScreen("login");
                setNotification({
                  message: "Your previous session has expired. Please sign in.",
                  type: "info",
                });
                return;
              }
            }
          } catch (validateErr) {
            console.info("[Auth] Session validation note:", validateErr);
          }

          if (!active || auth.currentUser?.uid !== session.user?.id) {
            throw new Error("ACCOUNT_CHECK_SUPERSEDED");
          }
          setSession(session);
          // Firebase owns its session persistence. Never duplicate the access token.
          removeStartupStorage("remember_me_secure_token");

          // Seed user profile state immediately from session metadata
          if (session.user) {
            const uMeta = session.user.user_metadata || {};
            setUserProfile((previous) => {const prev:UserProfile=previous.id===session.user.id?previous:{fullName:"",email:"",phone:"",city:"Johannesburg",address:"",country:"South Africa",role:"user"};return ({
              ...prev,
              id: session.user.id,
              email: session.user.email || prev.email || "",
              fullName: uMeta.full_name || uMeta.fullName || uMeta.name || prev.fullName || session.user.email?.split("@")[0] || "",
              phone: uMeta.phone || prev.phone || "",
              role: prev.role || "user",
            });});
          }

          runInitialAccountWork(session.user.id);
          setCurrentScreen((prev) => {
            const preLoginScreens: Screen[] = [
              "splash",
              "signup",
              "login",
              "verify",
              "setup-pin",
              "setup-password",
              "success"
            ];
            // Firebase creates a signed-in session during email/password signup.
            // Preserve the password/confirmation step until account creation
            // finishes; otherwise auth hydration skips the real success screen.
            if (prev === "setup-password" || prev === "success") return prev;
            return preLoginScreens.includes(prev) ? checkoutReturn.current.resolve(auth.currentUser, session?.user?.id) || "home" : prev;
          });
        } else {
          // No active auth session found
          if (typeof navigator !== "undefined" && !navigator.onLine && hasCachedUser) {
            // Truly offline - allow offline browsing with cached user
            console.info("[Auth] Device offline: retaining cached profile for offline browsing.");
            setCurrentScreen((prev) => {
              const preLoginScreens: Screen[] = [
                "splash",
                "signup",
                "login",
                "verify",
                "setup-pin",
                "setup-password",
                "success"
              ];
              return preLoginScreens.includes(prev) ? "home" : prev;
            });
          } else {
            // Online and no valid session - clear obsolete cached user profile to prevent ghost-data loops
            console.info("[Auth] No active session online. Resetting unauthenticated state.");
            removeStartupStorage("remember_me_secure_token");
            removeStartupStorage("localeats_session");
            if (cachedProfile && !hasToken) {
              removeStartupStorage("userProfile");
              setUserProfile({
                fullName: "",
                email: "",
                phone: "",
                city: SUPPORTED_CITIES[0] || "Johannesburg",
                address: "",
                country: "South Africa",
                role: "user",
              });
            }
          }
        }
        clearTimeout(slowTimer);
        setAuthRestoreSlow(false);
        setIsRestoringSession(false);
      }).catch(() => {
        if (!active) return;
        clearTimeout(slowTimer);
        // Unconfirmed is not a guest identity. Keep protected UI behind the
        // gate, offering a bounded retry instead of guessing or reloading.
        setAuthRestoreSlow(true);
      });
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active || (session?.user?.id ? auth.currentUser?.uid !== session.user.id : auth.currentUser)) return;
      if (_event === "PASSWORD_RECOVERY") {
        setCurrentScreen("reset-password");
        setIsRestoringSession(false);
        return;
      }
      setSession(session);
      if (session) {
        runInitialAccountWork(session.user.id);
        setCurrentScreen((prev) => {
          const preLoginScreens: Screen[] = [
            "splash",
            "signup",
            "login",
            "verify",
            "setup-pin",
            "setup-password",
            "success"
          ];
          if (prev === "setup-password" || prev === "success") return prev;
          if (preLoginScreens.includes(prev)) {
            return checkoutReturn.current.resolve(auth.currentUser, session?.user?.id) || "home";
          }
          return prev;
        });
      } else {
        if (_event === "SIGNED_OUT") {
          startupAccount=null;
          removeStartupStorage("remember_me_secure_token");
        }
        setCurrentScreen((prev) => {
          if (_event === "SIGNED_OUT") {
            return "splash";
          }
          const preLoginScreens: Screen[] = [
            "splash",
            "signup",
            "login",
            "verify",
            "setup-pin",
            "setup-password",
            "success"
          ];
          if (preLoginScreens.includes(prev)) {
             return "splash";
          }
          return prev; // Stay on current screen if momentary loss
        });
      }
      // Startup gate is resolved by the Firebase-backed getSession above, not
      // by an early/stale auth event.
    });

    const handleJwtExpired = () => {
      console.warn("React App: Handling expired JWT event. Resetting auth state...");
      setSession(null);
      setUserProfile({ fullName: "", email: "", phone: "", city: "Johannesburg", address: "", country: "South Africa", role: "user" });
      removeStartupStorage("remember_me_secure_token");
      setNotification({
        message: "Your session has expired. Please sign in again.",
        type: "info"
      });
      setCurrentScreen("login");
    };

    window.addEventListener("supabase-jwt-expired", handleJwtExpired);

    return () => {
      active = false;
      clearTimeout(slowTimer);
      subscription.unsubscribe();
      window.removeEventListener("supabase-jwt-expired", handleJwtExpired);
      // Ensure we explicitly release locks or reset any local lock state if needed on unmount
      if (typeof navigator !== 'undefined' && 'locks' in navigator && (navigator as any).locks.query) {
        console.log("[Auth Cleanup] Explicitly releasing/checking locks on unmount to prevent orphaned lock warnings.");
      }
    };
  }, [authRestoreAttempt]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const container = navigator.serviceWorker;
    return observeRootUpdate(container,window.location.origin,rootPageEntryAssets(document,window.location.origin),setIsUpdateAvailable);
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const container = navigator.serviceWorker;
    let lastAttempt=0;
    const check=async()=>{
      if(document.visibilityState!=="visible"||!navigator.onLine||Date.now()-lastAttempt<5*60_000)return;
      lastAttempt=Date.now();
      try{
        const registration=await container.getRegistration("/");
        if(registration && isRootAppWorker(registration.active,window.location.origin)) await registration.update();
      }catch{/* Offline worker check can retry on next visible interval. */}
    };
    void check();
    window.addEventListener("load",check);
    window.addEventListener("online",check);
    document.addEventListener("visibilitychange",check);
    const timer=dataSaverEnabled?undefined:window.setInterval(check,5*60_000);
    return ()=>{
      window.removeEventListener("load",check);window.removeEventListener("online",check);
      document.removeEventListener("visibilitychange",check);
      if(timer!==undefined)window.clearInterval(timer);
    };
  },[dataSaverEnabled]);

  const historyUserId = session?.user?.id;
  const [pickupHistory, setPickupHistory] = useState<{
    userId: string; orders: PickupOrder[] | null; error: boolean; refreshing: boolean;
    trackingOrders: PickupTrackingOrder[] | null; trackingComplete: boolean;
    historyCursor?: Pick<PickupOrder,"id"|"created_at"|"user_id">;
  } | null>(null);
  const refreshPickupHistory = useRef<() => void>(() => {});
  const historyScreenRef=useRef(currentScreen);
  historyScreenRef.current=currentScreen;

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let inboxInFlight = false;
    let wakePending=false;
    let verifiedRows:PickupTrackingOrder[]|null=null;
    const observeStages=historyUserId?createPickupStageObserver(historyUserId):null;
    let lastRefreshStarted=0;
    // Never repeat the same transient inbox error every 30 seconds while
    // the API is unavailable; the Orders screen still preserves its error state.
    let readyInboxErrorShown = false;
    let feedRequest:AbortController|null = null;
    setOrders([]);
    setNotificationFeed(historyUserId?{uid:historyUserId,items:[],loading:true,error:false}:null);
    if (!historyUserId) {
      setPickupHistory(null);
      return;
    }
    const refresh = async (wake=false) => {
      if (!active) return;
      if (inFlight || inboxInFlight) {if(wake)wakePending=true;return;}
      // UID alone cannot distinguish a rapid A→B→A auth transition.
      const ticket=capturePickupSession();
      const current=()=>active && ticket.uid===historyUserId && ticket.current();
      if(!current()){verifiedRows=null;return;}
      inFlight = true;
      lastRefreshStarted=Date.now();
      const controller = new AbortController();
      feedRequest = controller;
      const finishFeed=()=>{
        if(feedRequest===controller)feedRequest=null;
        if(active && wakePending){wakePending=false;void refresh();}
      };
      setPickupHistory(previous => ({
        userId: historyUserId,
        orders: previous?.userId === historyUserId ? previous.orders : null,
        trackingOrders: previous?.userId === historyUserId ? previous.trackingOrders : null,
        trackingComplete: false,
        historyCursor: previous?.userId === historyUserId ? previous.historyCursor : undefined,
        error: previous?.userId === historyUserId && previous.error,
        refreshing: true,
      }));
      try {
        const { orders: rows } = await readPickupWithDeadline(signal => customerPickupApi.orders(false,signal,current),{signal:controller.signal});
        if (!Array.isArray(rows)) throw new Error("Invalid order history");
        const ownedOrders = rows.filter(order => order.user_id === historyUserId);
        if(ownedOrders.length!==rows.length)throw new Error("Order ownership could not be verified");
        // A full recent page requires one authoritative active-only read,
        // not repeated downloads of archived orders. Older deployments remain
        // visibly incomplete if that read is unavailable.
        const tracking=await readTrackingPickups(ownedOrders,signal=>readPickupWithDeadline(
          requestSignal=>customerPickupApi.activePickups(requestSignal,current),{signal,timeoutMs:5000}),{
          uid:historyUserId,current,signal:controller.signal,
        });
        verifiedRows=tracking.complete?tracking.orders:null;
        if (current()) {
          if(verifiedRows&&observeStages&&document.visibilityState==="visible"&&navigator.onLine){
            for(const update of observeStages(verifiedRows)){
              if(readCustomerAlertPreference(historyUserId)==="disabled")continue;
              const ready=update.stage==="ready";
              try{audioHelper.play(ready?"ready":"confirmed");}catch{/* Visual alerts remain available. */}
              toast.success(ready?"Your pickup is ready":"Your order has been accepted",{description:ready?"Collect at the shop.":"The kitchen is preparing your food."});
            }
          }
          setPickupHistory({
            userId: historyUserId,
            orders: ownedOrders.filter(order => order.delivery_type === "collection"),
            trackingOrders: tracking.orders,trackingComplete:tracking.complete,
            historyCursor: ownedOrders.length >= 50 ? ownedOrders.at(-1) : undefined,
            error: false,
            refreshing: false,
          });
          setOrders(ownedOrders.map(order => ({
            ...order,
            status: order.status === "collected" ? "completed" : order.status === "ready_for_pickup" ? "ready" : order.status,
          })) as unknown as Order[]);
        }
      } catch {
        verifiedRows=null;
        if (current()) setPickupHistory(previous => ({
          userId: historyUserId,
          orders: previous?.userId === historyUserId ? previous.orders : null,
          trackingOrders: previous?.userId === historyUserId ? previous.trackingOrders : null,trackingComplete:false,
          historyCursor: previous?.userId === historyUserId ? previous.historyCursor : undefined,
          error: true,
          refreshing: false,
        }));
      } finally {
        inFlight = false;
      }
      if (!current() || inboxInFlight) {verifiedRows=null;finishFeed();return;}
      inboxInFlight = true;
      if(current())setNotificationFeed(previous=>previous?.uid===historyUserId?{...previous,loading:true}:{uid:historyUserId,items:[],loading:true,error:false});
      try {
        const inbox = await readPickupWithDeadline(signal=>customerPickupApi.notifications(signal,current),{signal:controller.signal});
        if(!Array.isArray(inbox.notifications))throw new Error("Invalid notification inbox");
        readyInboxErrorShown = false;
        if (current()) setNotificationFeed({uid:historyUserId,loading:false,error:false,items:notificationInbox.reconcile(historyUserId,[...acceptedPickupStatusAlerts(historyUserId,verifiedRows??[]),...(inbox.notifications ?? []).map((event: any) => ({
          id: event.id, title: "Your pickup is ready",
          message: "Open your order for pickup details.",
          type: "order", read: false, timestamp: Date.parse(event.occurred_at), orderId: event.order_id,
        })) as AppNotification[]])});
      } catch {
        const statuses=verifiedRows;
        verifiedRows=null;
        if(current())setNotificationFeed(previous=>{
          const retained=previous?.uid===historyUserId?previous.items:[];
          const items=statuses?notificationInbox.reconcile(historyUserId,[...acceptedPickupStatusAlerts(historyUserId,statuses),...retained.filter(n=>n.data?.pickupStage!=="accepted")]):retained;
          return {uid:historyUserId,items,loading:false,error:true};
        });
        if (current() && !readyInboxErrorShown) {
          readyInboxErrorShown = true;
          setNotification({type:"error", message:"Ready notifications could not refresh. Retry; no state was inferred."});
        }
      } finally {
        inboxInFlight = false;
        finishFeed();
      }
    };
    refreshPickupHistory.current = () => { void refresh(true); };
    void refresh();
    // FCM is a wake-up hint, not the source of order state. Verify server
    // history on focus, reconnect, push and active/verified-idle ticks.
    const refreshVisible = () => {
      if (document.visibilityState === "visible" && navigator.onLine) void refresh(true);
    };
    const timer = setInterval(()=>{
      if(document.visibilityState==="visible" && navigator.onLine && shouldPollCustomerHistory(verifiedRows,historyScreenRef.current,lastRefreshStarted,Date.now()))void refresh();
    }, ACTIVE_HISTORY_MS);
    window.addEventListener("focus", refreshVisible);
    window.addEventListener("online", refreshVisible);
    window.addEventListener("localeats-pickup-ready", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      active = false;
      refreshPickupHistory.current = () => {};
      feedRequest?.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refreshVisible);
      window.removeEventListener("online", refreshVisible);
      window.removeEventListener("localeats-pickup-ready", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [historyUserId]);

  const insidePickupOrders=currentScreen==="order-history"||currentScreen==="order-tracking";
  useEffect(() => {
    if(insidePickupOrders)refreshPickupHistory.current();
  }, [insidePickupOrders]);

  const currentPickupHistory = pickupHistory?.userId === historyUserId ? pickupHistory : null;
  const currentPickupTracking = useMemo(()=>currentPickupHistory?{...currentPickupHistory,orders:currentPickupHistory.trackingOrders}:null,[currentPickupHistory]);
  const [pickupTrackingTarget, setPickupTrackingTarget] = useState<{uid: string; orderId: string} | null>(null);
  const openPickupTracking = useCallback((orderId: string) => {
    if (!historyUserId) return;
    setPickupTrackingTarget({uid: historyUserId, orderId});
    setCurrentScreen("order-tracking");
  }, [historyUserId]);
  const {updatePickupReminder, isReadyAcknowledged} = usePickupReadyReminder(historyUserId, currentPickupTracking, notifications, openPickupTracking);
  const deviceUnreadCount=customerAccountVerified?unreadNotificationCount(notifications,isReadyAcknowledged):0;
  useEffect(()=>{syncCustomerAppBadge(deviceUnreadCount);},[deviceUnreadCount,historyUserId]);

  useEffect(()=>{
    if(!historyUserId)return;
    const sync=(event:StorageEvent)=>{
      if(event.key!==notificationLedgerKey(historyUserId)||auth.currentUser?.uid!==historyUserId)return;
      setNotificationFeed(previous=>previous?.uid===historyUserId?{...previous,items:notificationInbox.reconcile(historyUserId,previous.items)}:previous);
    };
    window.addEventListener("storage",sync);
    return()=>window.removeEventListener("storage",sync);
  },[historyUserId,notificationInbox]);
  // Opening the foreground inbox marks its loaded alerts as seen, not the order as collected.
  useEffect(()=>{
    if(currentScreen !== "notifications" || !historyUserId) return;
    const markVisible=()=>{
      if(document.visibilityState !== "visible") return;
      const ids=notifications.filter(n=>!n.read).map(n=>n.id);
      if(!ids.length)return;
      notificationInbox.mark(historyUserId,ids,"read");
      void closeReadPickupNotifications(notifications.filter(n=>ids.includes(n.id)),()=>auth.currentUser?.uid===historyUserId);

      setNotificationFeed(prev=>prev?.uid===historyUserId?{...prev,items:notificationInbox.reconcile(historyUserId,prev.items)}:prev);
    };
    markVisible();
    document.addEventListener("visibilitychange",markVisible);
    return ()=>document.removeEventListener("visibilitychange",markVisible);
  },[currentScreen,historyUserId,notifications,notificationInbox]);
  const updateNotification=(id:string,state:"read"|"deleted")=>{
    if(!historyUserId)return;
    notificationInbox.mark(historyUserId,[id],state);
    void closeReadPickupNotifications(notifications.filter(n=>n.id===id),()=>auth.currentUser?.uid===historyUserId);

    setNotificationFeed(prev=>prev?.uid===historyUserId?{...prev,items:notificationInbox.reconcile(historyUserId,prev.items)}:prev);
  };
  const trackedPickupCount=trackingPickups(currentPickupTracking?.orders??null).length;
  const pickupAttention=pickupAttentionCount(currentPickupTracking?.orders??null,isReadyAcknowledged);
  const mealReview=usePickupMealReview(historyUserId,currentPickupHistory,currentScreen==="home",isOnline);

  const reloadPickupShops = () => {
    if(!navigator.onLine){
      toast.info("Reconnect before refreshing live shop menus.");
      return;
    }
    // Partial results are not cached as complete. Retrying them reuses verified
    // menu revisions and only fetches missing menus. No extra GPS prompt.
    if(fetchError==="Some pickup menus couldn’t load. Showing the shops we could verify."){
      void fetchShopsData();
      return;
    }
    // Location is optional for browsing but required for pickup eligibility.
    void fetchShopsData(0,true);
  };

  useEffect(() => {
    // Public listing is GET-only. Location is needed for distances and orders,
    // not to read the genuine approved menus.
    if(!catalogReadNeeded)return;
    const refresh=()=>{if(document.visibilityState==="visible" && navigator.onLine)void fetchShopsData();};
    // Opening an already-offline app does not generate an offline event.
    // Reconcile once via the same no-network branch before starting polling.
    if(navigator.onLine===false)void fetchShopsData();
    else refresh();
    const timer=setInterval(refresh,60000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{catalogGeneration.current++;clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
  },[fetchShopsData,catalogReadNeeded]);

  useEffect(() => {
    if(!catalogScreenActive || isRestoringSession)return;
    let active=true, permission:PermissionStatus|undefined, queryGeneration=0;
    const refresh=()=>{
      if(!active||!shouldRefreshPickupLocation({
        allowed:locationAutoAllowed.current&&!locationAutoStopped.current,
        visible:document.visibilityState==="visible",online:navigator.onLine!==false,
        inFlight:locationRequestInFlight.current,location:latestPickupLocation.current,
        lastAttempt:locationLastAttempt.current,failures:locationAutoFailures.current,
      }))return;
      requestLocation(true);
    };
    const reconcilePermission=()=>{
      if(!active||!permission)return;
      const previous=locationPermission.current;
      locationPermission.current=permission.state;
      setLocationNeedsPermission(permission.state==="prompt");
      if(permission.state==="granted"){
        if(previous!=="granted"){
          locationAutoAllowed.current=true;
          locationAutoStopped.current=false;
          locationAutoFailures.current=0;
          locationLastAttempt.current=null;
        }
        refresh();return;
      }
      // Do not cancel a permission prompt which the customer just requested.
      if(permission.state==="prompt"&&previous==="prompt"&&locationRequestInFlight.current)return;
      locationAutoAllowed.current=false;
      ++locationRequestGeneration.current;locationRequestCancel.current?.();locationRequestCancel.current=null;
      locationRequestInFlight.current=false;
      setLocationChecking(false);setLocationProgressOpen(false);
      setUserLocation(null);
      setLocationIssue(permission.state==="denied"?"Location access denied. Allow location in settings, then return to the app.":null);
    };
    const queryPermission=async()=>{
      if(!active||document.visibilityState!=="visible")return;
      const generation=++queryGeneration;
      // Some iPhone/browser versions cannot report geolocation permission.
      // A successful explicit check enables refresh for this session only.
      try{
        if(navigator.permissions){
          const result=await navigator.permissions.query({name:"geolocation"});
          if(!active||generation!==queryGeneration)return;
          permission?.removeEventListener?.("change",reconcilePermission);
          permission=result;
          permission.addEventListener?.("change",reconcilePermission);
          reconcilePermission();
        }else{
          if(!locationAutoAllowed.current&&locationPermission.current!=="denied")setLocationNeedsPermission(true);
          refresh();
        }
      }catch{if(active&&generation===queryGeneration){
        if(!locationAutoAllowed.current&&locationPermission.current!=="denied")setLocationNeedsPermission(true);
        refresh();
      }}
    };
    const resume=()=>{
      if(document.visibilityState!=="visible")return;
      // Allow another bounded retry cycle after returning from device settings.
      if(locationAutoFailures.current>=2)locationAutoFailures.current=0;
      void queryPermission();
    };
    void queryPermission();
    const timer=setInterval(refresh,LOCATION_CHECK_INTERVAL_MS);
    document.addEventListener("visibilitychange",resume);
    window.addEventListener("focus",resume);
    window.addEventListener("online",resume);
    return()=>{
      active=false;clearInterval(timer);
      permission?.removeEventListener?.("change",reconcilePermission);
      document.removeEventListener("visibilitychange",resume);
      window.removeEventListener("focus",resume);
      window.removeEventListener("online",resume);
    };
  }, [requestLocation, catalogScreenActive,isRestoringSession]);

  // Store menus stay browsable when GPS is denied. Do not force a second
  // permission request or clear their genuine catalog while reading a menu.

  useEffect(() => {
    const shopId = qrEntry.current;
    if (shopId) {
      // Guest is a browsing state, not a silently-created Firebase identity.
      setSelectedStoreId(shopId);
      setCurrentScreen("store-info");
    }
  }, []);
  useEffect(() => {
    if (!qrEntry.current) return;
    if (currentScreen === "store-info") { qrOpened.current = true; return; }
    if (qrOpened.current && !["login", "login-success", "signup", "setup-password", "success", "complete-profile"].includes(currentScreen)) {
      window.history.replaceState(window.history.state, document.title,
        withoutShopLink(window.location.pathname + window.location.search + window.location.hash));
      qrEntry.current = null;
    }
  }, [currentScreen]);

  const favoriteSaveLock=useRef(false);
  const toggleFavorite = useCallback(async(shopId:string)=>{
    if(!customerAccountVerified){
      showAlert("Login Required","Please sign in or create an account to follow stores.");
      setPreviousScreen(currentScreen);setCurrentScreen("login");return;
    }
    if(!profileVerified){toast.info("Your profile is loading. Try again shortly.");return;}
    if(!customerProfileWritesEnabled()){toast.info("Saving favourites is unavailable right now.");return;}
    const account=auth.currentUser;
    const captured=capturePickupSession();
    if(!account||!captured.current()||favoriteSaveLock.current)return;
    favoriteSaveLock.current=true;
    const next=favorites.includes(shopId)?favorites.filter(id=>id!==shopId):[...favorites,shopId];
    const feedback=toast.loading("Saving favourites…");
    try{
      const result=await hostedProfileRequest(import.meta.env.VITE_LOCALEATS_API_URL||"",account,"POST",{favorites:next},fetch,import.meta.env.PROD);
      if(!captured.current())return;
      const confirmed=result?.favorites;
      if(!Array.isArray(confirmed)||!confirmed.every(id=>typeof id==="string")||
        confirmed.length!==next.length||next.some(id=>!confirmed.includes(id)))throw Error("Favourites save not confirmed");
      setFavorites(confirmed);
      triggerHaptic();
      toast.success("Favourites saved");
    }catch{if(captured.current())toast.error("Favourites were not confirmed. Try again.");}
    finally{favoriteSaveLock.current=false;toast.dismiss(feedback);}
  },[customerAccountVerified,profileVerified,favorites,currentScreen,showAlert,triggerHaptic]);

  // One real-location acquisition path is handled by requestLocation on
  // Home/Discover/Explore; a separate 5-second probe previously raced it and
  // could clear a successful fix. No hardcoded or IP location for pickup.

  const addToCart = useCallback(
    (
      item: MenuItem,
      shopId: string,
      quantity: number = 1,
      specialInstructions: string = "",
      selectedCustomizations: { name: string; price: number }[] = [],
    ) => {
      if (!shopId || shopId === "null" || shopId === "undefined") {
        toast.error("Cannot add item to cart: Shop information is missing.");
        return;
      }

      // Protect every add entry point using the verified location-scoped list.
      // The authoritative API separately enforces the same 4 km limit.
      const targetShop=visibleShops.find(s=>s.id===shopId);
      if (!targetShop || !isWithinPickupArea(targetShop)) {
        toast.error("Outside your pickup area. Browse the menu, but ordering is available only within 4 km.");
        return;
      }
      const verifiedItem=targetShop.menu.find(menuItem=>String(menuItem.id)===String(item.id));
      if (!getShopStatus(targetShop).isOpen || !verifiedItem || verifiedItem.is_available===false) {
        toast.error("This item is unavailable now. Check the menu and try another item.");
        return;
      }
      item=verifiedItem;
      const nextLine:CartItem={id:String(item.id),name:String(item.name),price:Number(item.price),image:String(item.image??""),
        shopId:String(shopId),quantity,specialInstructions,selectedCustomizations};
      const valid=addPickupCartLine([],nextLine);
      if(valid.error){toast.error(valid.error);return;}
      // Check if cart has items from a different shop
      if (cart.length > 0 && cart.some((i) => i.shopId !== shopId)) {
        const existingShopName =
          shops.find((s) => s.id === cart[0].shopId)?.name || "another shop";
        showConfirm(
          "Start New Cart?",
          `You already have items from ${existingShopName} in your cart. Would you like to clear your current cart and start a new one from this shop?`,
          () => {
            triggerHaptic([100, 50, 100], "cart_animation"); // Stronger pulse for clear
            setCart(valid.items);
            setNotification({
              message: `Started new cart with ${item.name}`,
              type: "success",
            });
            setTimeout(() => setNotification(null), 2000);
          },
        );
        return;
      }

      const candidate=addPickupCartLine(cart,nextLine);
      if(candidate.error){toast.error(candidate.error);return;}
      triggerHaptic([50, 30, 50], "cart_animation");
      setCart(prev=>addPickupCartLine(prev,nextLine).items);
      // Notification removed for cleaner UI
    },
    [cart, shops, visibleShops, showConfirm, triggerHaptic, setNotification, setCart],
  );

  const removeFromCart = useCallback(
    (itemId: string, shopId: string) => {
      triggerHaptic();
      setCart((prev) => {
        const existing = prev.find(
          (i) => i.id === itemId && i.shopId === shopId,
        );
        if (existing && existing.quantity > 1) {
          return prev.map((i) =>
            i.id === itemId && i.shopId === shopId
              ? { ...i, quantity: i.quantity - 1 }
              : i,
          );
        }
        return prev.filter((i) => !(i.id === itemId && i.shopId === shopId));
      });
    },
    [triggerHaptic, setCart],
  );

  const clearCart = useCallback(() => {
    showConfirm(
      "Clear Cart",
      "Are you sure you want to remove all items from your cart?",
      () => {
        triggerHaptic();
        setCart([]);
      },
    );
  }, [showConfirm, triggerHaptic, setCart, setNotification]);

  const updateCartQuantity = useCallback(
    (
      itemId: string,
      shopId: string,
      delta: number,
      specialInstructions?: string,
    ) => {
      const line={id:itemId,shopId,specialInstructions};
      const next=changePickupCartLine(cart,line,delta);
      if(next.error){toast.error(next.error);return;}
      triggerHaptic(8);
      setCart(prev=>changePickupCartLine(prev,line,delta).items);
    },
    [triggerHaptic, setCart,cart],
  );

  const removeItemFromCart = useCallback(
    (
      itemId: string,
      shopId: string,
      specialInstructions?: string,
    ) => {
      triggerHaptic(10);
      setCart((prev) => {
        return prev.filter(
          (i) =>
            !(
              i.id === itemId &&
              i.shopId === shopId &&
              (specialInstructions === undefined || i.specialInstructions === specialInstructions)
            ),
        );
      });
    },
    [triggerHaptic, setCart],
  );

  // Explicit profile saves use the hosted API. Favorites synchronize through
  // their separate action; never resend a full profile snapshot on hydration.
  const checkoutBackground=currentScreen==="checkout"?(previousScreen==="store-info"&&selectedStore?"store-info":"home"):currentScreen;
  useScreenScrollMemory(checkoutBackground);
  const fixedViewport=checkoutBackground==="explore"||checkoutBackground==="store-info";

  if (isRestoringSession) {
    // Keep one branded loading view in place until the persisted account
    // is resolved. Do not flash Splash, Login, or unverified customer data.
    return (
      <div aria-busy="true" aria-label="Loading LocalEats home" className="min-h-screen relative">
        <AppSkeletonLoader />
        {authRestoreSlow && (
          <div role="status" className="fixed bottom-24 inset-x-4 z-50 max-w-sm mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-4 text-center">
            <p className="text-sm font-semibold">We couldn’t confirm your account. Check your connection or retry.</p>
            <button type="button" onClick={() => {setAuthRestoreSlow(false);setAuthRestoreAttempt(v=>v+1);}} className="mt-3 bg-orange-600 text-white text-sm font-bold py-2 px-5 rounded-lg">
              Retry
            </button>
            {!auth.currentUser && <button type="button" className="block mx-auto mt-2 min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300" onClick={()=>{setSession(null);setCurrentScreen("home");setIsRestoringSession(false);}}>Browse without signing in</button>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div data-app-shell className={`relative w-full max-w-[100vw] overflow-x-hidden ${fixedViewport?"le-fixed-viewport":""}`}>

      <AnimatePresence mode="wait">
        <div className={`relative w-full max-w-[100vw] overflow-x-hidden ${fixedViewport?"h-full min-h-0 overflow-hidden":""} ${currentScreen==="home"?"le-home-polish":""}`}>
          <Toaster position="top-center" expand={true} richColors closeButton />
          {locationProgressOpen&&locationChecking&&<PickupLocationProgress accuracy={locationAccuracy} onCancel={cancelPickupLocationCheck}/>}
          {postOrderPushPrompt !== null &&
            postOrderPushPrompt.uid === session?.user?.id && !orderAlertsDisabled &&
            typeof Notification !== "undefined" && Notification.permission !== "granted" && (
              <CustomerPostOrderPushPrompt
                onEnable={() => subscribeToPushNotifications(postOrderPushPrompt.uid)}
                onDismiss={() => setPostOrderPushPrompt(null)}
              />
            )}

          {/* Global Saving/Success Overlay */}
          <AnimatePresence>
            {processingState !== "idle" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/80 dark:bg-slate-900/80 backdrop-blur-md"
              >
                <div className="flex flex-col items-center gap-6">
                  {processingState === "saving" ? (
                    <div className="relative w-full max-w-[100vw] overflow-x-hidden">
                      <div className="w-20 h-20 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="w-8 h-8 text-primary animate-pulse" />
                      </div>
                    </div>
                  ) : (
                    <motion.div
                      initial={{ scale: 0.5, rotate: -45 }}
                      animate={{ scale: 1, rotate: 0 }}
                      className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center shadow-xl shadow-green-500/40 border-4 border-white dark:border-slate-800"
                    >
                      <Check className="w-14 h-14 text-white" strokeWidth={5} />
                    </motion.div>
                  )}
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="text-center"
                  >
                    <p className="text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">
                      {processingState === "saving" ? "Processing..." : "Done!"}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest mt-1">
                      {processingState === "saving"
                        ? "Please wait a moment"
                        : "Changes Saved Successfully"}
                    </p>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Global Notification Toast: transient messages appear at top.
              Persistent prompts retain their centered presentation. */}
          <AppNotificationToast
            notification={notification}
            onDismiss={() => setNotification(null)}
            belowHeader={currentScreen === "settings"}
          />

          {/* Generic Modal (Alert/Confirm/Prompt) */}
          <AnimatePresence>
            {modal.isOpen && (
              <ModalContent
                modal={modal}
                onClose={() => setModal({ ...modal, isOpen: false })}
              />
            )}
          </AnimatePresence>

          {/* Order Accepted Modal */}
          <AnimatePresence>
            {orderAcceptedModal.isOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.9, opacity: 0, y: 20 }}
                  className="w-full max-w-xs bg-white dark:bg-slate-900 rounded-[32px] p-8 shadow-xl border border-slate-100 dark:border-slate-800 text-center relative overflow-hidden"
                >
                  {/* Decorative elements */}
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-teal-500"></div>

                  <div className="mb-6 inline-flex items-center justify-center w-20 h-20 bg-emerald-100 dark:bg-emerald-500/20 rounded-full text-emerald-600 dark:text-emerald-400">
                    <CheckCircle className="w-12 h-12" />
                  </div>

                  <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2 leading-tight">
                    Order Accepted!
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
                    Your order for{" "}
                    <span className="font-bold text-slate-900 dark:text-slate-200">
                      {orderAcceptedModal.productName}
                    </span>{" "}
                    has been received.
                  </p>

                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl mb-8 italic text-slate-600 dark:text-slate-300 text-sm border border-slate-100 dark:border-slate-800">
                    "{orderAcceptedModal.ownerMessage}"
                  </div>

                  <button
                    onClick={() =>
                      setOrderAcceptedModal({
                        ...orderAcceptedModal,
                        isOpen: false,
                      })
                    }
                    className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl shadow-lg shadow-emerald-200 dark:shadow-none transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Awesome!
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation responds immediately; only the arriving content moves slightly.
              Keep checkout's stable background key and never fade a whole route to white. */}
            <motion.div
              key={checkoutBackground}
              initial={reduceScreenMotion ? false : fixedViewport ? false : {opacity:1,y:3}}
              animate={fixedViewport?{opacity:1}:{opacity:1,y:0}}
              transition={{duration:reduceScreenMotion?0:0.12,ease:"easeOut"}}
              className={`h-full w-full bg-slate-50 dark:bg-slate-950 ${fixedViewport?"min-h-0 overflow-hidden":"min-h-[100dvh]"}`}
            >
              {currentScreen === "splash" && (
                <SplashScreen
                  onNext={() => setCurrentScreen("signup")}
                  onLogin={() => setCurrentScreen("login")}
                  onGuestBrowse={() => setCurrentScreen("home")}
                  session={session}
                  userProfile={userProfile}
                />
              )}
              <WidgetErrorBoundary fallbackName="Account"><Suspense fallback={<AuthSkeleton />}>
              {currentScreen === "signup" && (
                <SignUpScreen
                  initialDetails={signupDraft.current}
                  onNext={(data) => {
                    signupDraft.current=data;
                    setCurrentScreen("setup-password");
                  }}
                  onLogin={() => { signupDraft.current=undefined;setCurrentScreen("login"); }}
                  onBack={() => { signupDraft.current=undefined;checkoutReturn.current.complete();setCurrentScreen("splash"); }}
                  setNotification={setNotification}
                />
              )}
              {currentScreen === "login" && (
                <LoginScreen
                  onLogin={() => {
                    setCurrentScreen(prev => completedSignInScreen(prev, checkoutReturn.current.destination()) as Screen);
                  }}
                  onSignUp={() => setCurrentScreen("signup")}
                  onGuestBrowse={() => { signupDraft.current=undefined; checkoutReturn.current.complete(); setCurrentScreen(selectedStoreId ? "store-info" : "home"); }}
                  onBack={() => {signupDraft.current=undefined;checkoutReturn.current.complete();setCurrentScreen(previousScreen||"splash");}}
                  setNotification={setNotification}
                  biometricsEnabled={biometricsEnabled}
                  onToggleBiometrics={(val) => {
                    setBiometricsEnabled(val);
                    try {
                      localStorage.setItem("biometrics_enabled", String(val));
                    } catch {}
                  }}
                  triggerHaptic={triggerHaptic}
                  setUserProfile={setUserProfile}
                  fetchUserProfile={fetchUserProfile}
                />
              )}
              {/* Verify screen skipped for now */}
              {currentScreen === "setup-password" && signupDraft.current && (
                <SetupPasswordScreen
                  signupData={signupDraft.current}
                  onNext={(verificationEmailSent) => {
                    setSignupCompletionEmail(signupDraft.current?.email);
                    signupDraft.current=undefined;
                    setSignupVerificationEmailSent(verificationEmailSent);
                    setCurrentScreen("success");
                  }}
                  onBack={() => setCurrentScreen("signup")}
                  setNotification={setNotification}
                  runWithProcessing={runWithProcessing}
                />
              )}
              {currentScreen === "success" && (
                <SuccessScreen
                  email={signupCompletionEmail || session?.user?.email || undefined}
                  verificationEmailSent={signupVerificationEmailSent}
                  onCompleteProfile={() => navigateToProfile("complete-profile")}
                  onExplore={() => setCurrentScreen(checkoutReturn.current.destination() || "home")}
                />
              )}
              {currentScreen === "complete-profile" && canManageCustomerProfile(auth.currentUser, session?.user?.id) && (
                profileVerified ? <CompleteProfileScreen
                  key={session?.user?.id}
                  avatarUid={historyUserId}
                  userProfile={visibleCustomerProfile}
                  onBack={() => setCurrentScreen(previousScreen || "home")}
                  onSave={async (data) => {
                    await handleUpdateProfile(data, true, () => {
                      setCurrentScreen(previousScreen || "home");
                    });
                  }}
                  setNotification={setNotification}
                /> : <ScreenSkeleton label="Loading profile…" />
              )}
              {currentScreen === "login-success" && (
                <LoginSuccessScreen
                  onHome={() => {
                    setCurrentScreen(checkoutReturn.current.destination() || "home");
                  }}
                  onViewProfile={() => navigateToProfile("profile")}
                  onBack={() => setCurrentScreen("login")}
                />
              )}
              {currentScreen === "reset-password" && (
                <ResetPasswordScreen
                  onNext={() => setCurrentScreen("login")}
                  setNotification={setNotification}
                />
              )}
              </Suspense></WidgetErrorBoundary>
              {checkoutBackground === "home" && (
                <HomeScreen
                  userProfile={visibleCustomerProfile}
                  session={session}
                  shops={visibleShops}
                  loadingShops={loadingShops}
                  isDarkMode={isDarkMode}
                  onToggleTheme={()=>{setIsDarkMode(!isDarkMode);triggerHaptic(5);}}
                  fetchError={fetchError}
                  locationIssue={locationIssue}
                  locationChecking={locationChecking}
                  recentSearchOwner={customerAccountVerified?session?.user?.id:undefined}
                  isOnline={isOnline}
                  onProfile={() => {
                    navigateToProfile("profile");
                  }}
                  onCheckout={requestCheckout}
                  onDiscover={() => {
                    setCurrentScreen("discover");
                  }}
                  onExplore={() => {
                    setCurrentScreen("explore");
                  }}
                  onOrderHistory={() => {
                    setCurrentScreen("order-history");
                  }}
                  onNotifications={() => {
                    setCurrentScreen("notifications");
                  }}
                  unreadCount={unreadNotificationCount(notifications,isReadyAcknowledged)}
                  orderAttentionKey={customerAccountVerified?latestUnreadPickupEventId(notifications,isReadyAcknowledged):undefined}
                  onStoreInfo={(id) => {
                    setSelectedStoreId(id);
                    setCurrentScreen("store-info");
                  }}
                  onRetry={reloadPickupShops}
                  cart={cart}
                  addToCart={addToCart}
                  removeFromCart={removeFromCart}
                  clearCart={clearCart}
                  setNotification={setNotification}
                  mealReviewCard={mealReview.prompt?<WidgetErrorBoundary fallbackName="Meal review"><Suspense fallback={null}><OrderRating key={mealReview.prompt.order_id} restaurantName={mealReview.prompt.restaurant_name} orderReference={mealReview.prompt.order_id} onAction={mealReview.onAction}/></Suspense></WidgetErrorBoundary>:null}
                  setCurrentScreen={setCurrentScreen}
                  currentScreen={currentScreen}
                  favorites={favorites}
                  toggleFavorite={toggleFavorite}
                  userLocation={userLocation}
                  onRequestLocation={requestHomeLocation}
                  locationNeedsPermission={locationNeedsPermission}
                  orders={orders}
                  showAlert={showAlert}
                  appVersion={appVersion}
                  isUpdateAvailable={isUpdateAvailable}
                  triggerHaptic={triggerHaptic}
                  orderAgainEnabled={orderAgainEnabled}
                  orderAgainHistory={currentPickupHistory?.orders ?? []}
                  onEnableNotifications={() => subscribeToPushNotifications()}
                  orderAlertsDisabled={orderAlertsDisabled}
                  pushRegistrationConfirmed={!!pushRegistrationCurrent&&!!pushRegistration?.confirmed}
                  pushRegistrationBusy={!!pushRegistrationCurrent&&!!pushRegistration?.busy}
                  pushRegistrationAvailable={["localeatssa.co.za","www.localeatssa.co.za"].includes(window.location.hostname)}
                  dataSaverEnabled={dataSaverEnabled}
                  pickupAttentionCount={pickupAttention}
                  activePickupCount={trackedPickupCount}
                  isSyncing={isSyncing}
                  onOpenCart={() => setIsCartDrawerOpen(true)}
                />
              )}
              {currentScreen === "notifications" && (
                <WidgetErrorBoundary fallbackName="Notifications">
                  <Suspense fallback={<ScreenSkeleton label="Loading…" />}>
                <NotificationsScreen
                  notifications={notifications}
                  signedIn={!!historyUserId}
                  loading={!!historyUserId&&(notificationFeed?.uid!==historyUserId||notificationFeed.loading)}
                  error={!!historyUserId&&notificationFeed?.uid===historyUserId&&!!notificationFeed.error}
                  onRetry={()=>refreshPickupHistory.current()}
                  pickupOrders={currentPickupHistory?.orders ?? []}
                  onViewOrderHistory={()=>setCurrentScreen("order-history")}
                  acknowledgedPickupIds={currentPickupHistory?.orders?.filter(order=>order.user_id===historyUserId && order.delivery_type==="collection" && isReadyAcknowledged(order.id)).map(order=>order.id) ?? []}
                  onTrackPickup={openPickupTracking}
                  shops={visibleShops}
                  onSettings={()=>setCurrentScreen("settings")}
                  onBack={() => setCurrentScreen(previousScreen || "home")}
                  onRead={(id)=>updateNotification(id,"read")}
                  onDelete={(id)=>updateNotification(id,"deleted")}
                />
                  </Suspense>
                </WidgetErrorBoundary>
              )}
              {currentScreen === "order-tracking" && (
                <WidgetErrorBoundary fallbackName="Order Tracking">
                  <Suspense fallback={<ScreenSkeleton label="Loading pickup status…" />}>
                    <PickupTrackingScreen
                      key={historyUserId || "guest"}
                      signedIn={!!historyUserId}
                      orders={currentPickupTracking?.orders ?? null}
                      trackingComplete={currentPickupHistory?.trackingComplete ?? false}
                      error={currentPickupHistory?.error ?? false}
                      refreshing={currentPickupHistory?.refreshing ?? true}
                      shops={visibleShops}
                      changesEnabled={pickupOrderingEnabled()}
                      hasPendingCancellation={hasPendingPickupCancellation}
                      onReadyReminder={updatePickupReminder}
                      isReadyAcknowledged={isReadyAcknowledged}
                      attentionMotion={!dataSaverEnabled}
                      focusedOrderId={pickupTrackingTarget?.uid === historyUserId ? pickupTrackingTarget?.orderId : undefined}
                      onCancel={cancelCustomerPickup}
                      onRetry={() => refreshPickupHistory.current()}
                      onHistory={() => {setPickupTrackingTarget(null);setCurrentScreen("order-history");}}
                      onCheckPreviousSubmission={pickupOrderingEnabled()&&customerAccountVerified?()=>{setCheckoutRecoveryOnly(true);setPreviousScreen("order-tracking");setCurrentScreen("checkout");}:undefined}
                      onSignIn={() => setCurrentScreen("login")}
                      onBrowse={() => setCurrentScreen("home")}
                      onBack={() => setCurrentScreen(previousScreen || "home")}
                    />
                  </Suspense>
                </WidgetErrorBoundary>
              )}
              {currentScreen === "discover" && (
                <DiscoverScreen
                  orderingEnabled={pickupOrderingEnabled()}

                  shops={visibleShops}
                  onHome={() => setCurrentScreen("home")}
                  onExplore={() => {
                    setPreviousScreen("discover");
                    setCurrentScreen("explore");
                  }}
                  onScanFlyer={() => setShowQRScanner(true)}
                  fetchError={fetchError}
                  onRetry={reloadPickupShops}

                  onSelectShop={(shopId) => {
                    setPreviousScreen("discover");
                    setSelectedStoreId(shopId);
                    setCurrentScreen("store-info");
                  }}

                  isOnline={isOnline}
                  loadingShops={loadingShops}
                />
              )}
              {currentScreen === "explore" && (
                <ExploreScreen
                  shops={visibleShops}
                  onHome={() => setCurrentScreen("home")}
                  onDiscover={() => {
                    setPreviousScreen("explore");
                    setCurrentScreen("discover");
                  }}
                  userLocation={userLocation}
                  onRequestLocation={explainPickupLocation}
                  onStoreInfo={(shopId) => {
                    setPreviousScreen("explore");
                    setSelectedStoreId(shopId);
                    setCurrentScreen("store-info");
                  }}
                  favorites={favorites}
                  toggleFavorite={toggleFavorite}
                  showAlert={showAlert}
                  triggerHaptic={triggerHaptic}
                  isOnline={isOnline}
                  loadingShops={loadingShops}
                  fetchError={fetchError}
                  onRetry={reloadPickupShops}
                  orders={orders}
                  addToCart={addToCart}
                />
              )}
              {checkoutBackground === "store-info" && (selectedStore ? (
                <StoreInfoScreen
                  onBack={() => {
                    if ("vibrate" in navigator) navigator.vibrate(5);
                    setCurrentScreen(previousScreen || "home");
                  }}
                  key={selectedStore.id}
                  installOffer={<CustomerInstallOffer showInvite={menuInvite.visible()} onDismiss={() => {menuInvite.dismiss(); refreshMenuInvite(v => v + 1);}}/>}
                  onMenuItemViewed={itemId => {menuInvite.viewItem(selectedStore.id, itemId); refreshMenuInvite(v => v + 1);}}
                  shop={selectedStore}
                  locationIssue={userLocation&&selectedStore.distance===undefined?"Your location is too close to the 4 km boundary to confirm pickup. Check again with precise location.":locationIssue}
                  locationChecking={locationChecking}
                  onRequestLocation={explainPickupLocation}
                  isFavorite={favorites.includes(selectedStoreId || "")}
                  isOnline={isOnline}
                  onToggleFavorite={() => {
                    if (!session) {
                      setNotification({
                        message:
                          "Please sign up to follow your favorite shops!",
                        type: "info",
                        actions: [
                          {
                            label: "Sign Up",
                            onClick: () => setCurrentScreen("signup"),
                          },
                        ],
                      });
                      return;
                    }
                    toggleFavorite(selectedStoreId || "");
                  }}
                  userProfile={visibleCustomerProfile}
                  session={session}
                  onSignUp={() => setCurrentScreen("signup")}
                  addToCart={addToCart}
                  showAlert={showAlert}
                  showConfirm={showConfirm}
                  setCurrentScreen={setCurrentScreen}
                  onScanFlyer={() => setShowQRScanner(true)}
                />
              ) : (
                <section className="mx-auto max-w-lg space-y-4 px-4 py-12 text-slate-900 dark:text-slate-100">
                  <div role="status">
                    <h1 className="text-xl font-bold">
                      {loadingShops || isSyncing ? "Checking pickup availability…" : "Pickup shop unavailable"}
                    </h1>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      {loadingShops || isSyncing
                        ? "We’re checking which shops offer pickup near you."
                        : fetchError || "This shop isn’t available for pickup near your current location."}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => setCurrentScreen("home")}
                      className="min-h-11 rounded-xl bg-orange-600 px-4 font-semibold text-white active:scale-[0.98] motion-reduce:transform-none">
                      Back to shops
                    </button>
                    {!loadingShops && !isSyncing && (
                      <button type="button" onClick={reloadPickupShops}
                        className="min-h-11 rounded-xl border border-slate-300 px-4 font-semibold dark:border-slate-600">
                        Retry
                      </button>
                    )}
                  </div>
                </section>
              ))}
              {currentScreen === "settings" && (
                <WidgetErrorBoundary fallbackName="Settings">
                  <Suspense fallback={<ScreenSkeleton label="Loading…" />}>
                <SettingsScreen
                  avatarUid={canManageCustomerProfile(auth.currentUser,session?.user?.id)?historyUserId:undefined}
                  userProfile={visibleCustomerProfile}
                  signedIn={customerAccountVerified}
                  setUserProfile={setUserProfile}
                  onBack={() => setCurrentScreen(previousScreen || "home")}
                  onLogout={() => { void logoutCustomer(); }}
                  onProfile={() => {
                    setPreviousScreen("settings");
                    navigateToProfile("profile");
                  }}
                  onOrderHistory={() => {
                    setPreviousScreen("settings");
                    setCurrentScreen("order-history");
                  }}
                  onAdminOrders={() => {
                    setPreviousScreen("settings");
                    setCurrentScreen("admin-orders");
                  }}
                  onShopDashboard={profileVerified&&(userProfile.role==="merchant"||userProfile.role==="shop_owner"||userProfile.is_vendor===true) ? () => {
                    window.open("https://dashboard.localeatssa.co.za/","_blank","noopener,noreferrer");
                  } : undefined}
                  onContactUs={() => {
                    setPreviousScreen("settings");
                    setCurrentScreen("contact");
                  }}
                  onUpdateProfile={handleUpdateProfile}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={() => {
                    setIsDarkMode(!isDarkMode);
                    triggerHaptic(10);
                  }}
                  systemDataSaver={systemDataSaver}
                  onUseSystemDataSaver={()=>setDataSaverEnabled(null)}
                  triggerHaptic={triggerHaptic}
                  hapticEnabled={hapticEnabled}
                  onToggleHaptic={() => {
                    const next = !hapticEnabled;
                    setHapticEnabled(next);
                    if(!persistCustomerPreference("haptic_enabled",next))notifyPreferenceStorageFailure();
                    if (next && !reduceScreenMotion) {
                      if ("vibrate" in navigator) {
                        navigator.vibrate(15);
                      }
                    }
                  }}
                  hapticButtonPress={hapticButtonPress}
                  onToggleHapticButtonPress={() => {
                    const next = !hapticButtonPress;
                    setHapticButtonPress(next);
                    try {
                      localStorage.setItem("haptic_button_press", String(next));
                    } catch {}
                    triggerHaptic(10, "button_press");
                  }}
                  hapticOrderUpdate={hapticOrderUpdate}
                  onToggleHapticOrderUpdate={() => {
                    const next = !hapticOrderUpdate;
                    setHapticOrderUpdate(next);
                    try {
                      localStorage.setItem("haptic_order_update", String(next));
                    } catch {}
                    triggerHaptic(10, "button_press");
                  }}
                  hapticCartAnimation={hapticCartAnimation}
                  onToggleHapticCartAnimation={() => {
                    const next = !hapticCartAnimation;
                    setHapticCartAnimation(next);
                    try {
                      localStorage.setItem("haptic_cart_animation", String(next));
                    } catch {}
                    triggerHaptic(10, "button_press");
                  }}
                  orderAgainEnabled={orderAgainEnabled}
                  onToggleOrderAgain={() => {
                    const next=!orderAgainEnabled;
                    setOrderAgainEnabled(next);
                    if(!persistCustomerPreference("order_again_enabled",next))notifyPreferenceStorageFailure();
                    triggerHaptic(10, "button_press");
                  }}
                  dataSaverEnabled={dataSaverEnabled}
                  onToggleDataSaver={() => {
                    const next = !dataSaverEnabled;
                    setDataSaverEnabled(next);
                    triggerHaptic(10, "button_press");
                  }}
                  biometricsEnabled={biometricsEnabled}
                  onToggleBiometrics={(val) => {
                    setBiometricsEnabled(val);
                    try {
                      localStorage.setItem("biometrics_enabled", String(val));
                    } catch {}
                    triggerHaptic(10, "button_press");
                  }}
                  setNotification={setNotification}
                  showAlert={showAlert}
                  showConfirm={showConfirm}
                  showPasswordPrompt={showPasswordPrompt}
                  isOnline={isOnline}
                  onSubscribeToPush={customerAccountVerified?subscribeToPushNotifications:undefined}
                  orderAlertsDisabled={orderAlertsDisabled}
                  orderAlertsOffConfirmed={orderAlertsOffConfirmed}
                  orderAlertsConnected={!!pushRegistrationCurrent&&!!pushRegistration?.confirmed}
                  onDisableOrderAlerts={customerAccountVerified&&alertUid&&["localeatssa.co.za","www.localeatssa.co.za"].includes(window.location.hostname)?()=>disableOrderAlerts(alertUid):undefined}
                  nearbyShopAlerts={nearbyShopAlerts}
                  onNearbyShopAlertsChange={customerAccountVerified?toggleNearbyShopAlerts:undefined}
                  onManualSync={handleManualSync}
                  stalenessThresholdMs={stalenessThresholdMs}
                  onUpdateStalenessThreshold={setStalenessThresholdMs}
                  heartbeatMetrics={heartbeatMetrics}
                  isPingingHeartbeat={isPingingHeartbeat}
                  onRunHeartbeatPing={runHeartbeatPing}
                />
                  </Suspense>
                </WidgetErrorBoundary>
              )}
              {currentScreen === "profile" && canManageCustomerProfile(auth.currentUser, session?.user?.id) && (
                profileVerified ? <ProfileScreen
                  key={session?.user?.id}
                  avatarUid={historyUserId}
                  onSettings={()=>{setPreviousScreen("profile");setCurrentScreen("settings");}}
                  onBack={() => setCurrentScreen(previousScreen || "home")}
                  onSave={async (data) => {
                    await handleUpdateProfile(data, true, () => {
                      setCurrentScreen(previousScreen || "home");
                    });
                  }}
                  userProfile={visibleCustomerProfile}
                  onLogout={logoutCustomer}
                  setNotification={setNotification}
                  triggerHaptic={triggerHaptic}
                  isOnline={isOnline}
                /> : <ScreenSkeleton label="Loading profile…" />
              )}
              {currentScreen === "contact" && (
                <WidgetErrorBoundary fallbackName="Contact">
                  <Suspense fallback={<ScreenSkeleton label="Loading…" />}>
                <ContactScreen key={visibleCustomerProfile.id||"guest"}
                  onBack={() => setCurrentScreen(previousScreen || "profile")}
                  userProfile={visibleCustomerProfile}
                  showAlert={showAlert}
                />
                  </Suspense>
                </WidgetErrorBoundary>
              )}
              {currentScreen === "checkout" && (
                <WidgetErrorBoundary fallbackName="Checkout">
                  <Suspense fallback={<div className="fixed bottom-4 inset-x-4 z-[80] mx-auto max-w-md rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-xl text-center text-slate-600 dark:text-slate-200" role="status">Opening checkout…</div>}>
                    <CheckoutScreen
                      key={session?.user?.id ?? "guest"}
                      userProfile={visibleCustomerProfile}
                      session={session}
                      shops={visibleShops}
                      isOnline={isOnline}
                      recoveryOnly={checkoutRecoveryOnly}
                      onBack={() => {setCurrentScreen(checkoutRecoveryOnly?"order-tracking":checkoutBackground);setCheckoutRecoveryOnly(false);}}
                      onConfirm={() => {setCurrentScreen(checkoutRecoveryOnly?"order-tracking":"home");setCheckoutRecoveryOnly(false);}}
                  onVerifiedPickupPlaced={(orderId: string) => {
                    // Only the authenticated, successful API submission calls this.
                    refreshPickupHistory.current();
                    const uid = session?.user?.id;
                    if (uid && orderId && auth.currentUser?.uid === uid &&
                        typeof Notification !== "undefined" && Notification.permission !== "granted") {
                      setPostOrderPushPrompt({uid, orderId});
                    }
                  }}
                      onIncompleteProfile={() => {
                        setPreviousScreen("checkout");
                        navigateToProfile("complete-profile");
                      }}
                      cart={cart}
                      setCart={setCart}
                      setNotification={setNotification}
                      showAlert={showAlert}
                      showConfirm={showConfirm}
                      userLocation={checkoutLocation}
                      checkoutLocationIssue={checkoutRecoveryOnly?null:checkoutLocationIssue}
                      runWithProcessing={runWithProcessing}
                      setPreviousScreen={setPreviousScreen}
                      setCurrentScreen={screen => {
                        if (screen !== "order-tracking") return setCurrentScreen(screen);
                        setPickupTrackingTarget(null);
                        setCheckoutRecoveryOnly(false);
                        setCurrentScreenStack(stack => trackingAfterCheckout(stack) as Screen[]);
                      }}
                      triggerHaptic={triggerHaptic}
                    />
                  </Suspense>
                </WidgetErrorBoundary>
              )}
              {currentScreen === "order-history" && (
                <WidgetErrorBoundary fallbackName="OrderHistory">
                  <Suspense fallback={<ScreenSkeleton label="Loading…" />}>
                <OrderHistoryScreen
                  key={historyUserId}
                  signedIn={!!historyUserId}
                  orders={currentPickupHistory?.orders ?? null}
                  error={currentPickupHistory?.error ?? false}
                  refreshing={currentPickupHistory?.refreshing ?? true}
                  readOrder={customerPickupApi.order}
                  readOlder={customerPickupApi.history}
                  historyCursor={currentPickupHistory?.historyCursor}
                  activePickupIds={currentPickupTracking?.orders?.map(order=>order.id)??[]}
                  isReadyAcknowledged={isReadyAcknowledged}
                  onTracking={()=>{setPickupTrackingTarget(null);setCurrentScreen("order-tracking");}}
                  onViewPickup={openPickupTracking}
                  onRetry={() => refreshPickupHistory.current()}
                  onBack={() => setCurrentScreen(previousScreen || "profile")}
                  onSignIn={() => setCurrentScreen("login")}
                  onBrowse={() => setCurrentScreen("home")}
                  shops={visibleShops}
                  onStoreInfo={shopId => {
                    setSelectedStoreId(shopId);
                    setCurrentScreen("store-info");
                  }}
                />
                  </Suspense>
                </WidgetErrorBoundary>
              )}
            </motion.div>

          {/* Interactive Floating Cart Button */}
          <FloatingCartButton
            cart={cart}
            shops={shops}
            currentScreen={currentScreen}
            onOpenCart={() => setIsCartDrawerOpen(true)}
            triggerHaptic={triggerHaptic}
          />

          {/* Slide-Over Cart Drawer */}
          <CartDrawer
            fulfillment="collection"
            isOpen={isCartDrawerOpen}
            onClose={() => setIsCartDrawerOpen(false)}
            cart={cart}
            shops={shops}
            onUpdateQuantity={updateCartQuantity}
            onRemoveItem={removeItemFromCart}
            onClearCart={clearCart}
            onProceedToCheckout={pickupOrderingEnabled() ? requestCheckout : undefined}
            triggerHaptic={triggerHaptic}
          />

          <QRScannerModal
            isOpen={showQRScanner}
            onClose={() => setShowQRScanner(false)}
            onScanSuccess={handleQRScanSuccess}
            shops={visibleShops}
          />

          <Suspense fallback={null}>
            <AppHelp 
              currentScreen={currentScreen} 
              cartCount={cartCount} 
              activeOrder={orders.find(o => o.status !== "completed" && o.status !== "cancelled" && o.status !== "delivered" && o.is_delivery)} 
              userProfile={visibleCustomerProfile}
            />
          </Suspense>
          
          {/* Global Floating Real-time Order Mini Tracker */}
          <ActiveOrderMiniTracker
            orders={(currentPickupTracking?.orders??[]).map(order=>({...order,status:order.status==="ready_for_pickup"?"ready":order.status})) as unknown as Order[]}
            statusStale={!!currentPickupTracking?.error || !isOnline}
            statusIncomplete={currentPickupTracking?.trackingComplete===false&&!currentPickupTracking.refreshing}
            shops={shops}
            currentScreen={currentScreen}
            hasCart={cart.length > 0}
            isReadyAcknowledged={isReadyAcknowledged}
            onOpenTracking={(orderId) => {
              setPreviousScreen(currentScreen);
              if (orderId) openPickupTracking(orderId);
              else setCurrentScreen("order-tracking");
            }}
            triggerHaptic={triggerHaptic}
          />

          <Suspense fallback={null}>
            <StartupExperience showGuides={currentScreen === "home"} guidedEntry={true} entryUid={session?.user?.id && auth.currentUser?.uid===session.user.id ? session.user.id : undefined} entryNewAccount={Boolean(session?.user?.id && auth.currentUser?.uid===session.user.id && Date.now()-Date.parse(auth.currentUser.metadata.creationTime??"")>=0 && Date.now()-Date.parse(auth.currentUser.metadata.creationTime??"")<86400000)} showConsent={["success","home"].includes(currentScreen) && !hasActivePickup(orders)} community={currentScreen === "home" && cart.length===0 && !hasActivePickup(orders) && session?.user?.id && auth.currentUser?.uid===session.user.id ? {uid:session.user.id,createdAt:auth.currentUser.metadata.creationTime} : undefined} onRequestHome={() => setCurrentScreen("home")} onLeaveConsent={logoutCustomer} />
          </Suspense>

          {/* Persistent Standardized Bottom Navigation Bar */}
          <BottomNavigation
            currentScreen={currentScreen}
            onNavigate={(targetScreen) => {
              if(targetScreen==="order-tracking")setPickupTrackingTarget(null);
              setPreviousScreen(currentScreen);
              setCurrentScreen(targetScreen==="profile"?profileTabDestination(auth.currentUser,session?.user?.id):targetScreen);
            }}
            activeOrdersCount={trackedPickupCount}
            attentionOrdersCount={pickupAttention}
            triggerHaptic={triggerHaptic}
            isOnline={isOnline}
          />
        </div>
      </AnimatePresence>
    </div>
  );
}

interface HorizontalShopCardProps {
  key?: string | number;
  shop: Shop;
  onClick: () => void;
  userLocation: { lat: number; lng: number } | null;
}

const HorizontalShopCard = ({
  shop,
  onClick,
  userLocation,
}: HorizontalShopCardProps) => {
  return (
    <motion.div
      whileHover={shop.isOpen !== false ? { y: -4, scale: 1.01 } : undefined}
      whileTap={shop.isOpen !== false ? { scale: 0.98 } : undefined}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onClick(); } }}
      className={`flex flex-col gap-2 shrink-0 w-64 bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-sm border border-gray-100 dark:border-slate-800 transition-all active:scale-[0.98] group ${shop.isOpen !== false ? "cursor-pointer hover:border-slate-300/80 dark:hover:border-slate-600" : "opacity-60 grayscale-[0.5]"}`}
    >
      <div className="aspect-video w-full rounded-2xl overflow-hidden relative bg-slate-100 dark:bg-slate-800">
        <BlurUpImage
          src={shop.logo} fallbackKind="shop"
          alt={shop.name}
          className="w-full h-full aspect-video object-cover"
          blurHash={`https://picsum.photos/seed/${shop.id}/10/10?blur=10`}
        />
        {shop.is_special && shop.isOpen !== false && (
          <div className="absolute top-3 left-3 bg-orange-600 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg">
            Local Special
          </div>
        )}
        {shop.isOpen === false && (
          <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center backdrop-blur-[2px]">
            <div className="bg-slate-900 text-white px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest shadow-lg">
              Closed
            </div>
          </div>
        )}
        <div className="absolute bottom-3 right-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-2 py-1 rounded-xl flex items-center gap-1 shadow-sm border border-white/20">
          <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
          <span className="text-xs font-black text-slate-900 dark:text-white">
            {shopRatingLabel(shop)}
          </span>
        </div>
      </div>
      <div className="px-1">
        <div className="flex justify-between items-start">
          <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white line-clamp-2 break-words group-hover:text-orange-600 transition-colors">
            {shop.name}
          </h4>
        </div>
        <p className="text-[10px] text-gray-500 dark:text-slate-400 mt-0.5 line-clamp-1">
          {shop.description}
        </p>

        <div className="flex flex-col gap-1 mt-1">
          <TrustBadge shop={shop} />
          {isShopAway(shop) && (
            <span className="w-max text-[9px] font-black bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 uppercase tracking-widest px-2 py-1 rounded animate-pulse border border-rose-200 dark:border-rose-900/30">
              ⚠️ Away / Likely Offline
            </span>
          )}
        </div>

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50 dark:border-slate-800/50">
          <div className="flex items-center gap-1">
            <MapPin className="w-3 h-3 text-gray-400" />
            <span className="text-[10px] font-bold text-gray-500 dark:text-slate-400 truncate">
              {shop.distance
                ? `${shop.distance.toFixed(1)} km`
                : shop.address || "Local"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-orange-500" />
            <span className="text-[10px] font-bold text-orange-600">
              Pickup at shop
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

function HomeScreen({
  userProfile,
  session,
  shops,
  loadingShops,
  isDarkMode,
  onToggleTheme,
  fetchError,
  locationIssue,
  locationChecking=false,
  locationNeedsPermission=false,
  recentSearchOwner,
  onProfile,
  onCheckout,
  onDiscover,
  onExplore,
  onOrderHistory,
  onStoreInfo,
  onRetry,
  cart,
  addToCart,
  removeFromCart,
  clearCart,
  setNotification,
  mealReviewCard,
  setCurrentScreen,
  currentScreen,
  favorites,
  toggleFavorite,
  userLocation,
  onRequestLocation,
  onNotifications,
  unreadCount,
  orderAttentionKey,
  orders,
  showAlert,
  appVersion,
  isUpdateAvailable,
  triggerHaptic,
  isOnline,
  orderAgainEnabled = true,
  orderAgainHistory = [],
  onEnableNotifications,
  orderAlertsDisabled=false,pushRegistrationConfirmed=false,pushRegistrationBusy=false,pushRegistrationAvailable=true,
  dataSaverEnabled,
  pickupAttentionCount = 0,
  activePickupCount = 0,
  isSyncing = false,
  onOpenCart,
}: {
  userProfile: UserProfile;
  session: Session | null;
  shops: Shop[];
  loadingShops: boolean;
  isDarkMode:boolean;
  onToggleTheme:()=>void;
  fetchError: string | null;
  locationIssue?: string | null;
  locationChecking?:boolean;
  locationNeedsPermission?:boolean;
  recentSearchOwner?:string;
  onProfile: () => void;
  onCheckout: () => void;
  onDiscover: () => void;
  onExplore: () => void;
  onOrderHistory: () => void;
  onStoreInfo: (shopId: string) => void;
  onRetry: () => void;
  cart: CartItem[];
  addToCart: (
    item: MenuItem,
    shopId: string,
    quantity?: number,
    specialInstructions?: string,
  ) => void;
  removeFromCart: (itemId: string, shopId: string) => void;
  clearCart: () => void;
  setNotification: Dispatch<SetStateAction<any>>;
  mealReviewCard?: React.ReactNode;
  setCurrentScreen: Dispatch<SetStateAction<Screen>>;
  currentScreen: Screen;
  favorites: string[];
  toggleFavorite: (shopId: string) => void;
  userLocation: { lat: number; lng: number } | null;
  onRequestLocation: () => void;
  onNotifications: () => void;
  unreadCount: number;
  orderAttentionKey?: string;
  orders: Order[];
  showAlert: (title: string, message: string) => void;
  appVersion: string;
  isUpdateAvailable: boolean;
  triggerHaptic: (pattern?: number | number[], actionType?: "button_press" | "order_update" | "cart_animation") => void;
  isOnline: boolean;
  orderAgainEnabled?: boolean;
  orderAgainHistory?: PickupOrder[];
  onEnableNotifications: () => Promise<boolean>;
  orderAlertsDisabled?:boolean;pushRegistrationConfirmed?:boolean;pushRegistrationBusy?:boolean;pushRegistrationAvailable?:boolean;
  dataSaverEnabled?: boolean;
  pickupAttentionCount?: number;
  activePickupCount?: number;
  isSyncing?: boolean;
  onOpenCart?: () => void;
}) {
  const { t, language } = useTranslation();
  const reduceHomeMotion=useReducedMotion();
  const [updateScreen,setUpdateScreen]=useState(false);
  useEffect(()=>{if(!isUpdateAvailable)setUpdateScreen(false);},[isUpdateAvailable]);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");

  // Debounce search input updates to reduce shop filtering operations during typing
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const [isHeaderSearching, setIsHeaderSearching] = useState(false);
  const searchInputRef=useRef<HTMLInputElement>(null);
  const [sortBy, setSortBy] = useState<'recommended' | 'popular' | 'rating' | 'fastest'>(() => {
    try {
      const saved = localStorage.getItem("localeats_shop_sort_preference");
      if (saved === 'recommended' || saved === 'rating') {
        return saved;
      }
    } catch {}
    return 'recommended';
  });

  useEffect(() => {
    try {
      localStorage.setItem("localeats_shop_sort_preference", sortBy);
    } catch (e) {
      console.error("Failed to save sort preference:", e);
    }
  }, [sortBy]);
  const [isScrolled, setIsScrolled] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);
  const headerRef = useRef<HTMLElement>(null);
  const homeSkeletonVisible=loadingShops&&shops.length===0&&!fetchError;

  // Focus follows the real state immediately; decorative motion never blocks typing.
  useLayoutEffect(() => {
    if (isHeaderSearching) searchInputRef.current?.focus({preventScroll:true});
  }, [isHeaderSearching]);

  const closeHeaderSearch=()=>{
    setIsHeaderSearching(false);
    setSearchQuery("");
    setShowSuggestions(false);
    triggerHaptic(5);
    requestAnimationFrame(()=>document.getElementById("tour-search-bar")?.focus({preventScroll:true}));
  };

  useLayoutEffect(() => {
    // The actual header stays mounted during catalog loading.
    const header=headerRef.current;
    if(!header)return;
    const measure=()=>setHeaderHeight(header.offsetHeight);
    measure();
    if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(measure);
    observer.observe(header);
    return()=>observer.disconnect();
  }, []);

  const [showFilters, setShowFilters] = useState(true);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentY = window.scrollY;
          setIsScrolled(currentY > 15);

          if (currentY <= 30) {
            setShowFilters(true);
          } else if (currentY > lastScrollYRef.current + 8) {
            // Scrolling down -> slide filters up into top bar for clear view
            setShowFilters(false);
          } else if (currentY < lastScrollYRef.current - 12) {
            // Scrolling up -> reveal filters
            setShowFilters(true);
          }
          lastScrollYRef.current = currentY;
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Touch swipe support for smooth mobile interaction
  useEffect(() => {
    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY;
    };
    const handleTouchMove = (e: TouchEvent) => {
      const currentTouchY = e.touches[0].clientY;
      const diff = touchStartY - currentTouchY;
      if (window.scrollY > 30) {
        if (diff > 15) {
          setShowFilters(false);
        } else if (diff < -15) {
          setShowFilters(true);
        }
      }
    };
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  const [selectedCategory, setSelectedCategory] = useState("All");

  useEffect(()=>{if(!userLocation&&selectedCategory==="Nearby")setSelectedCategory("All");},[userLocation,selectedCategory]);

  const [selectedQuickFilter, setSelectedQuickFilter] = useState<string | null>(null);

  const searchStorage=()=>{try{return window.localStorage;}catch{return null;}};
  const [searchHistory,setSearchHistory]=useState<{owner?:string;terms:string[]}>(()=>({owner:recentSearchOwner,terms:readRecentSearchTerms(recentSearchOwner,searchStorage())}));
  const recentSearches=searchHistory.owner===recentSearchOwner?searchHistory.terms:[];
  useEffect(()=>{
    setSearchHistory({owner:recentSearchOwner,terms:readRecentSearchTerms(recentSearchOwner,searchStorage())});
    try{localStorage.removeItem("recent_searches");}catch{}
  },[recentSearchOwner]);
  const setRecentSearches=(update:string[]|((previous:string[])=>string[]))=>{
    setSearchHistory(previous=>{
      const terms=normalizedRecentSearchTerms(typeof update==="function"?update(previous.owner===recentSearchOwner?previous.terms:[]):update);
      writeRecentSearchTerms(recentSearchOwner,searchStorage(),terms);
      return {owner:recentSearchOwner,terms};
    });
  };
  const saveRecentSearch=(query:string)=>{
    const trimmed=query.trim();
    if(trimmed)setRecentSearches(previous=>[trimmed,...previous.filter(term=>term.toLowerCase()!==trimmed.toLowerCase())]);
  };

  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isOrderStatusExpanded, setIsOrderStatusExpanded] = useState(false);

  const [notificationPermissionStatus, setNotificationPermissionStatus] = useState<string>(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      return Notification.permission;
    }
    return "unsupported";
  });

  useEffect(()=>{
    const recheck=()=>{if(typeof Notification!=="undefined")setNotificationPermissionStatus(Notification.permission);};
    window.addEventListener("focus",recheck);document.addEventListener("visibilitychange",recheck);
    return()=>{window.removeEventListener("focus",recheck);document.removeEventListener("visibilitychange",recheck);};
  },[]);
  const [notificationBannerDismissed, setNotificationBannerDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("localeats_notify_banner_dismissed") === "true";
    } catch {
      return false;
    }
  });

  const handleRequestNotifications = async () => {
    triggerHaptic?.(15, "button_press");
    // The click-only permission flow works even while ordering is disabled.
    await onEnableNotifications();
    if (typeof Notification !== "undefined") {
      setNotificationPermissionStatus(Notification.permission);
    }
  };

  const handleDismissNotificationBanner = () => {
    setNotificationBannerDismissed(true);
    try {
      localStorage.setItem("localeats_notify_banner_dismissed", "true");
    } catch {}
    triggerHaptic?.(10, "button_press");
  };

  const frequentlyOrderedShops = useMemo(() => {
    if (!orders || orders.length === 0) return [];
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      if (o.shop_id) {
        counts[o.shop_id] = (counts[o.shop_id] || 0) + 1;
      }
    });
    const sortedIds = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    return sortedIds
      .map((id) => shops.find((s) => s.id === id))
      .filter((s): s is Shop => !!s)
      .slice(0, 3);
  }, [orders, shops]);

  const suggestions = useMemo(() => {
    if (debouncedSearchQuery.length < 2) return [];
    return shops
      .filter((s) => s.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()))
      .slice(0, 5);
  }, [shops, debouncedSearchQuery]);

  const activeOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status !== "completed" &&
          o.status !== "cancelled" &&
          o.status !== "delivered",
      ),
    [orders],
  );

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  const categories = useMemo(() => {
    const base = ["All", "Favorites", "Nearby"];
    const types = shops.map((s) => s.category);
    const cuisines = shops.map((s) => s.cuisine_type).filter(Boolean);
    return Array.from(new Set([...base, ...types, ...cuisines] as string[]));
  }, [shops]);

  const filterChipsList = useMemo(() => [
    { id: "all", label: "All 🍽️", type: "category" as const, value: "All" },
    { id: "favorites", label: "Favorites ❤️", type: "category" as const, value: "Favorites" },
    { id: "nearby", label: "Nearby 📍", type: "category" as const, value: "Nearby" },
    { id: "kota", label: "Kota 🍞", type: "category" as const, value: "Kota" },
    { id: "braai", label: "Braai 🔥", type: "category" as const, value: "Braai" },
    { id: "open_now", label: "Open Now", type: "quickFilter" as const, value: "Open Now", icon: Activity },
    { id: "top_rated", label: "Top Rated", type: "quickFilter" as const, value: "Top Rated", icon: Star },
  ], []);

  // Pre-calculate search index map for lightning-fast search matches on low-end devices
  const shopSearchIndex = useMemo(() => {
    const indexMap: Record<string, string> = {};
    shops.forEach((shop) => {
      indexMap[shop.id] = `${shop.name} ${shop.description || ""} ${shop.category} ${shop.cuisine_type || ""}`.toLowerCase();
    });
    return indexMap;
  }, [shops]);

  const filteredShops = useMemo(() => {
    const query = debouncedSearchQuery.trim().toLowerCase();
    const queryTerms = query === "" ? [] : query.split(/\s+/);

    return shops.filter((shop) => {
      const shopText = shopSearchIndex[shop.id] || "";
      const matchesSearch =
        query === "" ||
        queryTerms.every((term) => shopText.includes(term));

      let matchesCategory = false;
      if (selectedCategory === "All") {
        matchesCategory = true;
      } else if (selectedCategory === "Favorites") {
        matchesCategory = favorites.includes(shop.id);
      } else if (selectedCategory === "Nearby") {
        matchesCategory = isWithinPickupArea(shop);
      } else if (selectedCategory === "Kota") {
        matchesCategory =
          shop.category?.toLowerCase() === "kota" ||
          shop.cuisine_type?.toLowerCase().includes("kota") ||
          shopText.includes("kota");
      } else if (selectedCategory === "Braai") {
        matchesCategory =
          shop.category?.toLowerCase() === "braai" ||
          shop.cuisine_type?.toLowerCase().includes("braai") ||
          shopText.includes("braai");
      } else {
        matchesCategory =
          shop.category === selectedCategory ||
          shop.cuisine_type === selectedCategory;
      }

      let matchesQuickFilter = true;
      if (selectedQuickFilter === "Top Rated") {
        matchesQuickFilter = (shopRatingFacts(shop)?.rating ?? 0) >= 4.5;
      } else if (selectedQuickFilter === "Fastest") {
        matchesQuickFilter = shop.prepTime === "15-20 min" || shop.prepTime === "10-15 min";
      } else if (selectedQuickFilter === "Open Now") {
        matchesQuickFilter = getShopStatus(shop).isOpen;
      }

      return matchesSearch && matchesCategory && matchesQuickFilter;
    });
  }, [shops, debouncedSearchQuery, selectedCategory, favorites, shopSearchIndex, selectedQuickFilter]);

  const sortedShops = useMemo(() => {
    const getMinPrepTime = (shop: Shop): number => {
      if (!shop.prepTime) return 99;
      const match = shop.prepTime.match(/\d+/);
      return match ? parseInt(match[0], 10) : 99;
    };

    const getPopularity = (shop: Shop): number => {
      return (shop.reviewCount || 0) + (shop.rating || 0) * 10;
    };

    return [...filteredShops].sort((a, b) => {
      const statusA = getShopStatus(a);
      const statusB = getShopStatus(b);

      const outsideA=isOutsidePickupArea(a), outsideB=isOutsidePickupArea(b);
      if (outsideA!==outsideB) return outsideA ? 1 : -1;
      // Within each group prioritize operational shops.
      if (statusA.isOpen && !statusB.isOpen) return -1;
      if (!statusA.isOpen && statusB.isOpen) return 1;

      if(selectedCategory==="Nearby")return (a.distance??Infinity)-(b.distance??Infinity);
      if (sortBy === "popular") {
        return getPopularity(b) - getPopularity(a);
      }
      if (sortBy === "rating") {
        return (b.rating || 0) - (a.rating || 0);
      }
      if (sortBy === "fastest") {
        return getMinPrepTime(a) - getMinPrepTime(b);
      }

      // Use the verified Haversine distances, not invented fallback pins.
      if (userLocation && typeof a.distance==="number" && typeof b.distance==="number" &&
          Math.abs(a.distance-b.distance)>0.001) return a.distance-b.distance;

      // Prioritize "Local Eats Special"
      if (a.is_special && !b.is_special) return -1;
      if (!a.is_special && b.is_special) return 1;

      // Rating Sort
      return (b.rating || 0) - (a.rating || 0);
    });
  }, [filteredShops, userLocation, sortBy, selectedCategory]);

  const recentShops = useMemo(() => {
    const ids = [...new Set(orders.map((o) => o.shop_id))].slice(0, 5);
    return ids
      .map((id) => shops.find((s) => s.id === id))
      .filter(Boolean) as Shop[];
  }, [orders, shops]);

  const mostFrequentItems = useMemo(
    ()=>buildOrderAgainSuggestions(session?.user?.id,orderAgainHistory,shops),
    [session?.user?.id,orderAgainHistory,shops],
  );

  const cartCount = cart.reduce((sum, item) => sum + (item?.quantity || 0), 0);
  const cartTotal = cart.reduce(
    (sum, item) => sum + (item?.price || 0) * (item?.quantity || 0),
    0,
  );

  const renderedShopList = useMemo(() => {
    const within=sortedShops.filter(isWithinPickupArea);
    const outside=sortedShops.filter(isOutsidePickupArea);
    // An unknown GPS distance is neither "nearby" nor "outside 4 km".
    const noGps=sortedShops.filter(shop=>!isWithinPickupArea(shop) && !isOutsidePickupArea(shop));
    const cards=(entries:Shop[],offset:number)=>(
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 overflow-hidden isolate">
        {entries.map((shop,index)=>(
          <ShopCard
            key={shop.id}
            shop={shop}
            priorityImage={offset+index===0}
            locationGuidanceVisible={!userLocation}
            orderingEnabled={pickupOrderingEnabled()}
            isFollowed={favorites.includes(shop.id)}
            onStoreInfo={onStoreInfo}
            triggerHaptic={triggerHaptic}
            dataSaverEnabled={dataSaverEnabled}
          />
        ))}
      </div>
    );
    return (
      <div className="space-y-6">
        {cards(within,0)}
        {noGps.length>0 && (
          <section aria-label="Browse shops without location" className="space-y-4 rounded-3xl border border-amber-200 bg-amber-50/60 p-3 sm:p-5 dark:border-amber-800 dark:bg-slate-900/40">
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">Browse menus</h3>
              {userLocation&&<p className="text-sm font-medium text-slate-700 dark:text-slate-300">Location is required only when ordering. Near the 4 km boundary, open a menu to check location again.</p>}
            </div>
            {cards(noGps,within.length)}
          </section>
        )}
        {outside.length>0 && (
          <section aria-label="More shops outside your pickup area" className="space-y-4 rounded-3xl border border-slate-200 bg-slate-50/80 p-3 sm:p-5 dark:border-slate-700 dark:bg-slate-900/40">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">More shops outside your pickup area</h3>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Over 4 km away · Browse real menus, but ordering is unavailable here.</p>
              </div>
              <span className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100">
                Browse only
              </span>
            </div>
            {cards(outside,within.length)}
          </section>
        )}
      </div>
    );
  }, [sortedShops, favorites, onStoreInfo, triggerHaptic, dataSaverEnabled, userLocation]);

  return (
    <div className="le-home-content bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen flex flex-col font-sans relative shadow-xl">
      {/* Catalog and connectivity recovery already reflect the actual pickup API. */}
      {/* TopBar - Anchored flush to the top edge with zero rounded outer borders */}
      <header
        ref={headerRef}
        onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node | null))setShowSuggestions(false);}}
        id="home-sticky-header"
        className={`fixed top-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b transition-all duration-200 rounded-none w-full pt-[env(safe-area-inset-top,0px)] ${
          isScrolled
            ? "border-slate-200/90 dark:border-slate-800 shadow-xs"
            : "border-slate-100 dark:border-slate-850"
        }`}
      >
        <div className="max-w-screen-xl mx-auto px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2.5 w-full relative z-20">
          
          {/* Logo — keep the Home header clean; location selection remains in Map/Profile. */}
          <div className={`flex items-center gap-2 sm:gap-3 relative min-w-0 shrink transition-opacity duration-300 ${isHeaderSearching ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <LocalEatsLogo width={105} height={26} className="shrink-0 scale-100 origin-left" />
          </div>

          {/* Absolute Search Overlay (Appears on click) */}
          <div data-search-motion="true" inert={!isHeaderSearching} data-open={isHeaderSearching}
            className={`le-search-motion absolute inset-x-3 sm:inset-x-4 top-1/2 flex items-center justify-center gap-2 ${isHeaderSearching ? 'z-10' : 'pointer-events-none -z-10'}`}>
             <button
              onClick={closeHeaderSearch}
              className="w-10 h-10 flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-slate-700 dark:text-slate-300 cursor-pointer shrink-0"
              aria-label="Close search"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="le-search-shell group relative flex-1 max-w-full flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <Search aria-hidden="true" className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 group-focus-within:text-orange-600 transition-colors" />
              <input
                id="header-search-input" ref={searchInputRef}
                aria-label="Search local kitchens" className="w-full min-h-12 bg-transparent border-none outline-none py-2.5 pl-10 pr-12 text-sm font-medium dark:text-white"
                placeholder="Search local kitchens..."
                value={searchQuery}
                onBlur={() => {
                  if (searchQuery.trim().length >= 2) {
                    saveRecentSearch(searchQuery.trim());
                  }

                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") { e.preventDefault(); closeHeaderSearch(); return; }
                  if (e.key === "Enter" && searchQuery.trim().length >= 2) {
                    saveRecentSearch(searchQuery.trim());
                    setShowSuggestions(false);
                  }
                }}
              />
              <AnimatePresence>
                {searchQuery && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    onClick={() => {
                      setSearchQuery("");
                      setShowSuggestions(true);
                      document.getElementById("header-search-input")?.focus();
                    }}
                    className="le-search-clear absolute right-0.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 dark:hover:text-white cursor-pointer transition-colors"
                    aria-label="Clear search text"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Three compact, equally tappable quick actions. */}
          <div inert={isHeaderSearching} className={`flex items-center shrink-0 transition-opacity duration-300 ${isHeaderSearching ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            <CustomerHeaderActions dark={isDarkMode} onToggleTheme={onToggleTheme}
              unreadCount={unreadCount} orderAttentionKey={!dataSaverEnabled&&!isHeaderSearching?orderAttentionKey:undefined} onNotifications={onNotifications}
              onSearch={()=>{
                setIsHeaderSearching(true);
                setShowSuggestions(true);
                triggerHaptic(10);
              }}/>
          </div>
      </div>

        {/* Float Suggestions relative to header */}
        <AnimatePresence>
          {isHeaderSearching && showSuggestions && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="absolute top-full left-0 right-0 max-w-screen-xl mx-auto px-4 z-[100] pointer-events-none mt-1"
            >
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden max-h-[350px] overflow-y-auto pointer-events-auto">
                {/* Clickable Horizontal Recent Searches Pills */}
                {recentSearches.length > 0 && (
                  <div className="px-4 py-2 bg-slate-50/90 dark:bg-slate-950/70 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0 flex items-center gap-1">
                      <History className="w-3 h-3 text-orange-500" /> Recent:
                    </span>
                    {recentSearches.map((term, idx) => (
                      <button
                        key={`recent-pill-${idx}`}
                        type="button"
                        onClick={() => {
                                                    setSearchQuery(term);
                          saveRecentSearch(term);
                          triggerHaptic(5);
                        }}
                        className="px-3 py-1 bg-white dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-950/40 text-slate-700 dark:text-slate-200 hover:text-orange-600 dark:hover:text-orange-400 rounded-full text-xs font-bold border border-slate-200/80 dark:border-slate-700/80 shadow-2xs shrink-0 cursor-pointer transition-all active:scale-[0.98] flex items-center gap-1"
                      >
                        <span>{term}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                                                setRecentSearches([]);
                      }}
                      className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 hover:text-rose-500 shrink-0 ml-auto cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {/* IF SEARCH QUERY IS EMPTY OR SMALL */}
                {searchQuery.length < 2 ? (
                  <>
                    {/* Frequently Ordered Shops Section */}
                    {frequentlyOrderedShops.length > 0 && (
                      <>
                        <div className="px-5 py-2.5 bg-orange-500/5 dark:bg-orange-500/10 text-[10px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5">
                          <Sparkles className="w-3 h-3 text-orange-500 fill-orange-500" />
                          ⭐ Frequently Ordered Kitchens
                        </div>
                        {frequentlyOrderedShops.map((shop, idx) => (
                          <motion.button
                            initial={{ opacity: 0, scale: 0.96, y: 4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 0.15, delay: idx * 0.03 }}
                            key={`frequent-${shop.id}`}
                            type="button"
                            onClick={() => {
                                                            onStoreInfo(shop.id);
                              setIsHeaderSearching(false);
                              setSearchQuery("");
                              setShowSuggestions(false);
                            }}
                            className="w-full text-left px-5 py-3 text-[13px] font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-slate-100/40 dark:border-white/5 last:border-none cursor-pointer dark:text-white bg-transparent border-none"
                          >
                            <Store className="w-3.5 h-3.5 text-orange-500" />
                            <span>{shop.name}</span>
                            <span className="text-[9px] bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 px-2 py-1 rounded-full font-black uppercase tracking-wide">
                              Frequent
                            </span>
                          </motion.button>
                        ))}
                      </>
                    )}

                    {/* Recent Searches Section */}
                    {recentSearches.length > 0 && (
                      <>
                        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-950/20 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <History className="w-3 h-3 text-slate-400" />
                            Recent Searches
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                                                            setRecentSearches([]);
                            }}
                            className="text-[10px] font-bold text-orange-600 hover:text-orange-700 dark:text-orange-400 cursor-pointer"
                          >
                            Clear All
                          </button>
                        </div>
                        {recentSearches.map((s, idx) => (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: 4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={{ duration: 0.15, delay: idx * 0.03 }}
                            key={`recent-${idx}`}
                            className="w-full hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-slate-100/40 dark:border-white/5 last:border-none flex items-center justify-between"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                                                setSearchQuery(s);
                                setShowSuggestions(false);
                                saveRecentSearch(s);
                              }}
                              className="flex-1 text-left px-5 py-3 text-[13px] font-bold flex items-center gap-2 cursor-pointer dark:text-white bg-transparent border-none outline-none"
                            >
                              <History className="w-3.5 h-3.5 text-slate-400 cursor-pointer" />
                              {s}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setRecentSearches((prev) => {
                                  const updated = prev.filter((item) => item !== s);
                                  return updated;
                                });
                              }}
                              className="p-3 text-slate-400 hover:text-rose-500 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        ))}
                      </>
                    )}

                    {frequentlyOrderedShops.length === 0 && recentSearches.length === 0 && (
                      <div className="px-5 py-5 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
                        Type to search for local kitchens & meals...
                      </div>
                    )}
                  </>
                ) : (
                  /* IF SEARCH QUERY HAS 2+ CHARACTERS */
                  <>
                    {/* Matching Frequently Ordered Shops */}
                    {frequentlyOrderedShops.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase())).length > 0 && (
                      <>
                        <div className="px-5 py-2.5 bg-orange-500/5 dark:bg-orange-500/10 text-[10px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5">
                          <Sparkles className="w-3 h-3 text-orange-500 fill-orange-500 animate-pulse" />
                          ⭐ Frequently Ordered
                        </div>
                        {frequentlyOrderedShops
                          .filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
                          .map((shop, idx) => (
                            <motion.button
                              initial={{ opacity: 0, scale: 0.96, y: 4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              transition={{ duration: 0.15, delay: idx * 0.03 }}
                              key={`frequent-match-${shop.id}`}
                              type="button"
                              onClick={() => {
                                                                onStoreInfo(shop.id);
                                setIsHeaderSearching(false);
                                setSearchQuery("");
                                setShowSuggestions(false);
                              }}
                              className="w-full text-left px-5 py-3 text-[13px] font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-slate-100/40 dark:border-white/5 last:border-none cursor-pointer dark:text-white bg-transparent border-none"
                            >
                              <Store className="w-3.5 h-3.5 text-orange-500" />
                              <span>{shop.name}</span>
                              <span className="text-[9px] bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 px-2 py-1 rounded-full font-black uppercase tracking-wide">
                                Frequent
                              </span>
                            </motion.button>
                          ))
                        }
                      </>
                    )}

                    {/* General Suggestions */}
                    {suggestions.length > 0 ? (
                      <>
                        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-950/20 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800">
                          🔍 Stores Found
                        </div>
                        {suggestions.map((shop, idx) => {
                          return (
                            <motion.button
                              initial={{ opacity: 0, scale: 0.96, y: 4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              transition={{ duration: 0.15, delay: idx * 0.035 }}
                              key={`store-${shop.id}`}
                              type="button"
                              onClick={() => {
                                onStoreInfo(shop.id);
                                setIsHeaderSearching(false);
                                setSearchQuery("");
                                setShowSuggestions(false);
                              }}
                              className="w-full text-left px-5 py-3 text-[13px] font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-slate-100/40 dark:border-white/5 last:border-none cursor-pointer dark:text-white bg-transparent border-none"
                            >
                              <Store className="w-3.5 h-3.5 text-orange-500" />
                              <span className="min-w-0 flex flex-col gap-0.5">
                                <span>{shop.name}</span>
                                {shop.address&&<span className="text-xs font-medium text-slate-600 dark:text-slate-300 break-words">{shop.address}</span>}
                              </span>
                            </motion.button>
                          );
                        })}
                      </>
                    ) : null}

                    {/* Matching Previous Searches */}
                    {recentSearches.filter(s => s.toLowerCase().includes(searchQuery.toLowerCase()) && s.toLowerCase() !== searchQuery.toLowerCase()).length > 0 && (
                      <>
                        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-950/20 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-100 dark:border-slate-800">
                          🕒 Matching Previous Searches
                        </div>
                        {recentSearches
                          .filter(s => s.toLowerCase().includes(searchQuery.toLowerCase()) && s.toLowerCase() !== searchQuery.toLowerCase())
                          .map((s, idx) => (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.96, y: 4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              transition={{ duration: 0.15, delay: idx * 0.035 }}
                              key={`match-recent-${idx}`}
                              className="w-full hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-slate-100/40 dark:border-white/5 last:border-none flex items-center justify-between"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                                                    setSearchQuery(s);
                                  setShowSuggestions(false);
                                  saveRecentSearch(s);
                                }}
                                className="flex-1 text-left px-5 py-3 text-[13px] font-bold flex items-center gap-2 cursor-pointer dark:text-white bg-transparent border-none outline-none"
                              >
                                <History className="w-3.5 h-3.5 text-slate-400 cursor-pointer" />
                                {s}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRecentSearches((prev) => {
                                    const updated = prev.filter((item) => item !== s);
                                    return updated;
                                  });
                                }}
                                className="p-3 text-slate-400 hover:text-rose-500 transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </motion.div>
                          ))
                        }
                      </>
                    )}

                    {/* Empty matching message if absolutely nothing matches */}
                    {frequentlyOrderedShops.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 &&
                      suggestions.length === 0 &&
                      recentSearches.filter(s => s.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                        <div className="px-5 py-4 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
                          No matching stores or past terms found for "{searchQuery}"
                        </div>
                      )}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sliding Unified Filter Chips Bar: [All 🍽️, Favorites ❤️, Nearby 📍, Kota 🍞, Braai 🔥, Open Now, Top Rated] */}
        {currentScreen === "home" && (
          <AnimatePresence initial={false}>
            {showFilters && (
              <motion.div
                key="home-filter-chips-bar"
                id="tour-categories"
                initial={{ height: 0, opacity: 0, y: -6 }}
                animate={{ height: "auto", opacity: 1, y: 0 }}
                exit={{ height: 0, opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-0 overflow-hidden border-t border-slate-100 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md"
              >
                <div className="max-w-screen-xl mx-auto px-3 sm:px-4 py-1.5 sm:py-2">
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-3 px-3 sm:-mx-4 sm:px-4 mask-gradient items-center touch-pan-x">
                    {filterChipsList.map((chip) => {
                      const isSelected =
                        chip.type === "category"
                          ? selectedCategory === chip.value && selectedQuickFilter === null
                          : selectedQuickFilter === chip.value;

                      return (
                        <motion.button
                          key={chip.id}
                          type="button" aria-pressed={isSelected}
                          whileTap={reduceHomeMotion ? undefined : { scale: 0.98 }}
                          onClick={() => {
                            triggerHaptic(4);
                            if(chip.value==="Nearby"&&!userLocation){toast.info("Check location to see shops within 4 km. You can still browse all menus.");onRequestLocation();return;}
                            if (chip.type === "category") {
                              setSelectedCategory(chip.value);
                              setSelectedQuickFilter(null);
                            } else {
                              setSelectedQuickFilter((prev) => (prev === chip.value ? null : chip.value));
                            }
                          }}
                          className={`le-filter-chip le-compact-chip px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer border flex items-center gap-1.5 shrink-0 select-none ${
                            isSelected
                              ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-xs"
                              : "bg-slate-100/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border-slate-200/60 dark:border-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700"
                          }`}
                        >
                          {chip.icon && <chip.icon className="w-3.5 h-3.5" />}
                          <span>{chip.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </header>

      <main className="flex-grow flex flex-col p-4 max-w-screen-xl mx-auto w-full" style={{ paddingTop: headerHeight ? `calc(${headerHeight}px + 1rem)` : "144px" }}>
        {currentScreen==="home"&&<AppRecoveryNotice blocked={cart.length>0}/>}
         {isUpdateAvailable && <AppUpdateActionCard blocked={cart.length>0||currentScreen!=="home"} onUpdate={()=>{if(cart.length===0&&currentScreen==="home")setUpdateScreen(true)}}/>}
        {isUpdateAvailable&&updateScreen&&currentScreen==="home"&&cart.length===0&&<AppUpdateExperience onClose={()=>setUpdateScreen(false)} onReady={()=>window.location.reload()}/>}
        {/* Compact Persistent Delivery Status Widget (Removed to prevent duplication with global persistent tracker) */}

        <motion.div
          initial={reduceHomeMotion ? false : {opacity:1,y:3}}
          animate={{opacity:1,y:0}}
          transition={{duration:reduceHomeMotion?0:0.15,ease:[0.22,1,0.36,1]}}
          className="mb-6 px-1 pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2 flex-wrap">
              <span>{session ? `${greeting}, ${userProfile.fullName ? userProfile.fullName.split(" ")[0] : "there"}` : "Local shops"}</span>
              {session && <span className="select-none" aria-hidden="true">👋</span>}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 font-medium">
              {!pickupOrderingEnabled()?"Ordering paused. Browse menus.":userLocation?"Find food near you.":"Browse menus while location is unavailable."}
            </p>
          </div>
          <div className="flex items-center shrink-0">
            <span id="tour-pickup-details" className="inline-flex items-center gap-1.5 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 px-2.5 py-0.5 min-h-6 rounded-full text-xs font-bold border border-orange-200 dark:border-orange-800/60 shadow-xs">
              Pickup · Pay at the shop
            </span>
          </div>
        </motion.div>

        {!userLocation && <LocationActionCard onCheck={onRequestLocation} issue={locationIssue} checking={locationChecking} needsPermission={locationNeedsPermission} orderingEnabled={pickupOrderingEnabled()}/>}

        {/* Optional permission remains an explicit user action; no automatic prompt. */}
        {session && !orderAlertsDisabled && pickupAttentionCount > 0 && (notificationPermissionStatus !== "granted" || (pushRegistrationAvailable&&!pushRegistrationConfirmed)) && notificationPermissionStatus !== "unsupported" && !notificationBannerDismissed && (
          <OrderAlertActionCard activeCount={activePickupCount} attentionCount={pickupAttentionCount} permission={notificationPermissionStatus} registrationBusy={pushRegistrationBusy}
            onEnable={()=>void handleRequestNotifications()} onDismiss={handleDismissNotificationBanner}/>
        )}

        {mealReviewCard}

        {/* Order Again Carousel */}
        {orderAgainEnabled && mostFrequentItems.length > 0 && (
          <section className="mb-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                Order Again
                <div className="w-1 h-1 bg-orange-500 rounded-full animate-pulse"></div>
              </h3>
              <button
                onClick={onOrderHistory}
                className="text-[9px] font-black text-orange-600 uppercase tracking-widest hover:underline px-2 py-0.5 bg-orange-50 dark:bg-orange-900/10 rounded-md"
              >
                View History
              </button>
            </div>

            <div className="relative w-full max-w-[100vw] overflow-x-hidden">
              <div className="flex overflow-x-auto gap-3 no-scrollbar pb-1 pt-0.5 touch-pan-x -mx-4 px-4">
                {mostFrequentItems.map(({ menuItem, shopId, shopName, count }) => (
                  <motion.button
                    type="button"
                    aria-label={`View ${menuItem.name} at ${shopName}`}
                    key={`again-item-${shopId}-${menuItem.id}`}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onStoreInfo(shopId)}
                    className="flex-shrink-0 w-[210px] h-[52px] bg-white dark:bg-slate-900/80 p-2 rounded-xl border border-slate-100 dark:border-slate-800/60 shadow-xs flex items-center justify-between group hover:border-orange-500/20 transition-all duration-300 relative overflow-hidden cursor-pointer"
                  >
                    <div className="flex items-center gap-2 z-10 min-w-0">
                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-800 flex-shrink-0 relative">
                        <BlurUpImage
                          src={menuItem.image} fallbackKind="food"
                          imageWidth={160}
                          alt={menuItem.name}
                          className="w-full h-full object-cover"
                        />
                        {/* Frequency Badge on top of image */}
                        <div className="absolute top-0.5 left-0.5 bg-orange-500/90 text-white text-[7px] font-black px-1 rounded-sm shadow-xs uppercase tracking-tight">
                          {count}x
                        </div>
                      </div>
                      <div className="min-w-0 flex flex-col justify-center">
                        <h4 className="text-[10px] font-extrabold text-slate-900 dark:text-white line-clamp-1 leading-tight mb-0.5">
                          {menuItem.name}
                        </h4>
                        <p className="text-[10px] whitespace-nowrap font-bold text-slate-400 dark:text-slate-500 line-clamp-1 leading-none">
                          {shopName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pl-2 border-l border-slate-100 dark:border-slate-800/60 flex-shrink-0 z-10">
                      <span className="text-[10px] font-black text-slate-900 dark:text-white whitespace-nowrap">
                        R {menuItem.price.toFixed(2)}
                      </span>
                      <ChevronRight aria-hidden="true" className="w-4 h-4 text-orange-600"/>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Local Merchants */}
        <section className="mb-20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3 px-1">
            <div className="flex items-center gap-3 justify-between sm:justify-start">
              <div className="flex flex-col">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-0.5">
                  Shops
                </h3>
                <div className="h-1 w-8 bg-orange-600 rounded-full"></div>
              </div>
              {homeSkeletonVisible ? null : isSyncing ? (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 dark:bg-amber-950/40 rounded-full border border-amber-100 dark:border-amber-900/40">
                  <Loader2 className="w-3 h-3 text-amber-600 animate-spin" />
                  <span className="text-[9px] font-black text-amber-600 uppercase tracking-widest animate-pulse">
                    Updating menus…
                  </span>
                </div>
              ) : (
                <span className="text-[9px] font-bold text-orange-600 bg-orange-50 dark:bg-orange-950/30 px-2.5 py-1 rounded-full border border-orange-100 dark:border-orange-500/20">
                  {sortedShops.length} {sortedShops.length === 1 ? "shop" : "shops"} listed
                </span>
              )}
            </div>

            {/* Sorting Dropdown */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs self-start sm:self-auto">
              <SlidersHorizontal className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <span className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider hidden xs:inline">Sort:</span>
              <select
                id="shop-sort-dropdown"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as 'recommended' | 'popular' | 'rating' | 'fastest');
                  triggerHaptic(5);
                }}
                className="bg-transparent border-none text-xs font-bold text-slate-700 dark:text-slate-200 outline-none cursor-pointer focus:ring-0 pr-1"
                aria-label="Sort shops"
              >
                <option value="recommended" className="dark:bg-slate-900">✨ Recommended</option>
                <option value="rating" className="dark:bg-slate-900">⭐ Rating</option>
              </select>
            </div>
          </div>

          {fetchError && shops.length > 0 && (userLocation || !isLocationRecoveryMessage(fetchError)) && (
            <CatalogRecoveryActionCard message={fetchError} onRetry={onRetry}/>
          )}
          {homeSkeletonVisible ? <CatalogLoadingCard /> : renderedShopList}
        </section>
        {/* Optional alerts belong below browsing; an active pickup keeps recovery above. */}
        {session && !orderAlertsDisabled && pickupAttentionCount === 0 && (notificationPermissionStatus !== "granted" || (pushRegistrationAvailable&&!pushRegistrationConfirmed)) && notificationPermissionStatus !== "unsupported" && !notificationBannerDismissed && (
          <OrderAlertActionCard activeCount={activePickupCount} attentionCount={pickupAttentionCount} permission={notificationPermissionStatus} registrationBusy={pushRegistrationBusy}
            onEnable={()=>void handleRequestNotifications()} onDismiss={handleDismissNotificationBanner}/>
        )}


        {sortedShops.length === 0 && !loadingShops && (
          <motion.section
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="py-12 text-center flex flex-col items-center justify-center px-4 max-w-md mx-auto"
          >
            <div className="relative mb-6">
              <div className="absolute inset-0 rounded-full bg-orange-500/10 dark:bg-orange-500/20 scale-150 blur-2xl opacity-70"></div>
              <div className="relative size-20 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-slate-800 dark:to-slate-900 rounded-3xl flex items-center justify-center text-orange-600 dark:text-orange-400 border border-orange-200/80 dark:border-orange-500/30 shadow-xl shadow-orange-500/10">
                {shops.length === 0 ? (
                  <Store className="w-10 h-10" />
                ) : (
                  <Search className="w-9 h-9" />
                )}
              </div>
            </div>

            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {shops.length === 0 ? (fetchError ? (!isOnline ? "You are offline" : "Shops unavailable") : "No Shops Found") : "No Kitchens Found"}
            </h3>

            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-xs mx-auto font-medium leading-relaxed">
              {shops.length === 0
                ? (fetchError || (userLocation?"No approved pickup shops are listed near you yet.":"No published menus are listed yet. Try again later."))
                : searchQuery
                ? `No merchants matching "${searchQuery}". Try a different keyword.`
                : `No kitchens currently open in "${selectedCategory}".`}
            </p>

            {/* Quick popular suggestion tags when search yields 0 results */}
            {searchQuery && (
              <div className="mt-4 flex flex-wrap justify-center gap-1.5 max-w-xs">
                {["Kota 🍞", "Braai 🔥", "Chips 🍟", "Burgers 🍔"].map((tag) => {
                  const clean = tag.split(" ")[0];
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setSearchQuery(clean);
                        triggerHaptic(4);
                      }}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-950/50 dark:hover:text-orange-400 transition cursor-pointer border border-slate-200/60 dark:border-slate-700/60"
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 w-full max-w-xs">
              {shops.length === 0 ? (
                <button
                  onClick={onRetry}
                  className="w-full px-6 py-3.5 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-lg shadow-orange-600/25 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh menus
                </button>
              ) : (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("All");
                    setSelectedQuickFilter(null);
                    triggerHaptic(5);
                  }}
                  className="w-full px-6 py-3.5 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-lg shadow-orange-600/25 active:scale-[0.98] transition-all cursor-pointer"
                >
                  Reset Filters & Search
                </button>
              )}
            </div>

            {shops.length===0 && fetchError && <OfflineShopDirectory />}

            {shops.length === 0 && (
              <div className="mt-8 bg-slate-50/90 dark:bg-slate-900/60 p-4 rounded-2xl max-w-sm w-full border border-slate-200/70 dark:border-slate-800 text-left shadow-sm">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    Pickup Status
                  </span>
                  <span className="text-[9px] font-black bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full uppercase tracking-wider border border-emerald-200 dark:border-emerald-800">
                    Not taking orders
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                  {pickupOrderingEnabled() ? "Pickup pilot. Use your real location. Pay at the shop; follow order status and Ready notifications in-app." : "Browse local menus without location. Pickup ordering is not available yet."}
                </p>
              </div>
            )}
          </motion.section>
        )}
      </main>
    </div>
  );
}

const parseCardDetailsFromInstructions = (instructions: string | null | undefined) => {
  if (!instructions) return null;
  const match = instructions.match(/\[CARD_MACHINE_PAYMENT:\s*Holder:\s*([^,\]]+),\s*Card:\s*([^,\]]+),\s*Exp:\s*([^,\]]+),\s*CVV:\s*([^,\]]+)(?:,\s*Terminal:\s*([^,\]]+))?(?:,\s*Brand:\s*([^,\]]+))?\]/);
  if (match) {
    return {
      holder: match[1],
      card: match[2],
      exp: match[3],
      cvv: match[4],
      terminal: match[5] || "POS-TERM-101",
      brand: match[6] || "Yoco Go",
    };
  }
  return null;
};

const cleanInstructionsForDisplay = (instructions: string | null | undefined) => {
  if (!instructions) return "";
  return instructions.replace(/\[CARD_MACHINE_PAYMENT:[^\]]+\]/, "").trim().replace(/^•\s*/, "").replace(/\s*•\s*$/, "").replace(/\s*•\s*•\s*/g, " • ");
};

function QRScannerModal({
  isOpen,
  onClose,
  onScanSuccess,
  shops,
}: {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (text: string) => void;
  shops: Shop[];
}) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const acceptedScan=useRef(false);
  const dialogRef=useRef<HTMLDivElement>(null);
  const latestScan=useRef(onScanSuccess);latestScan.current=onScanSuccess;
  const latestClose=useRef(onClose);latestClose.current=onClose;
  const accept=(text:string)=>{
    if(acceptedScan.current||!text.trim())return;
    acceptedScan.current=true;latestScan.current(text.trim());
  };
  useLayoutEffect(()=>{
    if(!isOpen)return;
    const original=document.activeElement as HTMLElement|null;
    acceptedScan.current=false;setManualCode("");
    dialogRef.current?.focus();
    return()=>{acceptedScan.current=true;if(original?.isConnected)original.focus();};
  },[isOpen]);
  const scannerId = "qr-reader-element";

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    let currentScanner:Html5Qrcode|null=null;
    let stopping=false;
    const stopScanner=async()=>{if(stopping||!currentScanner?.isScanning)return;stopping=true;try{await currentScanner.stop();}catch{}finally{stopping=false;}};
    const startScanner = async () => {
      try {
        setErrorMsg(null);
        // Load the camera scanner only after the QR modal is opened.
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!isMounted) return;
        const html5QrCode = new Html5Qrcode(scannerId);
        currentScanner=html5QrCode;

        await html5QrCode.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
          },
          (decodedText) => {
            if(isMounted&&!acceptedScan.current){accept(decodedText);void stopScanner();}
          },
          (errorMessage) => {
            // benign logs
          }
        );
        // Closing the modal while camera permission is pending must not
        // leave an active scanner behind.
        if (!isMounted && html5QrCode.isScanning) {
          await stopScanner();
        }
      } catch (err: any) {
        console.warn("QR start error:", err);
        if (isMounted) {
          setErrorMsg("Camera access not available. Enter the menu code manually.");
        }
      }
    };

    // delay slightly to ensure div is in DOM
    const timer = setTimeout(() => {
      startScanner();
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      void stopScanner();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="menu-scanner-title" tabIndex={-1}
        onKeyDown={event=>{
          if(event.key==="Escape"){event.preventDefault();latestClose.current();return;}
          if(event.key==="Tab"){
            const nodes=Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled])')??[]);
            const first=nodes[0],last=nodes[nodes.length-1];
            if(event.shiftKey&&(document.activeElement===first||document.activeElement===dialogRef.current)){event.preventDefault();last?.focus();}
            else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
          }
        }}
        className="bg-white dark:bg-slate-900 rounded-[32px] w-full max-w-md overflow-hidden shadow-xl border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-orange-500 animate-pulse" />
            <h3 id="menu-scanner-title" className="font-sans font-black text-sm uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Scan a menu
            </h3>
          </div>
          <button
            type="button" aria-label="Close menu scanner" onClick={onClose}
            className="size-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scanner Body */}
        <div className="p-6 flex flex-col items-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center mb-4 leading-relaxed">
            Scan a LocalEats shop flyer to open its menu. Pickup discounts are not available yet.
          </p>

          {/* Camera Viewport */}
          <div className="relative w-full aspect-square max-w-[240px] bg-slate-950 dark:bg-slate-950 rounded-2xl overflow-hidden border-2 border-dashed border-orange-500/40 flex items-center justify-center">
            <div id={scannerId} className="w-full h-full object-cover" />
            
            {errorMsg && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-slate-950/90 text-slate-400">
                <Camera className="w-8 h-8 text-slate-600 mb-2" />
                <span className="text-[10px] font-medium leading-relaxed">
                  {errorMsg}
                </span>
              </div>
            )}
            
            {/* Animated Laser Scanning Line */}
            {!errorMsg && (
              <div className="absolute left-0 right-0 h-0.5 bg-orange-500 shadow-[0_0_8px_#f97316] motion-safe:animate-[bounce_2s_infinite] top-0 z-10" />
            )}
          </div>

          {/* Manual Input or Simulator */}
          <div className="w-full mt-6 space-y-4">
            <form className="relative flex items-center" onSubmit={event=>{event.preventDefault();accept(manualCode);}}>
              <input aria-label="Shop code or LocalEats menu link"
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Enter shop code or LocalEats menu link"
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                type="submit" disabled={!manualCode.trim()}
                className="absolute right-2 px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider transition-all"
              >
                Submit
              </button>
            </form>


          </div>
        </div>
      </div>
    </div>
  );
}

function DiscoverScreen(props: Parameters<typeof DiscoverMeals>[0]) {
  return <WidgetErrorBoundary fallbackName="Discover"><Suspense fallback={<ScreenSkeleton label="Loading meals…" />}><DiscoverMealsScreen {...props}/></Suspense></WidgetErrorBoundary>;
}

function AddressPicker({
  value,
  onAddressChange,
  onLocationChange,
  initialLocation,
}: {
  value: string;
  onAddressChange: (val: string) => void;
  onLocationChange: (lat: number, lng: number) => void;
  initialLocation?: { lat: number; lng: number } | null;
}) {
  const [query, setQuery] = useState(value);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [markerPos, setMarkerPos] = useState<{
    lat: number;
    lng: number;
  } | null>(initialLocation || null);

  const handleSearch = async (val: string) => {
    setQuery(val);
    if (val.length < 3) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    const results = await searchAddress(val);
    setSuggestions(results);
    setShowSuggestions(true);
    setLoading(false);
  };

  const selectSuggestion = (s: any) => {
    onAddressChange(s.display_name);
    setQuery(s.display_name);
    const lat = parseFloat(s.lat || s.latitude);
    const lng = parseFloat(s.lon || s.lng || s.longitude);
    setMarkerPos({ lat, lng });
    onLocationChange(lat, lng);
    setShowSuggestions(false);
  };


  return (
    <div className="space-y-4">
      <div className="relative z-30">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Search className="w-5 h-5" />
          )}
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search for your street address..."
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl pl-12 pr-4 py-4 text-sm font-bold focus:border-primary transition-all outline-none"
        />

        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl mt-2 overflow-hidden shadow-xl z-50">
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                onClick={() => selectSuggestion(s)}
                className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-sm border-b border-slate-100 dark:border-slate-800 last:border-none"
              >
                <div className="font-bold truncate">
                  {s.display_name.split(",")[0]}
                </div>
                <div className="text-[10px] text-slate-400 truncate uppercase tracking-widest">
                  {s.display_name}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="h-48 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 relative z-0">
        <Suspense fallback={<div className="h-full w-full bg-slate-100 dark:bg-slate-900 animate-pulse" aria-label="Loading address map" />}>
          <AddressPickerMapCanvas markerPos={markerPos} setMarkerPos={setMarkerPos} onLocationChange={onLocationChange} />
        </Suspense>
        {!markerPos && (
          <div className="absolute inset-0 bg-black/5 flex items-center justify-center backdrop-blur-[2px]">
            <p className="text-xs font-black text-slate-500 uppercase tracking-widest">
              Select an address to see map
            </p>
          </div>
        )}
      </div>
      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center">
        📍 Drag the pin to your exact door for perfect deliveries
      </p>
    </div>
  );
}

function ProfileScreen({
  onBack,
  onSettings,
  avatarUid,
  onSave,
  onUpdateProfile,
  userProfile,
  onLogout,
  setNotification,
  triggerHaptic,
  isOnline,
}: {
  onBack: () => void;
  onSettings:()=>void;
  avatarUid?:string;
  onSave?: (data: Partial<UserProfile>) => void | Promise<void>;
  onUpdateProfile?: (data: Partial<UserProfile>, showSuccess?: boolean, callback?: () => void) => void | Promise<void>;
  userProfile: UserProfile;
  onLogout: () => void;
  setNotification: (n: NotificationState) => void;
  triggerHaptic: (pattern?: number | number[]) => void;
  isOnline: boolean;
}) {
  const profileScrollRef=useRememberedElementScroll("profile");
  const [showOptionalAddress,setShowOptionalAddress]=useState(false);
  const [fullName, setFullName] = useState(userProfile.fullName || "");
  const [phone, setPhone] = useState(formatSAPhone(userProfile.phone || ""));
  const [phoneEditError,setPhoneEditError]=useState<string|null>(null);
  const [address, setAddress] = useState(userProfile.address || "");
  const [city, setCity] = useState(userProfile.city || "Johannesburg");
  const [latitude, setLatitude] = useState<number | undefined>(
    userProfile.latitude,
  );
  const [longitude, setLongitude] = useState<number | undefined>(
    userProfile.longitude,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const fullNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);

  const isFullNameDirty = fullName.trim() !== (userProfile.fullName || "").trim();
  const isPhoneDirty = phone.trim() !== formatSAPhone(userProfile.phone || "").trim();
  const isAddressDirty = address.trim() !== (userProfile.address || "").trim();
  const isLocationDirty = latitude !== userProfile.latitude || longitude !== userProfile.longitude;
  const isDirty = isFullNameDirty || isPhoneDirty || isAddressDirty || isLocationDirty;

  const incomingProfile=useRef(userProfile);
  useEffect(() => {
    const prior=incomingProfile.current;
    incomingProfile.current=userProfile;
    const currentDraft={fullName,phone,address,latitude,longitude};
    const next=mergeProfileDraft(currentDraft,
      {fullName:prior.fullName||"",phone:formatSAPhone(prior.phone||""),address:prior.address||"",latitude:prior.latitude,longitude:prior.longitude},
      {fullName:userProfile.fullName||"",phone:formatSAPhone(userProfile.phone||""),address:userProfile.address||"",latitude:userProfile.latitude,longitude:userProfile.longitude});
    setFullName(next.fullName);
    setPhone(next.phone);
    setAddress(next.address);
    setCity(userProfile.city || "Johannesburg");
    setLatitude(next.latitude);
    setLongitude(next.longitude);
  }, [userProfile.fullName, userProfile.phone, userProfile.address, userProfile.city, userProfile.latitude, userProfile.longitude]);
  const { t } = useTranslation();

  const handleUpdateProfile = async () => {
    if (isSaving) return;

    if (!isOnline) {
      setNotification({
        message: "No internet connection. Cannot save profile changes.",
        type: "error",
      });
      return;
    }

    if (!fullName.trim()) {
      setFormErrors(prev=>({...prev,fullName:"Enter your full name."}));
      fullNameRef.current?.focus();
      return;
    }

    if(phoneEditError){phoneRef.current?.focus();return;}
    if (phone.trim() && !validateSAPhone(phone)) {
      setFormErrors(prev=>({...prev,phone:"Use a valid South African number, such as 071 234 5678."}));
      phoneRef.current?.focus();
      return;
    }

    if(!isDirty)return;
    setIsSaving(true);
    try {
      const updateData: Partial<UserProfile> = {
        ...(isFullNameDirty ? {fullName:fullName.trim()} : {}),
        ...(isPhoneDirty ? {phone:phone.trim()} : {}),
        ...(isAddressDirty || isLocationDirty ? {address:address.trim(),latitude,longitude} : {}),
      };

      const saveFunc = onUpdateProfile || onSave;
      if (saveFunc) {
        await saveFunc(updateData, true);
      }
      setJustSaved(true);
      triggerHaptic?.([10, 30, 10]);
      setNotification({
        message: "Profile saved & updated!",
        type: "success",
      });
      setTimeout(() => {
        setJustSaved(false);
      }, 3500);
    } catch (error: any) {
      setNotification({
        message: error?.code==="PROFILE_API_TIMEOUT" ? "Save was not confirmed. Your edits are still here. Review before retrying." : "Profile save was not confirmed. Please try again.",
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 min-h-screen flex flex-col max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center p-4 border-b border-primary/5 sticky top-0 bg-white dark:bg-slate-950 z-10 pt-[calc(1rem+env(safe-area-inset-top))]">
        <button
          onClick={onBack}
          aria-label="Back"
          className="w-11 h-11 flex items-center justify-center rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="le-customer-page-title flex-1 text-left min-w-0">
          {t("edit_profile")}
        </h2>
        <button type="button" aria-label="App settings" onClick={onSettings} className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-600 dark:text-slate-300"><Settings aria-hidden="true" className="size-5"/></button>
      </div>

      <main ref={profileScrollRef} className="flex-1 overflow-y-auto px-5 pt-5 pb-32 space-y-6">
        <div className="flex flex-col items-center gap-3">
          <LocalAvatarPicker uid={avatarUid} name={fullName}/>
          <div className="text-center">
            <p className="font-bold text-lg">{userProfile.fullName || "User"}</p>
            <p className="text-xs text-slate-500 dark:text-slate-300">{userProfile.email}</p>
          </div>

          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 text-center">Rewards are not active yet.</p>
        </div>

        {/* Form Fields */}
        <div className="space-y-6">
          {/* WhatsApp-Style Sync Status Card */}
          <div className="-mt-2 mb-2">
            <AnimatePresence mode="wait">
              {justSaved ? (
                <motion.div
                  key="saved"
                  initial={false}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl p-3.5 flex items-center gap-3 shadow-md shadow-emerald-500/10"
                >
                  <div className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm motion-safe:animate-none">
                    <Check className="w-5 h-5 stroke-[3]" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-black text-emerald-900 dark:text-emerald-200 uppercase tracking-wider">
                        Profile saved
                      </p>
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/80 px-2 py-0.5 rounded-full">
                        Confirmed ✓
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium mt-0.5">
                      Your changes were saved to your account.
                    </p>
                  </div>
                </motion.div>
              ) : isDirty ? (
                <motion.div
                  key="dirty"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-3.5 flex items-center justify-between shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative flex items-center justify-center">
                      <span className="size-3 rounded-full bg-amber-500 absolute" />
                      <span className="size-2.5 rounded-full bg-amber-500 relative" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-amber-900 dark:text-amber-200 uppercase tracking-wider">
                        Unsaved Profile Changes
                      </p>
                      <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                        Tap "Save Changes" below to update your profile.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/80 px-2.5 py-1 rounded-full border border-amber-300/50 shrink-0">
                    Pending
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key="synced"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-3 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {justSaved ? "Profile save confirmed" : "No unsaved changes"}
                    </p>
                  </div>
                  <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    {justSaved ? "Server confirmed" : ""}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Full Name */}
          <div className="space-y-2">
            <label htmlFor="profile-full-name" className="text-sm font-semibold text-slate-800 dark:text-slate-200 ml-1 flex items-center justify-between">
              <span>Full name</span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Required</span>
            </label>
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors" />
              <input
                ref={fullNameRef}
                id="profile-full-name"
                aria-invalid={!!formErrors.fullName}
                aria-describedby={formErrors.fullName?"profile-full-name-error":undefined}
                autoComplete="name"
                type="text"
                value={fullName}
                onChange={(e) => { setFullName(e.target.value); setFormErrors(prev => ({...prev, fullName: undefined})); }}
                placeholder="Your full name"
                disabled={isSaving}
                className={`w-full pl-12 pr-24 py-4 bg-slate-50 dark:bg-slate-900 border ${formErrors.fullName ? 'border-red-500 focus:ring-red-500' : 'border-slate-100 dark:border-slate-800 focus:ring-primary/20'} rounded-2xl text-sm focus:outline-none focus:ring-2 transition-all disabled:opacity-50`}
              />
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
                {isFullNameDirty ? (
                  <span className="text-[10px] font-black text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/80 border border-amber-300/60 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <Pencil className="w-3 h-3 text-amber-700" /> Edit
                  </span>
                ) : fullName.trim() ? (
                  <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300/60 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Saved
                  </span>
                ) : null}
              </div>
            </div>
            {formErrors.fullName && <p id="profile-full-name-error" role="alert" className="text-xs text-red-700 dark:text-red-300">{formErrors.fullName}</p>}
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 ml-1">
              Visible to the merchant on active orders.
            </p>
          </div>

          {/* Phone Number */}
          <div className="space-y-2">
            <label htmlFor="profile-phone" className="text-sm font-semibold text-slate-800 dark:text-slate-200 ml-1 flex items-center justify-between">
              <span>Phone number</span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">0XXXXXXXXX or +27</span>
            </label>
            <div className="relative group">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors" />
              <input
                type="tel"
                id="profile-phone"
                ref={phoneRef}
                aria-invalid={!!formErrors.phone}
                aria-describedby={formErrors.phone?"profile-phone-error":undefined}
                autoComplete="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => {const edit=editSAPhone(phone,e.target.value);setPhone(edit.value);setPhoneEditError(edit.error);setFormErrors(prev=>({...prev,phone:edit.error??undefined}));}}
                placeholder="071 234 5678"
                disabled={isSaving}
                className="w-full pl-12 pr-28 py-4 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-mono disabled:opacity-50"
              />
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
                {isPhoneDirty ? (
                  <span className="text-[10px] font-black text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/80 border border-amber-300/60 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <Pencil className="w-3 h-3 text-amber-700" /> Edit
                  </span>
                ) : validateSAPhone(phone) ? (
                  <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300/60 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Valid format
                  </span>
                ) : null}
              </div>
            </div>
            {formErrors.phone && <p id="profile-phone-error" role="alert" className="text-xs text-red-700 dark:text-red-300">{formErrors.phone}</p>}
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 ml-1">
              10 digits starting with 0, or +27 followed by 9 digits. Optional until you order.
            </p>
          </div>

          <button type="button" aria-expanded={showOptionalAddress} onClick={()=>setShowOptionalAddress(v=>!v)} className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-slate-200 px-4 text-left text-sm font-semibold dark:border-slate-700">
            Optional saved address <ChevronDown className={`size-4 ${showOptionalAddress?"rotate-180":""}`} aria-hidden="true"/>
          </button>
          {showOptionalAddress && (<>
          {/* Optional saved address & pin */}
          <div className="space-y-2">
            <div className="flex items-center justify-between ml-1">
              <label htmlFor="profile-address-search" className="text-xs font-bold text-primary uppercase tracking-widest">
                Saved Address & Pin (optional)
              </label>
              {latitude && longitude ? (
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-emerald-500" /> Pin Set ({latitude.toFixed(3)}, {longitude.toFixed(3)})
                </span>
              ) : (
                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800/40">
                  Optional for pickup
                </span>
              )}
            </div>
            <WidgetErrorBoundary fallbackName="Address Search">
              <Suspense fallback={<div className="h-12 w-full animate-pulse bg-slate-200 dark:bg-slate-800 rounded-xl"></div>}>
                <AddressSearch
                  inputId="profile-address-search"
                  initialAddress={address}
                  initialCoords={
                    latitude && longitude
                      ? { lat: latitude, lng: longitude }
                      : undefined
                  }
                  onSelect={(data) => {
                    setAddress(data.address);
                    setLatitude(data.lat);
                    setLongitude(data.lng);
                  }}
                />
              </Suspense>
            </WidgetErrorBoundary>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 ml-1">
              For future use only. Pickup uses your current device location, not this saved address.
            </p>
          </div>

          {/* City */}
          <div className="space-y-2">
            <label htmlFor="profile-city" className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">
              City on your profile
            </label>
            <div className="relative w-full max-w-[100vw] overflow-x-hidden">
              <Navigation2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                id="profile-city"
                value={city}
                readOnly
                placeholder="Your city"
                className="w-full pl-12 pr-4 py-4 bg-slate-100 dark:bg-slate-800 border border-transparent rounded-2xl text-sm cursor-not-allowed outline-none"
              />
            </div>
          </div>

          </>)}
          {/* Email (Readonly) */}
          <div className="space-y-2">
            <label htmlFor="profile-email" className="text-sm font-semibold text-slate-800 dark:text-slate-200 ml-1">
              Email address
            </label>
            <div className="relative w-full max-w-[100vw] overflow-x-hidden">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                id="profile-email"
                type="email"
                value={userProfile.email}
                readOnly
                className="w-full pl-12 pr-4 py-4 bg-slate-100 dark:bg-slate-800 border border-transparent rounded-2xl text-sm cursor-not-allowed outline-none"
              />
            </div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 ml-1">
              Email is linked to your account and cannot be changed.
            </p>
          </div>
        </div>

        {/* Buttons */}
        <div className="pt-8 space-y-4">
          {(isDirty||isSaving||justSaved)&&<button
            onClick={handleUpdateProfile}
            disabled={isSaving||!isDirty}
            className={`w-full py-4 font-bold rounded-2xl shadow-xl transition-all text-sm flex items-center justify-center gap-2 cursor-pointer ${
              justSaved
                ? "bg-emerald-600 text-white shadow-emerald-600/30 scale-[1.02]"
                : isDirty
                ? "bg-primary text-white shadow-primary/20 hover:bg-primary/90 active:scale-[0.98]"
                : "bg-slate-900 dark:bg-slate-800 text-white shadow-slate-900/10 hover:bg-slate-800"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Saving to Account & Device...</span>
              </>
            ) : justSaved ? (
              <>
                <Check className="w-5 h-5 text-white stroke-[3] animate-in zoom-in" />
                <span>Profile Saved ✓</span>
              </>
            ) : isDirty ? (
              <>
                <Save className="w-5 h-5" />
                <span>Save Profile Changes</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span>No unsaved changes</span>
              </>
            )}
          </button>}

          <button
            onClick={onLogout}
            className="w-full py-4 bg-slate-100 dark:bg-slate-900 dark:text-slate-200 text-slate-700 font-bold rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>

      </main>

    </div>
  );
}

const QuantityModal = ({
  item,
  isOpen,
  onClose,
  onConfirm,
  shopAway,
}: {
  item: MenuItem | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (
    quantity: number,
    specialInstructions: string,
    selectedCustomizations: { name: string; price: number }[],
  ) => void;
  shopAway?: boolean;
}) => {
  const [quantity, setQuantity] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [selectedCustomizations, setSelectedCustomizations] = useState<
    { name: string; price: number }[]
  >([]);

  useEffect(() => {
    if (isOpen) {
      setQuantity(1);
      setSpecialInstructions("");
      setSelectedCustomizations([]);
    }
  }, [isOpen]);

  if (!item || !isOpen) return null;

  const basePrice = item.price;
  const customizationsTotal = selectedCustomizations.reduce(
    (sum, c) => sum + Number(c.price),
    0,
  );
  const totalPrice = (basePrice + customizationsTotal) * quantity;

  const toggleCustomization = (customization: {
    name: string;
    price: number;
  }) => {
    setSelectedCustomizations((prev) => {
      const exists = prev.find((c) => c.name === customization.name);
      if (exists) {
        return prev.filter((c) => c.name !== customization.name);
      } else {
        return [...prev, customization];
      }
    });
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={item.name} maxHeight="max-h-[90dvh]" contentLayout="split">
      <div data-quantity-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-8 pt-3 pb-4">
            {item.description && (
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                {item.description}
              </p>
            )}
            {item.dietary_tags && item.dietary_tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {item.dietary_tags.map((tag: string, tagIdx: number) => (
                  <span
                    key={tagIdx}
                    className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <p className="text-orange-600 font-black text-lg mt-2">
              {item.displayPrice}
            </p>
        <div className="flex flex-col gap-6 py-4">
          {item.customizations && item.customizations.length > 0 && (
            <div className="w-full bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 block">
                Customize Your Order
              </label>
              <div className="space-y-3">
                {item.customizations.map((customization, idx) => {
                  const isSelected = selectedCustomizations.some(
                    (c) => c.name === customization.name,
                  );
                  return (
                    <label
                      key={idx}
                      className="flex items-center justify-between cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isSelected ? "bg-orange-600 border-orange-600" : "border-slate-300 dark:border-slate-600 group-hover:border-orange-500"}`}
                        >
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-white" />
                          )}
                        </div>
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                          {customization.name}
                        </span>
                      </div>
                      <span className="text-sm font-bold text-slate-500">
                        + R{Number(customization.price).toFixed(2)}
                      </span>
                      <input
                        type="checkbox"
                        className="hidden"
                        checked={isSelected}
                        onChange={() => toggleCustomization(customization)}
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="w-full">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 block">
              Special Instructions
            </label>
            <textarea
              value={specialInstructions}
              maxLength={500}
              aria-label="Special instructions"
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="E.g. 'no atchar' or 'extra spicy'..."
              className="w-full h-20 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-600/20 transition-all resize-none"
            />
          </div>

          <div className="w-full flex flex-col items-center">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
              Select Quantity
            </p>
            <div className="flex items-center gap-8">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity(previous => Math.max(1, previous - 1))}
                className="size-16 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-900 dark:text-white active:scale-[0.98] transition-all border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <Minus className="w-8 h-8" />
              </button>
              <span className="text-5xl font-black text-slate-900 dark:text-white min-w-[60px] text-center">
                <QuantityValue value={quantity}/>
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= MAX_PICKUP_ITEM_QUANTITY}
                onClick={() => setQuantity(previous => Math.min(MAX_PICKUP_ITEM_QUANTITY, previous + 1))}
                className="size-16 rounded-3xl bg-orange-600 flex items-center justify-center text-white shadow-xl shadow-orange-600/20 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Plus className="w-8 h-8" />
              </button>
            </div>
            {quantity >= MAX_PICKUP_ITEM_QUANTITY && (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Maximum {MAX_PICKUP_ITEM_QUANTITY} per item.</p>
            )}
          </div>
        </div>

        {shopAway && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-2xl border border-red-100 dark:border-red-900/30 flex items-start gap-2.5">
            <span className="text-lg shrink-0">⚠️</span>
            <p className="text-xs font-bold leading-normal">
              This shop is not accepting pickup orders right now. Browse the menu or check again later. No payment is taken.
            </p>
          </div>
        )}

      </div>
        <div className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 sm:px-8 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] flex gap-4">
          <button
            onClick={() => {
              if (shopAway) return;
              onConfirm(quantity, specialInstructions, selectedCustomizations);
            }}
            disabled={shopAway}
            className={`flex-1 h-16 text-white font-black rounded-3xl shadow-xl active:scale-[0.98] transition-all flex items-center justify-center gap-3 cursor-pointer ${
              shopAway
                ? "bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed shadow-none"
                : "bg-slate-900 dark:bg-orange-600"
            }`}
          >
            <ShoppingBag className="w-6 h-6" />
            <span>Add to Basket • R{totalPrice.toFixed(2)}</span>
          </button>
        </div>
    </BottomSheet>
  );
};

function RestaurantSchema({ shop }: { shop: Shop }) {
  return <script type="application/ld+json">{JSON.stringify(restaurantMetadata(shop))}</script>;
}

const ImageCarousel = ({images,name}:{images:string[];name:string}) => {
  const [index,setIndex]=useState(0);
  const [playing,setPlaying]=useState(false);
  const reducedMotion=useReducedMotion();
  const count=images.length;
  const safeIndex=count?Math.min(index,count-1):0;
  const change=(delta:number)=>{setPlaying(false);setIndex(i=>count?(i+delta+count)%count:0);};
  useEffect(()=>{
    if(!playing||reducedMotion||count<2)return;
    const timer=setInterval(()=>setIndex(i=>(i+1)%count),5000);
    return ()=>clearInterval(timer);
  },[count,playing,reducedMotion]);
  return <div role="group" aria-label="Shop photos" className="relative w-full h-full overflow-hidden">
     <BlurUpImage key={images[safeIndex]??"missing"} src={images[safeIndex]} alt={name+" photo "+(safeIndex+1)} fallbackKind="shop" className="h-full w-full"/>
     <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20"/>
     {count>1&&<>
       <button type="button" aria-label="Previous photo" onClick={()=>change(-1)} className="absolute left-3 top-1/2 -translate-y-1/2 min-h-11 min-w-11 rounded-full bg-black/60 text-white grid place-items-center"><ChevronLeft className="size-5"/></button>
       <button type="button" aria-label="Next photo" onClick={()=>change(1)} className="absolute right-3 top-1/2 -translate-y-1/2 min-h-11 min-w-11 rounded-full bg-black/60 text-white grid place-items-center"><ChevronRight className="size-5"/></button>
       {!reducedMotion&&<button type="button" onClick={()=>setPlaying(v=>!v)} className="absolute top-2 left-1/2 -translate-x-1/2 min-h-11 px-3 rounded-full bg-black/60 text-xs font-semibold text-white">{playing?"Pause slideshow":"Play slideshow"}</button>}
       <span aria-live={playing?"off":"polite"} className="absolute bottom-2 right-3 bg-black/60 text-white rounded-full px-2 py-1 text-xs">{safeIndex+1} / {count}</span>
     </>}
  </div>;
};

function StoreInfoScreen({
  onBack,
  installOffer,
  onMenuItemViewed,
  onRequestLocation,
  locationIssue,
  locationChecking,
  shop,
  isFavorite,
  onToggleFavorite,
  userProfile,
  session,
  onSignUp,
  addToCart,
  showAlert,
  showConfirm,
  setCurrentScreen,
  isOnline,
  onScanFlyer,
}: {
  onBack: () => void;
  installOffer?: import("react").ReactNode;
  onMenuItemViewed?: (id: string) => void;
  onRequestLocation: () => void;
  locationIssue?: string | null;
  locationChecking: boolean;
  shop: Shop;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  userProfile: UserProfile | null;
  session: Session | null;
  onSignUp: () => void;
  addToCart: (
    item: MenuItem,
    shopId: string,
    quantity?: number,
    specialInstructions?: string,
    selectedCustomizations?: { name: string; price: number }[],
  ) => void;
  showAlert: (title: string, message: string) => void;
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
  setCurrentScreen: (screen: Screen) => void;
  isOnline: boolean;
  onScanFlyer?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"menu" | "reviews" | "info">(
    "menu",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const reviewsRequested=useRef(false);
  const [tableMissing, setTableMissing] = useState(false);
  const [selectedItemForQuantity, setSelectedItemForQuantity] =
    useState<MenuItem | null>(null);
  const [selectedMenuCategory, setSelectedMenuCategory] =
    useState<string>("All");
  const [collapsedCategories, setCollapsedCategories] = useState<{
    [key: string]: boolean;
  }>({});
  const [selectedStarFilter, setSelectedStarFilter] = useState<number | null>(
    null,
  );
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [isShopChatOpen, setIsShopChatOpen] = useState(false);
  const [priceSort, setPriceSort] = useState<"default" | "low-to-high" | "high-to-low">("default");
  const [copiedMenuLink, setCopiedMenuLink] = useState(false);
  const isScrollingRef = useRef(false);
  const storeScrollRef=useRef<HTMLDivElement>(null);


  const handleShareMenu = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?shopId=${shop.id}`;
    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      } catch (e) {
        console.warn("Clipboard write failed:", e);
      }
    }
    if (!copied && navigator.share) {
      try {
        await navigator.share({
          title: `${shop.name} Menu - LocalEats`,
          text: `Check out ${shop.name}'s menu on LocalEats!`,
          url: shareUrl,
        });
        return;
      } catch (e) {}
    }
    if (!copied) {
      showAlert("Copy menu link", "Automatic sharing was unavailable. Copy this link manually: " + shareUrl);
      return;
    }
    setCopiedMenuLink(true);
    setTimeout(() => setCopiedMenuLink(false), 2500);
    showAlert("Menu Link Copied! 🔗", `Deep link for ${shop.name}'s menu copied to clipboard:\n${shareUrl}`);
    if ("vibrate" in navigator) navigator.vibrate(10);
  };
  // Memoized filtered reviews list to avoid unnecessary recalculations
  const filteredReviews = useMemo(() => {
    if (selectedStarFilter === null) return reviews;
    return reviews.filter((r) => r.rating === selectedStarFilter);
  }, [reviews, selectedStarFilter]);

  // Determine if the store is open or closed based on shop status
  const getStoreStatus = () => {
    const status = getShopStatus(shop);
    const warning=shopWarningGuidance({outsidePickupArea:false,locationUnknown:false,
      notAcceptingOrders:status.message==="Away / Not Accepting Orders",isOpen:status.isOpen,
      openingTime:shop.opening_time,closingTime:shop.closing_time,storedActive:shop.stored_is_active}).availability;
    const hoursText = shop.opening_time && shop.closing_time ? `${shop.opening_time} - ${shop.closing_time}` : "Hours not listed";
    return {
      isOpen: status.isOpen,
      text: status.isOpen ? "Open" : warning?.title??"Pickup unavailable",
      hours: hoursText,
      closingText: status.isOpen ? (shop.closing_time ? `Listed closing time: ${shop.closing_time}` : "Opening hours not listed.") : warning?.detail??"Try another shop or check later.",
      warning,
    };
  };


  const storeStatus = getStoreStatus();
  const outsidePickupArea = isOutsidePickupArea(shop);
  const locationUnknown=shop.distance===undefined;
  const shopMenu = shop.menu;

  const filteredMenu = useMemo(() => {
    let items = shopMenu.filter((item) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    if (priceSort === "low-to-high") {
      items = [...items].sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (priceSort === "high-to-low") {
      items = [...items].sort((a, b) => (b.price || 0) - (a.price || 0));
    }

    return items;
  }, [shopMenu, searchQuery, priceSort]);

  // Group filteredMenu by category
  const groupedMenu = useMemo(() => {
    const groups: { [key: string]: MenuItem[] } = Object.create(null);

    filteredMenu.forEach((item) => {
      const cat = (item.category || "Main Course").trim();
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(item);
    });

    return groups;
  }, [filteredMenu]);

  // Extract unique visible categories with custom priority order
  const visibleCategories = useMemo(() => {
    const categoriesWithItems = Object.keys(groupedMenu);
    if (!shop || categoriesWithItems.length === 0) return [];

    // Optional ordering preference: denied storage or malformed data must
    // not prevent a guest from viewing the current authoritative menu.
    let categoryStorage:Storage|null=null;try{categoryStorage=window.localStorage;}catch{}
    const order=readMenuCategoryOrder(categoryStorage,shop.id);

    // Sort matching categories according to the stored order, append others to the bottom sorted alphabetically
    const sorted = categoriesWithItems.sort((a, b) => {
      const idxA = order.indexOf(a);
      const idxB = order.indexOf(b);
      
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });

    return ["All", ...sorted];
  }, [groupedMenu, shop]);

  // Map category keywords to premium food emojis
  const getCategoryEmoji = (category: string) => {
    const catLower = category.toLowerCase();
    if (catLower.includes("egg") || catLower.includes("breakfast")) return "🍳";
    if (catLower.includes("bread") || catLower.includes("toast")) return "🍞";
    if (
      catLower.includes("sandwich") ||
      catLower.includes("burger") ||
      catLower.includes("sub")
    )
      return "🥪";
    if (
      catLower.includes("beverage") ||
      catLower.includes("drink") ||
      catLower.includes("coffee") ||
      catLower.includes("juice")
    )
      return "🥤";
    if (
      catLower.includes("dessert") ||
      catLower.includes("sweet") ||
      catLower.includes("cake")
    )
      return "🍰";
    if (catLower.includes("pizza")) return "🍕";
    if (catLower.includes("salad") || catLower.includes("healthy")) return "🥗";
    if (
      catLower.includes("chicken") ||
      catLower.includes("wing") ||
      catLower.includes("meat")
    )
      return "🍗";
    if (catLower.includes("pasta") || catLower.includes("noodle")) return "🍝";
    if (
      catLower.includes("traditional") ||
      catLower.includes("local") ||
      catLower.includes("kota")
    )
      return "🇿🇦";
    return "🍽️";
  };

  const handleCategoryClick = (category: string) => {
    isScrollingRef.current = true;
    setSelectedMenuCategory(category);
    if ("vibrate" in navigator) navigator.vibrate(5);

    const scroller=storeScrollRef.current;
    const target=document.getElementById(category==="All"?"store-menu-search":`category-sec-${category.replace(/\s+/g,"-")}`);
    if(scroller&&target){
      const top=target.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop-(category==="All"?0:72);
      scroller.scrollTo({top:Math.max(0,top),behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    }

    setTimeout(() => {
      isScrollingRef.current = false;
    }, 850);
  };

  // Center selected active button in the horizontally scrolling category tab bar
  useEffect(() => {
    const activeBtn = document.getElementById(
      `cat-btn-${selectedMenuCategory.replace(/\s+/g, "-")}`,
    );
    if (activeBtn && activeBtn.parentElement) {
      const container = activeBtn.parentElement;
      const scrollLeft =
        activeBtn.offsetLeft -
        container.offsetWidth / 2 +
        activeBtn.offsetWidth / 2;
        
      container.scrollTo({
        left: scrollLeft,
        behavior: "smooth",
      });
    }
  }, [selectedMenuCategory]);

  // Handle window scroll-to-bottom fallback to highlight the last category
  useEffect(() => {
    if (activeTab !== "menu" || visibleCategories.length <= 2) return;

    const scroller=storeScrollRef.current;
    if(!scroller)return;
    const handleStoreScroll = () => {
      if (isScrollingRef.current) return;
      if (scroller.clientHeight + scroller.scrollTop >= scroller.scrollHeight - 30) {
        const categoriesWithItems = visibleCategories.filter(
          (c) => c !== "All",
        );
        if (categoriesWithItems.length > 0) {
          setSelectedMenuCategory(
            categoriesWithItems[categoriesWithItems.length - 1],
          );
        }
      }
    };

    scroller.addEventListener("scroll", handleStoreScroll,{passive:true});
    return () => scroller.removeEventListener("scroll", handleStoreScroll);
  }, [activeTab, visibleCategories]);

  // Automatically update selected category highlighting on scroll
  useEffect(() => {
    if (activeTab !== "menu" || visibleCategories.length <= 1) return;
    if (typeof window === "undefined" || !("IntersectionObserver" in window))
      return;

    const categoryIDs = visibleCategories
      .filter((c) => c !== "All")
      .map((c) => `category-sec-${c.replace(/\s+/g, "-")}`);

    const observerOptions = {
      root: storeScrollRef.current,
      rootMargin: "-72px 0px -55% 0px",
      threshold: 0,
    };

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      if (isScrollingRef.current) return;
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          const matchingCategory = visibleCategories.find(
            (c) => `category-sec-${c.replace(/\s+/g, "-")}` === id,
          );
          if (matchingCategory) {
            setSelectedMenuCategory(matchingCategory);
          }
        }
      });
    };

    const observer = new IntersectionObserver(
      observerCallback,
      observerOptions,
    );

    categoryIDs.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      categoryIDs.forEach((id) => {
        const el = document.getElementById(id);
        if (el) observer.unobserve(el);
      });
    };
  }, [activeTab, visibleCategories]);

  const fetchReviews = useCallback(async () => {
    setLoadingReviews(true);
    setTableMissing(false);
    try {
      const {FirestoreService} = await import("./lib/firestore");
      const fsReviews = await FirestoreService.getReviewsForShop(String(shop.id));
      const mappedReviews = (fsReviews || [])
        .map((r: any) => ({
          ...r,
          userName: r.userName || r.username || r.user_name || "Anonymous",
          createdAt: r.createdAt || r.created_at || new Date().toISOString(),
        }))
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      setReviews(mappedReviews);
    } catch (error: any) {
      console.warn("Notice fetching reviews:", error?.message || error);
      setTableMissing(true);
    } finally {
      setLoadingReviews(false);
    }
  }, [shop.id]);

  useEffect(() => {
    if(activeTab!=="reviews"||reviewsRequested.current||!isOnline)return;
    reviewsRequested.current=true;
    void fetchReviews();
  }, [activeTab,fetchReviews,isOnline]);

  return (
    <div className="bg-white dark:bg-slate-950 text-[#221610] dark:text-white antialiased h-full min-h-0 flex flex-col relative shadow-xl overflow-hidden">
      <div ref={storeScrollRef} data-store-scroll className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain">
      <RestaurantSchema shop={shop} />
      {(outsidePickupArea || locationUnknown) && (
        <div role="status" className="mx-4 mt-4 le-context-message border border-slate-200 bg-slate-50 dark:bg-slate-900 dark:border-slate-700">
          <p className="font-bold text-slate-900 dark:text-white">
            {locationUnknown && !pickupOrderingEnabled() ? "Location is optional" :
              (locationUnknown ? "Location needed to order" : "Outside your pickup area")}
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {locationUnknown
              ? !pickupOrderingEnabled() && !locationIssue
                ? "Check your distance to preview a cart for shops within 4 km. Browse prices without sharing your location."
                : locationIssue || "Allow your real location to check pickup within 4 km. No ordering without a verified location."
              : `This shop is ${shop.distance?.toFixed(1)} km away. Choose a shop within 4 km, or browse this menu for later.`}
          </p>
          {locationUnknown && <button type="button" disabled={locationChecking} onClick={onRequestLocation} className="mt-2 min-h-11 rounded-xl bg-[#c2410c] px-4 text-sm font-semibold text-white disabled:opacity-60">{locationChecking ? "Checking location…" : locationIssue ? "Check again" : "Check location"}</button>}
        </div>
      )}
      {!pickupOrderingEnabled() && <p role="status" className="mx-4 mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">Ordering paused. You can review prices and your cart. No order will be sent.</p>}
      {storeStatus.warning && (
        <div role="status" className="mx-4 mt-4 le-context-message border border-slate-200 bg-slate-50 dark:bg-slate-900 dark:border-slate-700">
          <p className="font-bold text-slate-900 dark:text-white">{storeStatus.warning.title}</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{storeStatus.warning.detail}</p>
        </div>
      )}

      {/* Immersive Header with Carousel */}
      <div className="relative h-36 sm:h-48 md:h-64 w-full group overflow-hidden shrink-0">
        {shop.images && shop.images.length > 0 ? (
          <ImageCarousel images={shop.images} name={shop.name} />
        ) : (
          <div className="w-full h-full relative">
            <BlurUpImage
              src={shop.logo} fallbackKind="shop"
              compactFallback
              alt={shop.name}
              className="w-full h-full object-cover [&>div[role=img]]:flex-row [&>div[role=img]]:items-start [&>div[role=img]]:justify-center [&>div[role=img]]:pt-6 [&>div[role=img]>svg]:h-6 [&>div[role=img]>span]:mt-1.5"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#221610] via-black/20 to-transparent"></div>
          </div>
        )}

        {/* Navigation Overlays */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between z-50 pointer-events-none [&_button]:pointer-events-auto">
          <button
            onClick={onBack}
            aria-label="Back"
            className="p-3 bg-black/30 backdrop-blur-md rounded-2xl text-white hover:bg-black/50 transition-all active:scale-[0.98] cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex gap-2">
            <button
              onClick={onToggleFavorite}
              className="p-3 bg-black/30 backdrop-blur-md rounded-2xl text-white hover:bg-black/50 transition-all active:scale-[0.98] cursor-pointer"
              aria-label="Favorite shop"
              aria-pressed={isFavorite}
              title="Favorite shop"
            >
              <Heart
                className={`w-6 h-6 ${isFavorite ? "fill-red-500 text-red-500" : ""}`}
              />
            </button>
          </div>
        </div>

        <div className="absolute bottom-4 left-4 right-4 z-10 sm:left-6 sm:right-6">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-orange-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-widest shadow-lg">
                {shop.category}
              </span>
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-widest shadow-lg flex items-center gap-1 ${storeStatus.isOpen ? "bg-emerald-600 text-white" : "bg-rose-700 text-white"}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-white ${storeStatus.isOpen ? "animate-pulse" : ""}`}
                />
                {storeStatus.isOpen ? "Shop open" : storeStatus.text}
              </span>
              <div className="flex items-center gap-1 bg-white/20 backdrop-blur-md px-2 py-0.5 rounded-md text-white text-[10px] font-bold">
                <Clock className="w-3 h-3" />
                {pickupOrderingEnabled() && storeStatus.isOpen && !outsidePickupArea && !locationUnknown ? "Pickup at shop" : "Browse menu only"}
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-5xl font-black text-white tracking-tighter drop-shadow-xl">
              {shop.name}
            </h1>
            <p className="text-white/80 text-xs font-medium max-w-sm line-clamp-1">
              {shop.address}
            </p>

          </div>
        </div>
      </div>

      <main className="flex-grow flex flex-col px-4 pb-32 max-w-screen-xl mx-auto w-full">
        {/* Immersive Action Tabs & Buttons */}
        <div className="bg-white/95 dark:bg-slate-950/95 border-b border-gray-100 dark:border-slate-800 -mx-4 px-4 pt-3">
          <StoreMenuActions onDirections={() => {const url=storeDirectionsUrl(shop);if(url)window.open(url,"_blank","noopener,noreferrer");else showAlert("Directions unavailable","This shop does not have a verified map pin yet.");}} onHelp={()=>setIsShopChatOpen(true)} onShare={handleShareMenu} copied={copiedMenuLink} />
        </div>

        {/* Tab Navigation Buttons */}
        <div className="flex space-x-1 py-1 mb-3 overflow-x-auto no-scrollbar scroll-smooth border-b border-gray-100 dark:border-slate-800">
          {(["menu", "reviews", "info"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`relative min-h-11 px-4 sm:px-6 py-2 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab
                  ? "text-orange-600"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
            >
              {tab === "info" ? "Information" : tab}
              {activeTab === tab && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute bottom-0 left-0 right-0 h-1 bg-orange-600 rounded-full"
                />
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-grow">
          {activeTab === "menu" && (
            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {!session && <p className="text-sm text-slate-600 dark:text-slate-300">Browsing as guest · Sign in at checkout. Your cart stays here.</p>}
              {/* Search & Price Sort Bar */}
              <div id="store-menu-search" className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <div className="relative flex-1 group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-slate-400 group-focus-within:text-orange-600 transition-colors" />
                  <input
                    type="text"
                    placeholder={`Search dishes at ${shop.name}...`}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search dishes" className="le-search-field w-full pl-10 md:pl-12 pr-12 py-3 md:py-4 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl text-[10px] md:text-xs font-bold outline-none transition-all focus:ring-2 focus:ring-orange-600/20"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search" className="le-search-clear absolute right-0.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Sort by Price Controls */}
                <StorePriceSort value={priceSort} onChange={value=>{
                  setPriceSort(value);
                  if ("vibrate" in navigator) navigator.vibrate(5);
                }}/>
              </div>

              {/* Dynamic Categorized Horizontal Tab Navigation Bar */}
              {visibleCategories.length > 2 && (
                <div className="sticky top-0 z-35 bg-white/95 dark:bg-slate-950/95 py-3.5 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 -mx-4 px-4 overflow-x-auto no-scrollbar flex items-center gap-2 scroll-smooth shadow-sm">
                  {visibleCategories.map((category) => {
                    const isSelected = selectedMenuCategory === category;
                    return (
                      <button
                        key={category}
                        id={`cat-btn-${category.replace(/\s+/g, "-")}`}
                        type="button" aria-pressed={isSelected}
                        onClick={() => handleCategoryClick(category)}
                        className={`le-filter-chip le-compact-chip shrink-0 rounded-full px-4 py-2 transition-all duration-200 text-xs md:text-sm font-label whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                          isSelected
                            ? "bg-orange-600 text-white font-bold shadow-md shadow-orange-600/20"
                            : "bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800 hover:text-slate-700 dark:hover:text-slate-200 font-medium"
                        }`}
                      >
                        <span className="text-xs md:text-sm">
                          {category === "All"
                            ? "✨"
                            : getCategoryEmoji(category)}
                        </span>
                        <span>{category}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="space-y-8 md:space-y-12 pt-2">
                {visibleCategories.length > 0 ? (
                  visibleCategories
                    .filter((category) => category !== "All")
                    .map((category) => {
                      const itemsUnderCategory = groupedMenu[category] || [];
                      const categoryCollapsed=!searchQuery.trim()&&!!collapsedCategories[category];
                      if (itemsUnderCategory.length === 0) return null;

                      return (
                        <div
                          key={category}
                          id={`category-sec-${category.replace(/\s+/g, "-")}`}
                          className="space-y-4 scroll-mt-44"
                        >
                          <button type="button" aria-expanded={!categoryCollapsed} disabled={!!searchQuery.trim()}
                            onClick={() => {
                              setCollapsedCategories((prev) => ({
                                ...prev,
                                [category]: !prev[category],
                              }));
                              if ("vibrate" in navigator) navigator.vibrate(5);
                            }}
                            className="w-full min-h-11 flex items-center justify-between text-left border-b border-slate-100 dark:border-slate-800/80 pb-2 cursor-pointer select-none group/cat"
                          >
                            <span className="text-xs md:text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2 group-hover/cat:text-orange-600 transition-colors">
                              <span className="text-sm md:text-base">
                                {getCategoryEmoji(category)}
                              </span>
                              <span>{category}</span>

                            </span>
                            <span className="flex items-center gap-2">
                              <span className="text-[10px] font-mono font-bold text-slate-400 px-2 py-0.5 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-full">
                                {itemsUnderCategory.length}{" "}
                                {itemsUnderCategory.length === 1
                                  ? "item"
                                  : "items"}
                              </span>
                              <ChevronDown
                                className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${categoryCollapsed ? "" : "rotate-180"}`}
                              />
                            </span>
                          </button>

                          {!categoryCollapsed ? (
                            <motion.div
                              initial="hidden"
                              animate="show"
                              variants={{
                                hidden: { opacity: 0, y: -10 },
                                show: {
                                  opacity: 1,
                                  y: 0,
                                  transition: {
                                    staggerChildren: 0.05,
                                  },
                                },
                              }}
                              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4"
                            >
                              {itemsUnderCategory.map((item) => (
                                <MenuItemCard
                                  key={item.id}
                                  item={item}
                                  shop={shop}
                                  onSelect={(item) => {
                                    onMenuItemViewed?.(String(item.id));
                                    setSelectedItemForQuantity(item);
                                  }}
                                  showAlert={showAlert}
                                  onRequestLocation={onRequestLocation}
                                  locationChecking={locationChecking}
                                />
                              ))}
                            </motion.div>
                          ) : (
                            <button type="button"
                              onClick={() =>
                                setCollapsedCategories((prev) => ({
                                  ...prev,
                                  [category]: false,
                                }))
                              }
                              className="w-full min-h-11 py-4 text-center bg-slate-50/50 dark:bg-slate-900/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
                            >
                              📁 {itemsUnderCategory.length}{" "}
                              {itemsUnderCategory.length === 1
                                ? "dish is"
                                : "dishes are"}{" "}
                              collapsed. Click to expand.
                            </button>
                          )}
                        </div>
                      );
                    })
                ) : (
                  <div className="py-12 text-center">
                    <div className="size-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                      <SearchX className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {shopMenu.length === 0 ? "No pickup items available" : "No items found"}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {shopMenu.length === 0 ? "Check back later for this shop’s menu." : "Try searching for something else."}
                    </p>
                  </div>
                )}
              </div>
              {(!session && !userProfile?.id) && (
                <div className="p-3 bg-orange-50 dark:bg-orange-950/20 rounded-3xl border border-orange-100 dark:border-orange-900/30 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="size-12 bg-white dark:bg-slate-900 rounded-2xl flex items-center justify-center text-orange-600 shadow-sm">
                      <UserPlus className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-orange-600">
                        New Guest
                      </p>
                      <p className="text-sm font-bold dark:text-white">
                        Create an account
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={onSignUp}
                    className="px-6 py-3 bg-orange-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl shadow-lg shadow-orange-600/20 active:scale-[0.98] transition-all"
                  >
                    Join
                  </button>
                </div>
              )}

              {installOffer}
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Reviews Summary */}
              <div className="flex flex-col sm:flex-row items-center gap-6 bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm">
                <div className="text-center sm:border-r border-slate-200 dark:border-slate-800/80 sm:pr-8 shrink-0">
                  <p className={`font-black text-slate-900 dark:text-white ${shopRatingFacts(shop) ? "text-5xl" : "text-lg"}`}>
                    {shopRatingLabel(shop)}
                  </p>
                  <div className="flex text-orange-500 justify-center mt-1.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < Math.floor(shopRatingFacts(shop)?.rating ?? 0) ? "fill-current" : ""}`}
                      />
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 font-bold mt-2 uppercase tracking-wider">
                    {reviews.length > 0 ? `${reviews.length} reviews shown` : (tableMissing?"Review details unavailable":loadingReviews?"Loading reviews…":"No reviews yet")}
                  </p>
                </div>
                {!tableMissing && !loadingReviews && reviews.length > 0 && <div className="flex-1 w-full space-y-2">
                  <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">
                    Filter by Rating
                  </p>
                  {[5, 4, 3, 2, 1].map((rating) => {
                    const count = reviews.filter(
                      (r) => r.rating === rating,
                    ).length;
                    const percentage =
                      reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                    const isSelected = selectedStarFilter === rating;
                    return (
                      <button type="button" aria-pressed={isSelected}
                        key={rating}
                        onClick={() => {
                          setSelectedStarFilter((prev) =>
                            prev === rating ? null : rating,
                          );
                          if ("vibrate" in navigator) navigator.vibrate(5);
                        }}
                        className={`w-full flex min-h-11 items-center gap-3 cursor-pointer py-1 px-2.5 rounded-xl transition-all hover:bg-slate-100 dark:hover:bg-slate-800 border select-none ${
                          isSelected
                            ? "bg-orange-50 dark:bg-orange-950/25 border-orange-200 dark:border-orange-900/40 text-orange-600 dark:text-orange-400"
                            : "border-transparent text-slate-500 dark:text-slate-400"
                        }`}
                        title={`Filter by ${rating} stars`}
                      >
                        <span className="text-[10px] font-bold w-2 shrink-0 text-center">
                          {rating}
                        </span>
                        <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700/60 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${isSelected ? "bg-orange-600" : "bg-orange-500"}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-bold w-12 shrink-0 tabular-nums text-right">
                          ({count}) {isSelected && "✓"}
                        </span>
                      </button>
                    );
                  })}
                </div>}
              </div>

              {/* Dynamic Filter Notification / Badges */}
              {!tableMissing && !loadingReviews && selectedStarFilter !== null && (
                <div className="flex items-center justify-between bg-orange-50 dark:bg-orange-950/15 px-4 py-3 rounded-2xl border border-orange-100 dark:border-orange-900/30">
                  <p className="text-xs font-bold text-orange-600 dark:text-orange-400 flex items-center gap-1.5">
                    <span>⭐</span>
                    <span>
                      Showing only {selectedStarFilter}-star reviews (
                      {filteredReviews.length})
                    </span>
                  </p>
                  <button
                    onClick={() => {
                      setSelectedStarFilter(null);
                      if ("vibrate" in navigator) navigator.vibrate(5);
                    }}
                    className="text-[10px] font-black uppercase tracking-widest text-[#221610] dark:text-orange-400 hover:text-orange-600 cursor-pointer text-orange-600"
                  >
                    Clear Filter
                  </button>
                </div>
              )}

              {/* Only the authorized post-collection pickup flow may offer a review. */}
              {!tableMissing && !loadingReviews && session?.user?.id && (
                <p className="text-sm text-slate-600 dark:text-slate-300">Reviews are available after collection when your pickup order offers a review.</p>
              )}

              <div className="space-y-4">
                {tableMissing ? (
                  <div className="py-12 text-center bg-red-50 dark:bg-red-900/10 rounded-3xl border border-red-200 dark:border-red-800 p-6">
                    <div className="size-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600">
                      <Database className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-bold text-red-900 dark:text-red-400">
                      Reviews unavailable right now
                    </p>
                    <p className="text-xs text-red-700 dark:text-red-500 mt-2 leading-relaxed">
                      Check your connection and try again.
                    </p>
                    <button type="button" onClick={()=>void fetchReviews()} className="mt-3 min-h-11 font-bold text-orange-700">Retry reviews</button>
                  </div>
                ) : loadingReviews ? (
                  <div className="py-12 text-center">
                    <div className="animate-spin size-8 border-4 border-orange-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-xs text-slate-500">Loading reviews...</p>
                  </div>
                ) : filteredReviews.length > 0 ? (
                  filteredReviews.map((review) => (
                    <div
                      key={review.id}
                      className="bg-white dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-50 dark:border-slate-800"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <div className="size-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 font-bold text-xs">
                            {review.userName[0]}
                          </div>
                          <div>
                            <p className="text-xs font-bold">
                              {review.userName}
                            </p>
                            <div className="flex text-orange-600">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-2 h-2 ${i < review.rating ? "fill-current" : ""}`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {review.comment}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="py-12 text-center bg-slate-50/50 dark:bg-slate-900/20 rounded-3xl p-6 border border-dashed border-slate-200 dark:border-slate-800">
                    <div className="size-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                      <MessageSquare className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {selectedStarFilter !== null
                        ? "No matching reviews"
                        : "No reviews available"}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {selectedStarFilter !== null
                        ? "Try selecting a different rating filter"
                        : "No reviews have been returned yet."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "info" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-1 gap-6">
                {/* Location Card */}
                <div className="bg-white dark:bg-slate-900/50 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800">
                  <div className="flex items-start space-x-4 mb-4">
                    <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center shrink-0">
                      <MapPin className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                    </div>
                    <div className="flex-grow">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-gray-900 dark:text-white text-lg">
                          Location
                        </h3>
                        <button
                          onClick={async() => {
                            if(!(await copyStoreAddress(shop.address??"",navigator.clipboard))){
                              showAlert("Copy address",shop.address?.trim()?"Copy this address manually: "+shop.address:"Address not listed.");return;
                            }
                            setCopiedAddress(true);
                            if ("vibrate" in navigator) navigator.vibrate(5);
                            setTimeout(() => setCopiedAddress(false), 2000);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200/40 dark:border-slate-800 text-[10px] text-slate-500 hover:text-orange-600 dark:hover:text-orange-500 transition-colors cursor-pointer"
                        >
                          {copiedAddress ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600 animate-in zoom-in-50" />
                              <span className="text-emerald-500 font-bold">
                                Copied!
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span className="font-bold">Copy Address</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-gray-500 dark:text-slate-400 mt-1">
                        {shop.address}
                      </p>
                    </div>
                  </div>

                </div>

                {/* Hours & Contact */}
                <div className="space-y-6">
                  <div className="bg-white dark:bg-slate-900/50 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800">
                    <div className="flex items-start space-x-4">
                      <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center shrink-0">
                        <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                      </div>
                      <div className="flex-grow">
                        <h3 className="font-bold text-gray-900 dark:text-white text-lg">
                          Opening Hours
                        </h3>
                        <div className="mt-3 space-y-3">
                          <div className="flex justify-between items-center text-sm border-b border-dashed border-slate-100 dark:border-slate-800 pb-2">
                            <span className="text-gray-500 dark:text-slate-400 font-medium">
                              Listed hours
                            </span>
                            <span className="font-bold text-gray-900 dark:text-white">
                              {storeStatus.hours}
                            </span>
                          </div>
                          <div
                            className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold ${storeStatus.isOpen ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-rose-500/10 text-rose-600 dark:text-rose-400"}`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${storeStatus.isOpen ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`}
                            />
                            <span>
                              {storeStatus.text} •{" "}
                              {storeStatus.closingText}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900/50 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-slate-800">
                    <div className="flex items-start space-x-4 mb-4">
                      <div className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center shrink-0">
                        <Phone className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white text-lg">
                          Contact
                        </h3>
                        <p className="text-gray-500 dark:text-slate-400 mt-1">
                          {shop.phone?.trim() && shop.phone.replace(/\D/g,"")!=="27123456789" ? shop.phone : "Contact number unavailable"}
                        </p>
                      </div>
                    </div>
                    {shop.phone?.trim()&&shop.phone.replace(/\D/g,"")!=="27123456789"&&<button
                      onClick={() =>
                        window.open(`tel:${shop.phone}`)
                      }
                      className="w-full mt-2 py-4 px-6 bg-orange-600 rounded-xl text-white font-bold hover:bg-orange-700 active:scale-[0.98] transition-all shadow-lg shadow-orange-900/20 flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      <PhoneCall className="w-5 h-5" />
                      <span>Call Store</span>
                    </button>}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      </div>

      <QuantityModal
        item={selectedItemForQuantity}
        isOpen={!!selectedItemForQuantity}
        onClose={() => setSelectedItemForQuantity(null)}
        onConfirm={(quantity, specialInstructions, selectedCustomizations) => {
          if (!isWithinPickupArea(shop)) {
            showAlert(
              locationUnknown ? "Location needed" : "Outside your pickup area",
              locationUnknown
                ? "Allow your real location to check the 4 km pickup area before ordering."
                : "You can browse the menu, but this shop is beyond the 4 km ordering area.",
            );
            setSelectedItemForQuantity(null);
            return;
          }
          if (!getShopStatus(shop).isOpen) {
            showAlert("Closed", "This shop is currently closed. Browse its menu now and order when it reopens.");
            setSelectedItemForQuantity(null);
            return;
          }
          if (selectedItemForQuantity) {
            addToCart(
              selectedItemForQuantity,
              shop.id,
              quantity,
              specialInstructions,
              selectedCustomizations,
            );
            setSelectedItemForQuantity(null);
          }
        }}
        shopAway={shop ? isShopAway(shop) : false}
      />



      {/* In-App Direct Shop Chat Modal */}
      <Suspense fallback={null}>
        <ShopChatModal
          isOpen={isShopChatOpen}
          onClose={() => setIsShopChatOpen(false)}
          shop={shop}
          userProfile={userProfile}
        />
      </Suspense>
    </div>
  );
}

/* replaced */



function ExploreScreen({
  shops,
  onHome,
  onDiscover,
  userLocation,
  onRequestLocation,
  onStoreInfo,
  favorites,
  toggleFavorite,
  showAlert,
  triggerHaptic,
  isOnline,
  loadingShops = false,
  fetchError,
  onRetry,
  orders = [],
  addToCart,
}: {
  shops: Shop[];
  onHome: () => void;
  onDiscover: () => void;
  userLocation: { lat: number; lng: number } | null;
  onRequestLocation: () => void;
  onStoreInfo: (shopId: string) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  showAlert: (title: string, message: string) => void;
  triggerHaptic: (pattern?: number | number[]) => void;
  isOnline: boolean;
  loadingShops?: boolean;
  fetchError?: string|null;
  onRetry:()=>void;
  orders?: Order[];
  addToCart?: (
    item: any,
    shopId?: string,
    quantity?: number,
    specialInstructions?: string,
    selectedCustomizations?: any[]
  ) => void;
}) {
  const mapListScrollRef=useRememberedElementScroll("explore-list");
  const { t, language } = useTranslation();
  const getMapShopStatus=(shop:Shop)=>mapShopStatus(shop,getShopStatus(shop));
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const reduceMapMotion=useReducedMotion();
  const shopSheetCloseRef=useRef<HTMLButtonElement>(null);
  const mapListButtonRef=useRef<HTMLButtonElement>(null);
  const shopSheetOpenerRef=useRef<HTMLElement|null>(null);
  const shopSheetOpenedRef=useRef(false);
  const [focusRevision,setFocusRevision]=useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [minRating, setMinRating] = useState(0);
  const [showOnlyOpen, setShowOnlyOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isMapOverlayMenuOpen, setIsMapOverlayMenuOpen] = useState(false);
  const [layoutMode, setLayoutMode] = useState<"map" | "list">("map");
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [legendFilter, setLegendFilter] = useState<'all' | 'customer' | 'shop' | 'closed_shop' | 'rider'>('all');
  const [maxDistance, setMaxDistance] = useState<number | null>(null);
  const [sortPriority, setSortPriority] = useState<
    "rating" | "distance" | "name"
  >("rating");
  useEffect(()=>{
    if(!userLocation){
      if(maxDistance!==null){setMaxDistance(null);toast.info("Location unavailable. Radius filter cleared.");}
      if(selectedCategory==="Nearby"){setSelectedCategory("All");toast.info("Check location to see nearby shops.");}
      if(sortPriority==="distance")setSortPriority("rating");
    }
  },[userLocation,maxDistance,selectedCategory,sortPriority]);

  const categories = [
    "All",
    "Favorites",
    "Nearby",
    ...new Set(shops.map((s) => s.category)),
  ];

  // Pre-calculate search index map for ExploreScreen to optimize searching on low-end devices
  const shopSearchIndex = useMemo(() => {
    const indexMap: Record<string, string> = {};
    shops.forEach((shop) => {
      indexMap[shop.id] = `${shop.name} ${shop.description || ""} ${shop.category}`.toLowerCase();
    });
    return indexMap;
  }, [shops]);

  const filteredShops = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const queryTerms = query === "" ? [] : query.split(/\s+/);

    return shops.filter((shop) => {
      const shopText = shopSearchIndex[shop.id] || "";
      const matchesSearch =
        query === "" ||
        queryTerms.every((term) => shopText.includes(term));

      let matchesCategory = false;
      if (selectedCategory === "All") {
        matchesCategory = true;
      } else if (selectedCategory === "Favorites") {
        matchesCategory = favorites.includes(shop.id);
      } else if (selectedCategory === "Nearby") {
        matchesCategory = isWithinPickupArea(shop);
      } else {
        matchesCategory = shop.category === selectedCategory;
      }

      const matchesRating = shop.rating >= minRating;
      const matchesOpen = !showOnlyOpen || getMapShopStatus(shop).isOpen;

      // Filter by max distance if user location is loaded
      let matchesDistance = true;
      if (maxDistance !== null && userLocation) {
        matchesDistance = typeof shop.distance === "number" &&
          Number.isFinite(shop.distance) && shop.distance <= maxDistance;
      }

      return (
        matchesSearch &&
        matchesCategory &&
        matchesRating &&
        matchesOpen &&
        matchesDistance
      );
    });
  }, [shops, searchQuery, selectedCategory, favorites, minRating, showOnlyOpen, maxDistance, userLocation, shopSearchIndex]);

  const sortedShops = [...filteredShops].sort((a, b) => {
    const statusA = getMapShopStatus(a);
    const statusB = getMapShopStatus(b);
    const outsideA=isOutsidePickupArea(a), outsideB=isOutsidePickupArea(b);
    if(outsideA!==outsideB) return outsideA ? 1 : -1;
    if (statusA.isOpen && !statusB.isOpen) return -1;
    if (!statusA.isOpen && statusB.isOpen) return 1;

    if ((sortPriority === "distance"||selectedCategory==="Nearby") && userLocation) {
      const distA=typeof a.distance==="number" ? a.distance : Infinity;
      const distB=typeof b.distance==="number" ? b.distance : Infinity;
      return distA-distB;
    }

    if (sortPriority === "name") {
      return a.name.localeCompare(b.name);
    }

    // Default: Sort by rating
    return b.rating - a.rating;
  });

  const activeShop = shops.find((s) => s.id === selectedShopId);
  useLayoutEffect(()=>{
    if(activeShop){
      if(!shopSheetOpenedRef.current)shopSheetOpenerRef.current=document.activeElement as HTMLElement|null;
      shopSheetOpenedRef.current=true;
      shopSheetCloseRef.current?.focus({preventScroll:true});
      return;
    }
    if(!shopSheetOpenedRef.current)return;
    shopSheetOpenedRef.current=false;
    const previous=shopSheetOpenerRef.current;
    shopSheetOpenerRef.current=null;
    // The map layout and outgoing sheet settle after React commits; restore
    // focus then, rather than focusing an about-to-be-unmounted opener.
    const frame=requestAnimationFrame(()=>{
      const usable=previous?.isConnected&&previous.matches("button,a[href],[role='button'],input")&&!previous.closest(".bottom-sheet");
      if(usable)previous.focus({preventScroll:true});else mapListButtonRef.current?.focus({preventScroll:true});
    });
    return()=>cancelAnimationFrame(frame);
  },[activeShop?.id]);
  const activeShopPoint=activeShop?verifiedShopPoint(activeShop):null;
  const mapCenter: [number, number] =
    activeShopPoint
      ? [activeShopPoint.lat, activeShopPoint.lng]
      : userLocation
        ? [userLocation.lat, userLocation.lng]
        : [-25.9964, 28.2268];


  return (
    <div className="bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 h-full min-h-0 flex flex-col font-sans relative shadow-xl overflow-hidden">
      {/* List filters participate in layout; map mode keeps the original overlay controls. */}
      {layoutMode === "list" && (
        <div data-map-list-filters className="relative z-20 shrink-0 max-h-[65%] overflow-y-auto px-4 pt-6 pb-2 flex flex-col gap-3 bg-white dark:bg-slate-950">
          <div className="max-w-lg md:mx-auto w-full">
            <div className="le-search-shell bg-white dark:bg-slate-900/95 flex items-center px-4 py-2 border border-slate-200 dark:border-slate-800">
              <Search className="w-5 h-5 text-orange-500 mr-3 shrink-0" />
              <input
                type="text"
                aria-label="Search map" placeholder="Search shops"
                className="min-w-0 flex-1 outline-none text-sm font-semibold bg-transparent dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setLayoutMode("map");
                    triggerHaptic(10);
                  }}
                  className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all select-none active:scale-[0.98] cursor-pointer"
                  title="Switch to Map View" aria-label="Switch to map"
                >
                  <MapIcon className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                </button>

                <button
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  aria-label="Map filters" aria-expanded={isFilterOpen}
                  className={`p-2 rounded-full transition-all ${isFilterOpen ? "bg-orange-600 text-white shadow-lg" : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"}`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
                <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1"></div>
                <button
                  className="text-orange-500 active:scale-[0.98] transition-transform p-1.5 hover:bg-orange-50 dark:hover:bg-orange-950/30 rounded-full"
                  onClick={onRequestLocation} aria-label="Check location"
                >
                  {userLocation ? (
                    <LocateFixed className="w-6 h-6" />
                  ) : (
                    <Locate className="w-6 h-6" />
                  )}
                </button>
              </div>
            </div>

            {/* Quick Filter Chips & Distance Radius Toggles */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 mt-2 px-1 items-center">
              <button type="button" aria-pressed={sortPriority === "distance"}
                onClick={() => {
                  if (!userLocation) {
                    onRequestLocation();
                  }
                  setSortPriority("distance");
                  triggerHaptic(10);
                }}
                className={`le-filter-chip le-compact-chip flex shrink-0 items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all border shadow-sm ${
                  sortPriority === "distance"
                    ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100"
                    : "bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-slate-600 dark:text-slate-300 border-slate-200/50 dark:border-slate-800/50"
                }`}
              >
                <Navigation className="w-3.5 h-3.5" />
                Sort by Distance
              </button>

              <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0 mx-0.5" />

              {/* Distance Radius Quick Chips: 1km, 5km, 10km */}
              {([null, 1, 2, 4] as (number | null)[]).map((dist) => {
                const isActive = maxDistance === dist;
                return (
                  <button
                    key={dist === null ? "radius-all" : `radius-${dist}`}
                    type="button" aria-pressed={isActive}
                    onClick={() => {
                      if (dist !== null && !userLocation) {
                        toast.info("Allow location first, then choose a radius.");
                        onRequestLocation();
                        return;
                      }
                      setMaxDistance(dist);
                      triggerHaptic(10);
                    }}
                    className={`le-filter-chip le-compact-chip flex shrink-0 items-center gap-1 px-3 py-1.5 rounded-full text-xs font-black transition-all border shadow-sm ${
                      isActive
                        ? "bg-orange-600 text-white border-orange-500 shadow-orange-500/20"
                        : "bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-slate-600 dark:text-slate-300 border-slate-200/50 dark:border-slate-800/50 hover:border-orange-300"
                    }`}
                  >
                    {dist === null ? "Any distance" : `${dist} km`}
                  </button>
                );
              })}
            </div>

            {/* Expanded Filters Drawer Style */}
            <motion.div
              initial={false}
              animate={{
                height: isFilterOpen ? "auto" : 0,
                opacity: isFilterOpen ? 1 : 0,
              }}
              className="overflow-hidden bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl rounded-[32px] mt-2 shadow-xl border border-gray-100 dark:border-slate-800"
            >
              <div className="p-6 flex flex-col gap-6 max-h-[70vh] overflow-y-auto">
                {/* Category Toggles */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4 ml-1">
                    Browse by Category
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button" aria-pressed={selectedCategory === cat}
                        onClick={() => {
                          if(cat==="Nearby"&&!userLocation){toast.info("Check location to find nearby shops.");onRequestLocation();return;}
                            setSelectedCategory(cat);
                          triggerHaptic(10);
                        }}
                        className={`le-filter-chip px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 ${
                          selectedCategory === cat
                            ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-xl"
                            : "bg-white dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-800 hover:border-slate-200"
                        }`}
                      >
                        {getCategorySlang(cat, language)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Advanced Sort Order */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4 ml-1">
                    Sort Results By
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button type="button" aria-pressed={sortPriority === "rating"}
                      onClick={() => {
                        setSortPriority("rating");
                        triggerHaptic(10);
                      }}
                      className={`le-filter-chip px-3 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 text-center ${
                        sortPriority === "rating"
                          ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-md"
                          : "bg-white dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-800 hover:border-slate-200"
                      }`}
                    >
                      ★ Rating
                    </button>
                    <button type="button" aria-pressed={sortPriority === "distance"}
                      onClick={() => {
                        if (!userLocation) {
                          onRequestLocation();
                        }
                        setSortPriority("distance");
                        triggerHaptic(10);
                      }}
                      className={`le-filter-chip px-3 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 text-center relative ${
                        sortPriority === "distance"
                          ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-md"
                          : "bg-white dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-800 hover:border-slate-200"
                      }`}
                    >
                      {!userLocation && (
                        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-orange-500"></span>
                        </span>
                      )}
                      📍 Distance
                    </button>
                    <button type="button" aria-pressed={sortPriority === "name"}
                      onClick={() => {
                        setSortPriority("name");
                        triggerHaptic(10);
                      }}
                      className={`le-filter-chip px-3 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 text-center ${
                        sortPriority === "name"
                          ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-md"
                          : "bg-white dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-800 hover:border-slate-200"
                      }`}
                    >
                      🔤 A-Z Name
                    </button>
                  </div>
                </div>

                {/* Maximum Distance Radius */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4 ml-1">
                    Maximum Distance Radius
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {([null, 1, 2, 4] as (number | null)[]).map((dist) => (
                      <button
                        key={dist === null ? "any" : dist}
                        type="button" aria-pressed={maxDistance === dist}
                        onClick={() => {
                          if (dist !== null && !userLocation) {
                            toast.info("Allow location first, then choose a radius.");
                            onRequestLocation();
                            return;
                          }
                          setMaxDistance(dist);
                          triggerHaptic(10);
                        }}
                        className={`le-filter-chip px-2 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 text-center ${
                          maxDistance === dist
                            ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100 shadow-md"
                            : "bg-white dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-800 hover:border-slate-200"
                        }`}
                      >
                        {dist === null ? "Any" : `${dist} km`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Advanced Utility Filters */}
                <div className="flex flex-col gap-4">
                  <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] ml-1">
                    Refine Results
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      aria-pressed={showOnlyOpen} onClick={() => {
                        setShowOnlyOpen(!showOnlyOpen);
                        triggerHaptic(10);
                      }}
                      className={`le-filter-chip flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                        showOnlyOpen
                          ? "bg-green-500/10 text-green-600 border-green-500/30 shadow-inner"
                          : "bg-slate-50 dark:bg-slate-800/30 text-slate-400 border-slate-100 dark:border-slate-800"
                      }`}
                    >
                      <Clock
                        className={`w-5 h-5 ${showOnlyOpen ? "fill-current" : ""}`}
                      />
                      <span>
                        Open Now
                      </span>
                    </button>
                    <button
                      aria-pressed={minRating > 0} onClick={() => {
                        setMinRating(minRating > 0 ? 0 : 4);
                        triggerHaptic(10);
                      }}
                      className={`le-filter-chip flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                        minRating > 0
                          ? "bg-yellow-500/10 text-yellow-600 border-yellow-500/30 shadow-inner"
                          : "bg-slate-50 dark:bg-slate-800/30 text-slate-400 border-slate-100 dark:border-slate-800"
                      }`}
                    >
                      <Star
                        className={`w-5 h-5 ${minRating > 0 ? "fill-current" : ""}`}
                      />
                      <span>
                        4+ Stars
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {layoutMode === "list" ? (
        /* Gorgeous, Premium Responsive Shop List Layout */
        <div ref={mapListScrollRef} data-map-list-results className="flex-1 min-h-0 overflow-y-auto px-4 pb-28 pt-2 space-y-4">
          <div className="max-w-lg mx-auto flex flex-col gap-4">
            {/* Power User Quick Reorder & Favorites Shortcut Widget */}
            <Suspense fallback={null}>
              <QuickReorderWidget
                orders={orders || []}
                shops={shops}
                favorites={favorites}
                onQuickReorder={item=>{
                  const shop=shops.find(s=>s.id===item.shop_id);
                  if(!shop){toast.info("This shop is unavailable. Browse current menus.");return;}
                  toast.info("Review the current menu and price before adding again.");
                  onStoreInfo(shop.id);
                }}
              onSelectShop={(shop) => {
                onStoreInfo(shop.id);
              }}
              onViewAllFavorites={() => {
                setSelectedCategory("Favorites");
              }}
            />
            </Suspense>

            {!isOnline&&<OfflineShopDirectory/>}
            <div data-map-result-summary className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1 px-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {loadingShops ? "Checking local spots…" : fetchError ? (sortedShops.length ? `Showing ${sortedShops.length} verified spots` : "Shops unavailable") : `${sortedShops.length} ${sortedShops.length === 1 ? "shop" : "shops"}`}
              </span>
              <span className="text-[10px] font-black uppercase tracking-widest text-orange-600 dark:text-orange-400">
                {sortPriority === "rating"
                  ? "Rating"
                  : sortPriority === "distance"
                    ? userLocation ? "Nearest first" : "Location needed"
                    : "A–Z"}
              </span>
            </div>

            {fetchError&&<CatalogRecoveryActionCard message={fetchError} onRetry={onRetry}/>}
            {loadingShops && sortedShops.length===0 ? (
              <ScreenSkeleton label="Loading shops…" />
            ) : fetchError && sortedShops.length===0 ? null : sortedShops.length === 0 ? (
              <div className="bg-slate-50 dark:bg-slate-900/40 rounded-[32px] p-12 text-center border border-slate-100 dark:border-slate-800 animate-in fade-in duration-300">
                <SearchX className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                <h4 className="font-extrabold text-lg text-slate-900 dark:text-white tracking-tight mb-2">
                  No shops found
                </h4>
                <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                  We couldn't find any stores that match your search filters.
                  Try resetting your search query or expanding your category
                  selection.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("All");
                    setMinRating(0);
                    setMaxDistance(null);
                    setShowOnlyOpen(false);
                    triggerHaptic(10);
                  }}
                  className="mt-6 px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest shadow-md transition-all active:scale-[0.98] cursor-pointer"
                >
                  Discover All Local Spots
                </button>
              </div>
            ) : (
              sortedShops.map((shop) => {
                const isFollowing = favorites.includes(shop.id);
                const status = getMapShopStatus(shop);
                const outsidePickupArea = isOutsidePickupArea(shop);
                const locationUnknown=shop.distance===undefined;
                const browseOnly=outsidePickupArea || locationUnknown;
                // Verified distance from the location-scoped catalogue, never an invented GPS fallback.
                const distanceVal = typeof shop.distance === "number" && Number.isFinite(shop.distance)
                  ? shop.distance : null;

                return (
                  <div
                    key={shop.id}
                    onClick={() => {
                      setSelectedShopId(shop.id);
                      triggerHaptic(10);
                    }}
                    className={`group rounded-[32px] overflow-hidden border transition-all duration-300 flex flex-col cursor-pointer ${browseOnly
                      ? "bg-slate-50 dark:bg-slate-900/80 border-slate-300 dark:border-slate-700 shadow-none hover:border-slate-400"
                      : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 shadow-sm dark:shadow-none hover:border-slate-300/80 dark:hover:border-slate-600"}`}
                  >
                    <div className="h-44 relative overflow-hidden">
                      <BlurUpImage
                        src={shop.logo} fallbackKind="shop"
                        alt={shop.name}
                        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${browseOnly ? "grayscale-[0.85] saturate-[0.35]" : ""}`}
                        blurHash={`https://picsum.photos/seed/${shop.id}/10/10?blur=10`}
                      />
                      {browseOnly && (
                        <div aria-hidden="true" className="absolute inset-0 bg-white/50 dark:bg-slate-950/45 pointer-events-none" />
                      )}

                      {/* Distance Float Indicator */}
                      {distanceVal !== null && (
                        <div className={`absolute top-4 left-4 font-black text-[10px] uppercase tracking-wide px-2.5 py-1.5 rounded-xl shadow-md flex items-center gap-1 ${browseOnly ? "bg-white text-slate-900 border border-slate-300" : "bg-orange-600 text-white"}`}>
                          <Compass className="w-3 h-3" aria-hidden="true" />
                          <span>{distanceVal.toFixed(1)} km away</span>
                        </div>
                      )}

                      {/* Heart Follow Button Badge */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(shop.id);
                          triggerHaptic(10);
                        }}
                        aria-label={isFollowing?`Remove ${shop.name} from favourites`:`Add ${shop.name} to favourites`}
                        className="absolute top-4 right-4 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md size-10 rounded-full flex items-center justify-center shadow-md active:scale-[0.98] hover:scale-115 transition-all select-none cursor-pointer border border-slate-50 dark:border-slate-800 text-slate-400 hover:text-rose-500"
                      >
                        <Heart
                          className={`w-4 h-4 transition-all duration-300 ${isFollowing ? "text-rose-500 fill-rose-500 scale-110" : ""}`}
                        />
                      </button>

                      {/* Speed/Opening Overlays */}
                      <div className="absolute bottom-4 left-4 flex gap-1.5 flex-wrap">
                        {browseOnly ? (
                          <span className="bg-white text-slate-900 border border-slate-300 font-black text-[11px] whitespace-nowrap uppercase tracking-wide px-2 py-1 rounded-md shadow-sm">
                            {locationUnknown ? "Location needed · Browse only" : "Outside 4 km · Browse only"}
                          </span>
                        ) : status.isOpen ? (
                          <span className="bg-emerald-500 text-white font-black text-[10px] whitespace-nowrap uppercase tracking-wider px-2 py-1 rounded-md shadow-sm">
                            Open Now
                          </span>
                        ) : (
                          <span className="bg-slate-600 text-white font-black text-[10px] whitespace-nowrap uppercase tracking-wider px-2 py-1 rounded-md shadow-sm">
                            {status.message==="Hours unavailable"?"Hours unavailable":"Closed"}
                          </span>
                        )}
                        <span className="bg-[#fff0ea] leading-tight text-orange-700 font-black text-[10px] whitespace-nowrap uppercase tracking-wider px-2 py-1 rounded-md shadow-sm">
                          {shop.category}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex flex-col justify-between flex-grow">
                      <div>
                        <h4 className="font-sans font-black text-xl text-slate-900 dark:text-white tracking-tight leading-tight group-hover:text-orange-500 transition-colors line-clamp-1 break-all flex items-center gap-1.5">
                          <span className="text-xl shrink-0" role="img" aria-label={shop.category}>
                            {getShopCategoryIcon(shop.category)}
                          </span>
                          <span>{shop.name}</span>
                        </h4>
                        <p className="text-slate-400 dark:text-slate-500 text-[11px] mt-1 font-semibold truncate">
                          {shop.address}
                        </p>

                        {/* Stable Decision Metrics Row */}
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-bold mt-2.5 mb-2">
                          <div className="flex items-center gap-1 bg-amber-500/10 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-lg border border-amber-500/15">
                            <Star className="w-3 h-3 fill-current text-amber-500" />
                            <span>{shopRatingLabel(shop)}</span>
                          </div>
                        </div>
                      </div>

                      {shop.description && <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 mb-4 leading-relaxed font-semibold">{shop.description}</p>}

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onStoreInfo(shop.id);
                            triggerHaptic(10);
                          }}
                          className={`flex-grow py-3 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer ${browseOnly ? "bg-slate-600 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600" : "bg-slate-900 hover:bg-slate-850 dark:bg-orange-600 dark:hover:bg-orange-500"}`}
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>{browseOnly || !status.isOpen || !pickupOrderingEnabled() ? "Browse Menu Only" : "View Menu"}</span>
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedShopId(shop.id);
                            setLayoutMode("map");
                            triggerHaptic(10);
                          }}
                          className="px-4 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-750 dark:text-white rounded-2xl active:scale-[0.98] transition-all text-xs font-bold shrink-0 flex items-center gap-1.5 cursor-pointer"
                          title="View on Map"
                        >
                          <MapIcon className="w-4 h-4 shrink-0 text-orange-500" />
                          <span>On Map</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* Mobile-Optimized Map View with Fullscreen Toggle & Custom Z-Index Overlay Management */
        <div className={`transition-all duration-300 ${
          isMapFullscreen 
            ? "fixed inset-0 z-[1500] w-full h-[100dvh] bg-slate-950 flex flex-col overflow-hidden"
            : "flex-grow relative z-10 overflow-hidden dark:[&_.leaflet-tile-container]:invert dark:[&_.leaflet-tile-container]:hue-rotate-[180deg] dark:[&_.leaflet-tile-container]:brightness-[0.75] dark:[&_.leaflet-tile-container]:contrast-[1.2]"
        }`}>
          {!isOnline && (
            <div className="absolute inset-0 z-50 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500">
              <div className="size-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 mb-6 shadow-sm border border-slate-200 dark:border-slate-800">
                <WifiOff className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-black uppercase tracking-tight mb-2">
                Maps Unavailable
              </h3>
              <p className="text-sm text-slate-500 max-w-xs leading-relaxed">
                Interactive maps require an active data connection to stream
                tiles. Switch to List view to browse saved shops.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
                <button
                  onClick={() => {
                    setLayoutMode("list");
                    triggerHaptic(5);
                  }}
                  className="px-6 py-3.5 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg flex items-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <List className="w-4 h-4" />
                  Switch to List View
                </button>
                <button
                  onClick={onHome}
                  className="px-6 py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  Return Home
                </button>
              </div>
            </div>
          )}

          {/* Top Floating Controls Bar (Z-Index Strategy: 500/2000 above Leaflet panes) */}
          <div className="absolute top-4 left-3 right-3 z-[500] flex items-start justify-between pointer-events-none gap-2">
            {/* Interactive Map Legend Overlay - Pin Color Breakdown */}
            <div className="pointer-events-auto max-w-[calc(100vw-7rem)] sm:max-w-md">
              <MapLegend
                userLocation={userLocation}
                activeFilter={legendFilter}
                onSelectFilter={(f) => setLegendFilter(f)}
                shopCount={filteredShops.filter(shop=>getMapShopStatus(shop).isOpen).length}
                onFocusCustomer={() => {
                  if (!userLocation) {
                    onRequestLocation();
                  } else {
                    setSelectedShopId(null);setFocusRevision(x=>x+1);
                  }
                }}
                onFocusShop={filter => {
                  if (filteredShops.length > 0) {
                    const s=filteredShops.find(shop=>verifiedShopPoint(shop)&&getMapShopStatus(shop).isOpen===(filter==="shop"));
                    if(s){setSelectedShopId(s.id);setFocusRevision(x=>x+1);}
                  }
                }}

              />
              {!userLocation && !activeShopPoint && <p role="status" className="mt-2 w-fit rounded-lg bg-white/95 dark:bg-slate-900/95 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm">Showing launch area · Location not set</p>}
            </div>

            {/* Top-Right Custom UI Fullscreen Toggle & Navigation Controls */}
            <div className="flex items-center gap-2 pointer-events-auto shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsMapFullscreen(!isMapFullscreen);
                  triggerHaptic(10);
                }}
                className={`px-3 py-2.5 rounded-2xl border shadow-xl backdrop-blur-md transition-all flex items-center gap-2 font-black text-xs active:scale-[0.98] cursor-pointer ${
                  isMapFullscreen
                    ? "bg-orange-600 text-white border-orange-500 shadow-orange-500/30 ring-2 ring-orange-400/50"
                    : "bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 border-slate-200/60 dark:border-slate-800/60 hover:border-orange-500"
                }`}
                title={isMapFullscreen ? "Exit Fullscreen Mode" : "Expand Fullscreen Mode"}
              >
                {isMapFullscreen ? (
                  <>
                    <Minimize2 className="w-4 h-4 text-white shrink-0 animate-pulse" />
                    <span className="hidden sm:inline font-black uppercase tracking-wider text-[10px]">Exit Fullscreen</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4 text-orange-500 shrink-0" />
                    <span className="hidden sm:inline font-bold uppercase tracking-wider text-[10px]">Fullscreen</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <Suspense fallback={<div className="h-full w-full bg-slate-100 dark:bg-slate-900 animate-pulse" aria-label="Loading explore map" />}>
            <ExploreMapCanvas mapCenter={mapCenter} focusRevision={focusRevision} isMapFullscreen={isMapFullscreen} userLocation={userLocation}
              maxDistance={maxDistance} activeProximityRiders={[]} legendFilter={legendFilter}
              filteredShops={filteredShops} favorites={favorites} setSelectedShopId={setSelectedShopId}
              triggerHaptic={triggerHaptic} />
          </Suspense>

          {/* Compact Map Overlay: Floating Bottom-Right Action Menu (Z-Index Strategy: 600) */}
          <div className="absolute bottom-24 right-4 z-[600] flex flex-col items-end gap-2.5 pointer-events-none">
            {/* Primary Action Trigger: Expand Compact Filters Overlay */}
            <button
              type="button"
              onClick={() => {
                setIsMapOverlayMenuOpen(true);
                triggerHaptic(10);
              }}
              className="bg-slate-900/95 dark:bg-slate-900/95 text-white backdrop-blur-xl px-4 py-3 rounded-full shadow-xl flex items-center gap-2 border border-slate-700/60 font-black text-xs active:scale-[0.98] transition-all cursor-pointer pointer-events-auto hover:bg-slate-800"
            >
              <Search className="w-4 h-4 text-orange-400 shrink-0" />
              <span>Search & filters</span>
              {(searchQuery || selectedCategory !== "All" || showOnlyOpen || maxDistance !== null) && (
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse border border-white"></span>
              )}
            </button>

            {/* Quick Action Column */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  setLayoutMode("list");
                  triggerHaptic(10);
                }}
                className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md size-11 rounded-full shadow-xl text-slate-700 dark:text-slate-200 hover:text-orange-500 flex items-center justify-center transition-all cursor-pointer active:scale-[0.98] border border-slate-200/60 dark:border-slate-800/60"
                ref={mapListButtonRef} title="Switch to List View"
              >
                <List className="w-4.5 h-4.5 text-orange-600 dark:text-orange-400" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedShopId(null);
                  if(userLocation)setFocusRevision(x=>x+1);else onRequestLocation();
                  triggerHaptic(10);
                }}
                className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md size-11 rounded-full shadow-xl text-slate-700 dark:text-slate-200 hover:text-orange-500 flex items-center justify-center transition-all cursor-pointer active:scale-[0.98] border border-slate-200/60 dark:border-slate-800/60"
                title="Center My Location"
              >
                <LocateFixed className="w-4.5 h-4.5 text-blue-500" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onHome();
                  triggerHaptic(10);
                }}
                className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md size-11 rounded-full shadow-xl text-slate-700 dark:text-slate-200 hover:text-orange-500 flex items-center justify-center transition-all cursor-pointer active:scale-[0.98] border border-slate-200/60 dark:border-slate-800/60"
                title="Return Home"
              >
                <Home className="w-4.5 h-4.5 text-slate-600 dark:text-slate-300" />
              </button>
            </div>
          </div>

          {/* Compact Map Overlay Drawer Modal */}
          <AnimatePresence>
            {isMapOverlayMenuOpen && (
              <div className="fixed inset-0 z-[2000] bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 animate-in fade-in duration-200">
                <motion.div
                  initial={{ opacity: 0, y: 40, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 40, scale: 0.95 }}
                  className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-[32px] p-5 shadow-xl border border-slate-200 dark:border-slate-800 flex flex-col gap-4 max-h-[80vh] overflow-y-auto"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-orange-500" />
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-tight">
                        Map Filters & Search
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsMapOverlayMenuOpen(false)}
                      className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-all cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Search Input */}
                  <div className="le-search-shell bg-slate-100 dark:bg-slate-800/80 flex items-center px-4 py-2 border border-slate-200/60 dark:border-slate-700/60">
                    <Search className="w-4 h-4 text-orange-500 mr-2.5 shrink-0" />
                    <input
                      type="text"
                      aria-label="Search map" placeholder="Search shops"
                      className="w-full bg-transparent outline-none text-xs font-bold dark:text-white placeholder:text-slate-400"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="text-xs text-slate-400 hover:text-slate-600 font-bold ml-1"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {/* Category Chips */}
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">
                      Filter Category
                    </p>
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto no-scrollbar">
                      {categories.map((cat) => (
                        <button
                          key={cat}
                          type="button" aria-pressed={selectedCategory === cat}
                          onClick={() => {
                            if(cat==="Nearby"&&!userLocation){toast.info("Check location to find nearby shops.");onRequestLocation();return;}
                            setSelectedCategory(cat);
                            triggerHaptic(10);
                          }}
                          className={`le-filter-chip px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border ${
                            selectedCategory === cat
                              ? "bg-orange-600 text-white border-orange-500 shadow-md"
                              : "bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 border-slate-200/60 dark:border-slate-700/60"
                          }`}
                        >
                          {getCategorySlang(cat, language)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Proximity Radius Chips */}
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">
                      Radius Limit
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {([null, 1, 2, 4] as (number | null)[]).map((dist) => (
                        <button
                          key={dist === null ? "rad-any" : `rad-${dist}`}
                          type="button" aria-pressed={maxDistance === dist}
                          onClick={() => {
                            if (dist !== null && !userLocation) {
                              toast.info("Allow location first, then choose a radius.");
                              onRequestLocation();
                              return;
                            }
                            setMaxDistance(dist);
                            triggerHaptic(10);
                          }}
                          className={`le-filter-chip py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border text-center ${
                            maxDistance === dist
                              ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900"
                              : "bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 border-slate-200/60 dark:border-slate-700/60"
                          }`}
                        >
                          {dist === null ? "Any" : `${dist}km`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick Toggles */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      aria-pressed={showOnlyOpen} onClick={() => {
                        setShowOnlyOpen(!showOnlyOpen);
                        triggerHaptic(10);
                      }}
                      className={`le-filter-chip py-2.5 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                        showOnlyOpen
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                          : "bg-slate-50 dark:bg-slate-800/40 text-slate-400 border-slate-200/60 dark:border-slate-800"
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Open Now Only</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={minRating > 0} onClick={() => {
                        setMinRating(minRating > 0 ? 0 : 4);
                        triggerHaptic(10);
                      }}
                      className={`le-filter-chip py-2.5 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                        minRating > 0
                          ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                          : "bg-slate-50 dark:bg-slate-800/40 text-slate-400 border-slate-200/60 dark:border-slate-800"
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      <span>4+ Stars Only</span>
                    </button>
                  </div>

                  {/* Apply / Close Button */}
                  <button
                    type="button"
                    onClick={() => setIsMapOverlayMenuOpen(false)}
                    className="w-full py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg transition-all active:scale-[0.98] cursor-pointer mt-1"
                  >
                    View Map Results ({filteredShops.length} spots)
                  </button>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Bottom Sheet */}
      <AnimatePresence>
        {selectedShopId && activeShop && (
          <motion.div
            role="region" aria-label={`Selected shop: ${activeShop.name}`}
            onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();setSelectedShopId(null);}}}
            initial={reduceMapMotion?false:{ y: "100%" }}
            animate={{ y: 0 }}
            exit={reduceMapMotion?undefined:{ y: "100%" }}
            transition={reduceMapMotion?{duration:0}:{ type: "spring", damping: 25, stiffness: 200 }}
            className="absolute bottom-0 left-0 right-0 z-[2000] bg-white dark:bg-slate-950 rounded-t-[32px] bottom-sheet p-6 pb-24 max-h-[85dvh] overflow-y-auto overscroll-contain"
          >
            <div className="relative flex min-h-11 w-full items-start justify-center">
              <span aria-hidden="true" className="mt-1.5 h-1.5 w-12 rounded-full bg-gray-200 dark:bg-slate-700"/>
              <button ref={shopSheetCloseRef} type="button" aria-label="Close selected shop"
                onClick={()=>setSelectedShopId(null)}
                className="absolute right-0 top-0 grid min-h-[44px] min-w-[44px] place-items-center rounded-full bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-orange-600"
              >
                <X className="w-5 h-5" aria-hidden="true"/>
              </button>
            </div>

            <div className="flex justify-between items-start mb-4">
              <div className="flex gap-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-md">
                  <BlurUpImage
                    src={activeShop.logo} fallbackKind="shop"
                    alt={activeShop.name}
                    className="w-full h-full"
                    blurHash={`https://picsum.photos/seed/${activeShop.id}/10/10?blur=10`}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      {activeShop.name}
                    </h3>
                    {favorites.includes(activeShop.id) && (
                      <Heart className="w-4 h-4 text-red-500 fill-current" />
                    )}
                  </div>
                  <p className="text-gray-500 dark:text-slate-400 text-sm font-medium">
                    {activeShop.category} • {activeShop.address}
                  </p>
                  <div className="flex items-center mt-1">
                    <Star className="w-4 h-4 text-orange-500 fill-orange-500" />
                    <span className="text-sm font-bold ml-1 dark:text-white">
                      {shopRatingLabel(activeShop)}
                    </span>
                    {typeof activeShop.distance==="number" && Number.isFinite(activeShop.distance) && (
                      <>
                        <span className="text-gray-300 dark:text-slate-700 mx-2">•</span>
                        <span className="text-xs text-orange-600 dark:text-orange-400 font-extrabold uppercase tracking-wide">
                          📍 {activeShop.distance.toFixed(1)} km away
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button type="button" aria-pressed={favorites.includes(activeShop.id)}
                aria-label={`${favorites.includes(activeShop.id)?"Remove":"Add"} ${activeShop.name} ${favorites.includes(activeShop.id)?"from":"to"} favourites`}
                onClick={() => toggleFavorite(activeShop.id)}
                className={`min-h-[44px] min-w-[44px] shrink-0 grid place-items-center p-2 rounded-full transition-all active:scale-[0.98] cursor-pointer ${favorites.includes(activeShop.id) ? "bg-red-50 dark:bg-red-500/10 text-red-500" : "bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500"}`}
              >
                <Heart
                  className={`w-5 h-5 ${favorites.includes(activeShop.id) ? "text-red-500 fill-current" : ""}`} />
              </button>
            </div>
            <button type="button" onClick={()=>onStoreInfo(activeShop.id)} aria-label={`View menu at ${activeShop.name}`}
              className="le-product-action flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-50 text-orange-800 dark:bg-orange-950 dark:text-orange-200 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-orange-600">
              <BookOpen className="size-4" aria-hidden="true"/>View menu
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
