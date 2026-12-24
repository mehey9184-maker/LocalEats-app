import React from "react";
import {
  ArrowLeft,
  User,
  Moon,
  Sun,
  Shield,
  HelpCircle,
  LogOut,
  ShoppingBag,
  Store,
  ChevronRight,
  Wifi,
  Smartphone,
  BellRing,
  Info,
  Repeat,
} from "lucide-react";
import { UserProfile } from "../types";
import { LocalAvatarBadge } from "../components/LocalAvatar";

interface SettingsScreenProps {
  userProfile: UserProfile;
  avatarUid?:string;
  signedIn?:boolean;
  setUserProfile?: (profile: any) => void;
  forcedTheme?: string;
  onSetForcedTheme?: (theme: any) => void;
  onBack: () => void;
  onLogout: () => void;
  onProfile: () => void;
  onOrderHistory: () => void;
  onAdminOrders?: () => void;
  onShopDashboard?: () => void;
  onContactUs?: () => void;
  onUpdateProfile?: (updates: any, optimistic?: boolean, cb?: () => void) => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  systemTheme?:boolean;
  onUseSystemTheme?:()=>void;
  systemDataSaver?:boolean;
  onUseSystemDataSaver?:()=>void;
  orderAgainEnabled?:boolean;
  onToggleOrderAgain?:()=>void;
  hapticEnabled?:boolean;
  onToggleHaptic?:()=>void;
  dataSaverEnabled?: boolean;
  onToggleDataSaver?: () => void;
  triggerHaptic?: (duration?: number) => void;
  isOnline?: boolean;
  onSubscribeToPush?: () => Promise<boolean>;
  nearbyShopAlerts?: boolean;
  onNearbyShopAlertsChange?: (enabled:boolean)=>void;
  [key: string]: any;
}

/** Customer notification preference; no developer test controls. */
function CustomerNotificationSettings({onEnable}: {onEnable: () => Promise<boolean>}) {
  const [permission, setPermission] = React.useState<string>("checking");
  const [busy, setBusy] = React.useState(false);
  const [status, setStatus] = React.useState("");

  React.useEffect(() => {
    const refresh = () => setPermission(
      typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported"
    );
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const enable = async () => {
    if (busy) return;
    if (typeof Notification !== "undefined" && Notification.permission === "denied") {
      setPermission("denied");
      setStatus("Allow notifications in your browser or device settings, then check permission. You can still track orders here.");
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      // The parent handles explicit user consent and account-scoped registration.
      const connected = await onEnable();
      const allowed = typeof Notification !== "undefined" && Notification.permission === "granted";
      setPermission(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
      setStatus(connected
        ? "Device registered for pickup alerts. Your Orders page remains the source of truth."
        : allowed
          ? "Browser permission is allowed, but device registration is not yet confirmed. Check Orders for status."
          : "You can enable notifications in your browser settings anytime. Orders will still show updates.");
    } catch {
      setStatus("Notification registration is unavailable. Order updates remain in Orders.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Pickup notification settings" className="le-radius-card rounded-3xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800 p-4 space-y-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400">
          <BellRing className="w-5 h-5" aria-hidden="true"/>
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Pickup notifications</h2>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {permission === "granted"
              ? "Browser alerts allowed · automatically enabled when registered"
              : permission === "denied" ? "Blocked in browser settings"
              : permission === "default" ? "Enable when you are ready"
              : "Browser alerts unavailable"}
          </p>
        </div>
      </div>
      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
        {permission === "denied" ? "Allow notifications in your browser or device settings, then check permission." : "Notifications are optional."} Your order status is always available in Orders.
      </p>
      <button type="button" onClick={() => { void enable(); }} disabled={busy || permission === "unsupported"}
        className="min-h-11 rounded-xl bg-orange-600 text-white px-4 py-2 text-xs font-bold disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500">
        {busy ? "Connecting…" : permission === "granted" ? "Reconnect order alerts" : permission === "denied" ? "Check permission" : "Enable order alerts"}
      </button>
      {status && <p role="status" aria-live="polite" className="text-xs text-slate-700 dark:text-slate-200">{status}</p>}
    </section>
  );
}

export function SettingsScreen({
  userProfile,
  avatarUid,
  signedIn=Boolean(avatarUid),
  onBack,
  onLogout,
  onProfile,
  onOrderHistory,
  onAdminOrders,
  onShopDashboard,
  onContactUs,
  isDarkMode,
  onToggleDarkMode,
  dataSaverEnabled,
  onToggleDataSaver,
  systemTheme,
  onUseSystemTheme,
  systemDataSaver,
  onUseSystemDataSaver,
  orderAgainEnabled,
  onToggleOrderAgain,
  hapticEnabled,
  onToggleHaptic,
  triggerHaptic,
  isOnline = true,
  onSubscribeToPush,
  nearbyShopAlerts,
  onNearbyShopAlertsChange,
}: SettingsScreenProps) {
  const isAdmin = userProfile?.role === "admin" || userProfile?.is_admin === true;
  const isMerchant = userProfile?.role === "merchant" || userProfile?.role === "shop_owner" || userProfile?.is_vendor === true;

  const handleAction = (cb?: () => void) => {
    if (triggerHaptic) triggerHaptic(10);
    if (cb) cb();
  };

  const displayName = signedIn ? (userProfile?.fullName || userProfile?.name || "Local Foodie") : "Browsing as guest";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-24">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3.5 flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to previous screen"
            className="min-h-11 min-w-11 grid place-items-center shrink-0 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="le-customer-page-title text-slate-900 dark:text-white flex items-center gap-2">
              App Settings
            </h1>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Preferences and controls</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Profile Card Summary */}
        <button
          type="button"
          onClick={() => handleAction(onProfile)}
          aria-label={signedIn?`Edit profile for ${displayName}`:"Sign in to manage your account"}
          className="le-radius-card w-full text-left p-4 rounded-3xl focus-visible:outline-2 focus-visible:outline-orange-500 focus-visible:outline-offset-2 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-sm flex items-center justify-between cursor-pointer hover:border-orange-300 dark:hover:border-orange-700 transition"
        >
          <div className="flex items-center gap-3.5">
            <LocalAvatarBadge uid={avatarUid} name={displayName}/>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {displayName}
              </h3>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {signedIn?"Edit your personal details":"Sign in to track orders and manage your account"}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </button>

        {/* Preferences Section */}
        <div>
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 px-1">
            Display & data
          </h2>
          <div className="le-radius-card bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-3xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-700/50">
            {/* Dark Mode Toggle */}
            <div className="p-4 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                  {isDarkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Dark Mode
                  </h4>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {systemTheme ? "Follows your device" : "Custom appearance"}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {onUseSystemTheme && systemTheme===false && <button type="button" className="min-h-11 px-2 text-xs font-semibold text-orange-700 dark:text-orange-300" onClick={onUseSystemTheme} aria-label="Follow device appearance">Auto</button>}
              <button
                type="button"
                role="switch"
                aria-label="Dark Mode"
                aria-checked={!!isDarkMode}
                onClick={onToggleDarkMode}
                className={`w-12 h-6 rounded-full transition-colors relative p-0.5 before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] ${
                  isDarkMode ? "bg-orange-500" : "bg-slate-300 dark:bg-slate-600"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform ${
                    isDarkMode ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </button></div>
            </div>

            {/* Data Saver Mode */}
            {onToggleDataSaver && (
              <div className="p-4 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Data Saver Mode
                    </h4>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {systemDataSaver ? "Follows your device" : "Choose whether to show photos"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {onUseSystemDataSaver && systemDataSaver===false && <button type="button" className="min-h-11 px-2 text-xs font-semibold text-orange-700 dark:text-orange-300" onClick={onUseSystemDataSaver} aria-label="Use device data preference">Auto</button>}
                <button
                  type="button"
                  role="switch"
                  aria-label="Data Saver Mode"
                  aria-checked={!!dataSaverEnabled}
                  onClick={onToggleDataSaver}
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] ${
                    dataSaverEnabled ? "bg-orange-500" : "bg-slate-300 dark:bg-slate-600"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      dataSaverEnabled ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button></div>
              </div>
            )}
            {[
              {label:"Order again",detail:"Show previously collected meals",enabled:orderAgainEnabled,toggle:onToggleOrderAgain,Icon:Repeat},
              {label:"Touch feedback",detail:"Subtle vibration on supported phones",enabled:hapticEnabled,toggle:onToggleHaptic,Icon:Smartphone},
            ].filter(row=>row.toggle).map(({label,detail,enabled,toggle,Icon})=>(
              <label key={label} className="p-4 flex min-h-[64px] items-center justify-between gap-3 cursor-pointer">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300"><Icon className="w-5 h-5"/></span>
                  <span className="min-w-0"><span className="block text-sm font-bold">{label}</span><span className="block text-xs font-medium text-slate-600 dark:text-slate-300">{detail}</span></span>
                </span>
                <input type="checkbox" aria-label={label} checked={!!enabled} onChange={toggle} className="h-5 w-5 shrink-0 accent-orange-600" />
              </label>
            ))}
          </div>
        </div>

        {/* Customer-facing notification preference; no test controls. */}
        {(onSubscribeToPush||onNearbyShopAlertsChange)&&<section aria-label="Notifications preferences" className="space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">Notifications</h2>
          {onSubscribeToPush && <CustomerNotificationSettings onEnable={onSubscribeToPush} />}
          {onNearbyShopAlertsChange&&<label className="flex min-h-[44px] items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
            <span><span className="block text-sm font-semibold">New shops within 4 km</span><span className="block text-xs font-medium text-slate-600 dark:text-slate-300">Show new nearby listings while LocalEats is open.</span></span>
            <input type="checkbox" checked={nearbyShopAlerts??false} className="h-5 w-5 shrink-0 accent-orange-600" onChange={event=>onNearbyShopAlertsChange(event.target.checked)}/>
          </label>}
        </section>}

        {/* Shortcuts / Navigation */}
        <div>
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 px-1">
            Help & tools
          </h2>
          <div className="le-radius-card bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-3xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-700/50">
            {onShopDashboard && (
              <button
                onClick={() => handleAction(onShopDashboard)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/30 transition text-left"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Merchant Portal
                    </h4>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Open the separate merchant dashboard
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400" />
              </button>
            )}

            {isAdmin && onAdminOrders && (
              <button
                onClick={() => handleAction(onAdminOrders)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/30 transition text-left"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Admin Dispatch & Diagnostics
                    </h4>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      System overview & master dispatch
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400" />
              </button>
            )}

            {onContactUs && (
              <button
                onClick={() => handleAction(onContactUs)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/30 transition text-left"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Help & Support
                    </h4>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Get help with an order or send feedback
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400" />
              </button>
            )}
          </div>
        </div>

        <section className="le-radius-card rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <h3 className="font-bold text-sm">Privacy & data choices</h3>
          <button type="button" onClick={()=>window.dispatchEvent(new Event("localeats_open_privacy_notice"))} className="block min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300">Review privacy information</button>
          <button type="button" onClick={()=>window.dispatchEvent(new Event("localeats_open_cookie_preferences"))} className="block min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300">Cookie preferences</button>
        </section>
        {/* Logout */}
        {signedIn && <button
          onClick={() => handleAction(onLogout)}
          className="w-full p-4 rounded-3xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-950/50 transition"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>}
      </div>
    </div>
  );
}
