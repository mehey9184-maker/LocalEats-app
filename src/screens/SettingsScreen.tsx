import React from "react";
import {CustomerPromise} from "../components/CustomerPromise";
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
import {CUSTOMER_RELEASE,CUSTOMER_RELEASE_HISTORY} from "../services/customerRelease";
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
  onDisableOrderAlerts?:()=>Promise<boolean>;
  orderAlertsDisabled?:boolean;orderAlertsOffConfirmed?:boolean;orderAlertsConnected?:boolean;
  nearbyShopAlerts?: boolean;
  onNearbyShopAlertsChange?: (enabled:boolean)=>void;
  [key: string]: any;
}

/** Customer notification preference; no developer test controls. */
function CustomerNotificationSettings({onEnable,onDisable,disabled=false,offConfirmed=false,connected=false}: {onEnable: () => Promise<boolean>;onDisable?:()=>Promise<boolean>;disabled?:boolean;offConfirmed?:boolean;connected?:boolean}) {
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

  const disable=async()=>{if(busy||!onDisable)return;setBusy(true);setStatus("");try{const confirmed=await onDisable();setStatus(confirmed?"Pickup alerts turned off on this device. Orders remain available.":"Alert shutdown not fully confirmed. Automatic registration is stopped here. Retry or block alerts in your browser settings.");}catch{setStatus("Alert shutdown not confirmed. Check browser or device settings.");}finally{setBusy(false);}};
  return (
    <section aria-label="Pickup notification settings" className="le-radius-card rounded-3xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800 p-4 space-y-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400">
          <BellRing className="w-5 h-5" aria-hidden="true"/>
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Pickup notifications</h2>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {disabled ? offConfirmed?"Pickup alerts off on this device":"Opt-out requested · checking confirmation" : connected&&permission==="granted" ? "Pickup alerts connected" : permission === "granted"
              ? "Browser permission allowed · connection not confirmed"
              : permission === "denied" ? "Blocked in browser settings"
              : permission === "default" ? "Enable when you are ready"
              : "Browser alerts unavailable"}
          </p>
        </div>
      </div>
      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
        {permission === "denied" ? "Allow notifications in your browser or device settings, then check permission." : "Notifications are optional. Manage pickup alerts for this account and device, or block LocalEats alerts in your browser settings."} Your order status is always available in Orders.
      </p>
      <button type="button" onClick={() => { void enable(); }} disabled={busy || permission === "unsupported"}
        className="min-h-11 rounded-xl bg-orange-600 text-white px-4 py-2 text-xs font-bold disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500">
        {busy ? "Working…" : disabled?"Enable order alerts":permission === "granted" ? "Reconnect order alerts" : permission === "denied" ? "Check permission" : "Enable order alerts"}
      </button>
      {onDisable&&(!disabled||!offConfirmed)&&<button type="button" disabled={busy} onClick={()=>void disable()} className="ml-2 min-h-11 rounded-xl border border-slate-300 px-4 text-xs font-semibold disabled:opacity-50 dark:border-slate-600">{disabled?"Retry turning off":"Turn off pickup alerts"}</button>}
      {status && <p role="status" aria-live="polite" className="text-xs text-slate-700 dark:text-slate-200">{status}</p>}
    </section>
  );
}

/** Whole row is the touch target; painted capsule stays proportional. */
function PreferenceSwitch({label,detail,enabled,onToggle,Icon}:{label:string;detail:string;enabled:boolean;onToggle?:()=>void;Icon:React.ComponentType<{className?:string}>}){
  return <button type="button" role="switch" aria-label={label} aria-checked={enabled} onClick={onToggle}
    className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-orange-600 motion-reduce:transition-none">
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300"><Icon className="size-5"/></span>
    <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-900 dark:text-white">{label}</span><span className="block text-xs font-medium text-slate-600 dark:text-slate-300">{detail}</span></span>
    <span aria-hidden="true" className={`relative flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 motion-reduce:transition-none ${enabled?"bg-orange-600":"bg-slate-300 dark:bg-slate-600"}`}>
      <span className={`size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out motion-reduce:transition-none ${enabled?"translate-x-5":"translate-x-0"}`}/>
    </span>
  </button>;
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
  onDisableOrderAlerts,orderAlertsDisabled,orderAlertsOffConfirmed,orderAlertsConnected,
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
              {signedIn ? "App Settings" : "Profile & settings"}
            </h1>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Manage your preferences</p>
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
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <LocalAvatarBadge uid={avatarUid} name={displayName}/>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white break-words [overflow-wrap:anywhere]">
                {displayName}
              </h3>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {signedIn?"Edit your personal details":"Sign in to track orders and manage your account"}
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 shrink-0 text-slate-400" aria-hidden="true"/>
        </button>

        {/* Preferences Section */}
        <div>
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5 px-1">
            Display & data
          </h2>
          <div className="le-radius-card bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-3xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-700/50">
            <PreferenceSwitch label="Dark Mode" detail={isDarkMode?"Dark appearance":"Light appearance"} enabled={!!isDarkMode} onToggle={onToggleDarkMode} Icon={isDarkMode?Moon:Sun}/>
            {onToggleDataSaver && <div>
              <PreferenceSwitch label="Data Saver Mode" detail={systemDataSaver?"Follows your device":"Photos on request when enabled"} enabled={!!dataSaverEnabled} onToggle={onToggleDataSaver} Icon={Smartphone}/>
              {onUseSystemDataSaver&&systemDataSaver===false&&<button type="button" className="ml-14 mb-1 min-h-11 px-2 text-xs font-semibold text-orange-700 dark:text-orange-300" onClick={onUseSystemDataSaver} aria-label="Use device data preference">Use device setting</button>}
            </div>}
            {onToggleOrderAgain&&<PreferenceSwitch label="Order again" detail="Show previously collected meals" enabled={!!orderAgainEnabled} onToggle={onToggleOrderAgain} Icon={Repeat}/>}
            {onToggleHaptic&&<PreferenceSwitch label="Touch feedback" detail="Gentle vibration on supported phones" enabled={!!hapticEnabled} onToggle={onToggleHaptic} Icon={Smartphone}/>}
          </div>
        </div>

        {/* Customer-facing notification preference; no test controls. */}
        {(onSubscribeToPush||onNearbyShopAlertsChange)&&<section aria-label="Notifications preferences" className="space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">Notifications</h2>
          {onSubscribeToPush && <CustomerNotificationSettings onEnable={onSubscribeToPush} onDisable={onDisableOrderAlerts} disabled={orderAlertsDisabled} offConfirmed={orderAlertsOffConfirmed} connected={orderAlertsConnected} />}
          {onNearbyShopAlertsChange&&<label className="flex min-h-[44px] items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
            <span><span className="block text-sm font-semibold">Shop updates</span><span className="block text-xs font-medium text-slate-600 dark:text-slate-300">New nearby shops and favourite-shop meals or reopening. At most once a week, 08:00–20:00, while LocalEats is open.</span></span>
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
        <CustomerPromise/>
        <details className="border-t border-slate-200 dark:border-slate-700 px-1">
          <summary className="min-h-12 flex items-center justify-between gap-3 cursor-pointer rounded-lg text-sm font-semibold list-none focus-visible:outline-2 focus-visible:outline-orange-600">
            <span>What's new</span><span className="flex shrink-0 items-center gap-2 text-xs text-slate-600 dark:text-slate-300">v{CUSTOMER_RELEASE.version}<ChevronRight className="size-4" aria-hidden="true"/></span>
          </summary>
          <div className="space-y-4 pb-4">
            {CUSTOMER_RELEASE_HISTORY.map(release=><div key={release.version}>
              <h4 className="text-sm font-bold">Version {release.version}</h4>
              <ul className="mt-1 space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">{release.changes.map(change=><li key={change}>• {change}</li>)}</ul>
            </div>)}
          </div>
        </details>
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
