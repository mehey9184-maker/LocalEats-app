import {ENTRY_CHANGED} from "../services/entryConsent";
import React, { useState, useEffect } from "react";
import { Cookie, ShieldCheck, Settings, Check, X, Info, Lock } from "lucide-react";

export interface CookiePreferences {
  essential: boolean; // Always true
  analytics: boolean; // Usage & performance metrics
  persistence: boolean; // Optional on-device basket recovery
  personalization: boolean; // Recommended local food & shops
}

const DEFAULT_PREFERENCES: CookiePreferences = {
  essential: true,
  analytics: false,
  persistence: false,
  personalization: false,
};

export const CookieConsentBanner = ({enabled=true,onDismiss}:{enabled?:boolean;onDismiss?:()=>void}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [saveError,setSaveError]=useState("");
  const [preferences, setPreferences] = useState<CookiePreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {

    try {
      const saved = localStorage.getItem("localeats_cookie_preferences");
      if (!saved) {
        // Show banner after short delay for non-intrusive entry
        const timer = enabled ? setTimeout(() => setIsVisible(true), 1200) : undefined;
        return () => {if(timer!==undefined)clearTimeout(timer);};
      } else {
        const parsed=JSON.parse(saved);
        if(!parsed || (parsed.version!==undefined&&parsed.version!==1) || parsed.essential!==true || !['analytics','persistence','personalization'].every(key=>typeof parsed[key]==='boolean'))
          throw new Error('Saved cookie choices are invalid.');
        setPreferences(parsed);
        setIsVisible(false);
        onDismiss?.();
      }
    } catch (e) {
      console.warn("Could not read cookie preferences:", e);
      setIsVisible(enabled);
    }
  }, [enabled,onDismiss]);
  useEffect(()=>{
    const open=()=>{setSaveError("");try{const raw=localStorage.getItem("localeats_cookie_preferences");if(raw){const parsed=JSON.parse(raw);if(parsed?.essential===true&&["analytics","persistence","personalization"].every(k=>typeof parsed[k]==="boolean"))setPreferences(parsed);}}catch{}setShowSettingsModal(true);};
    window.addEventListener("localeats_open_cookie_preferences",open);
    return()=>window.removeEventListener("localeats_open_cookie_preferences",open);
  },[]);

  const savePreferences = (prefs: CookiePreferences) => {
    try {
      localStorage.setItem("localeats_cookie_preferences", JSON.stringify({...prefs,version:1}));
      setPreferences(prefs);
      setSaveError("");
      setIsVisible(false);
      setShowSettingsModal(false);
      window.dispatchEvent(new Event(ENTRY_CHANGED));
      onDismiss?.();
    } catch (e) {
      setSaveError("Your choices were not saved. Try again when browser storage is available.");
    }
  };

  const handleAcceptAll = () => {
    savePreferences({
      essential: true,
      analytics: true,
      persistence: true,
      personalization: true,
    });
  };

  const handleEssentialOnly = () => {
    savePreferences({
      essential: true,
      analytics: false,
      persistence: false,
      personalization: false,
    });
  };

  if ((!enabled || !isVisible) && !showSettingsModal) return null;

  return (
    <>
      {/* Floating Bottom Cookie Banner */}
      {enabled && isVisible && !showSettingsModal && (
        <div 
          id="cookie-consent-banner"
          className="le-onboarding-steady le-polish-dialog le-polish-cookie fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-[998] bg-slate-900/95 dark:bg-slate-950/98 backdrop-blur-xl text-white p-4 sm:p-5 rounded-3xl shadow-2xl border border-slate-800 animate-in slide-in-from-bottom-5 duration-300"
        >
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-orange-500/15 text-orange-400 rounded-2xl shrink-0">
              <Cookie className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-[17px] font-bold text-slate-100 flex items-center gap-1.5">
                  Cookie choices
                </h4>
                <button
                  type="button"
                  onClick={handleEssentialOnly}
                  className="text-slate-400 hover:text-white min-h-[44px] min-w-[44px] grid place-items-center rounded-full transition-colors cursor-pointer"
                  title="Use essential cookies only" aria-label="Use essential cookies only"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[13px] text-slate-200 leading-relaxed">
                Cookies keep you signed in. Accept all to remember your cart, improve the app and personalize recommendations.
              </p>
            </div>
          </div>

          {saveError&&<p role="alert" className="mt-2 text-xs text-red-200">{saveError}</p>}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleAcceptAll}
              className="le-polish-primary min-h-[44px] bg-[#c2410c] text-white font-semibold text-[13px] px-2 rounded-xl shadow-md transition-all active:scale-[0.98] cursor-pointer text-center"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={handleEssentialOnly}
              className="le-polish-secondary min-h-[44px] bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-[13px] px-2 rounded-xl transition-all cursor-pointer"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="le-polish-secondary col-span-2 min-h-[44px] px-3 py-2 text-slate-200 text-[13px] font-semibold rounded-xl transition-all cursor-pointer flex items-center justify-center"
              title="See cookie options"
            >
              <Settings className="w-4 h-4" aria-hidden="true" /> <span className="ml-1">See options</span>
            </button>
          </div>
        </div>
      )}

      {/* Granular Preferences Modal */}
      {showSettingsModal && (
        <div className="le-onboarding-overlay fixed inset-0 z-[1000] bg-slate-950/45 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="le-onboarding-steady le-polish-dialog le-polish-settings bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden rounded-3xl le-polish-inset py-4 shadow-2xl gap-3 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-orange-500/10 text-orange-500 rounded-xl">
                  <Cookie className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold">
                    Cookie & Data Preferences
                  </h3>
                  <p className="text-[13px] text-slate-600 dark:text-slate-300 font-medium">
                    Choose what you want to share
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {setSaveError("");setShowSettingsModal(false);}}
                aria-label="Close cookie options"
                className="min-h-[44px] min-w-[44px] grid place-items-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain pr-1">
              {/* Category 1: Essential Cookies */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="text-[14px] font-semibold">Essential Cookies</span>
                    <span className="whitespace-nowrap text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-md">Required</span>
                  </div>
                  <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    Keep you signed in and help orders work securely.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Essential cookies (required)"
                  checked={true}
                  disabled
                  className="mt-1 h-4 h-4 rounded text-orange-600 accent-orange-600 cursor-not-allowed"
                />
              </div>

              {/* Category 2: Cart & Address Persistence */}
              <label className="cursor-pointer min-h-[44px] p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span className="text-[14px] font-semibold">Remember your cart</span>
                  </div>
                  <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    Keep your basket on this device between visits.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Remember your cart"
                  checked={preferences.persistence}
                  onChange={(e) => setPreferences(p => ({ ...p, persistence: e.target.checked }))}
                  className="mt-1 h-5 w-5 rounded text-orange-600 accent-orange-600 cursor-pointer"
                />
              </label>

              {/* Category 3: Personalization & Local Picks */}
              <label className="cursor-pointer min-h-[44px] p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300 shrink-0" />
                    <span className="text-[14px] font-semibold">Personalized food picks</span>
                  </div>
                  <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    Help us show more relevant local food and recommendations.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Personalized food picks"
                  checked={preferences.personalization}
                  onChange={(e) => setPreferences(p => ({ ...p, personalization: e.target.checked }))}
                  className="mt-1 h-5 w-5 rounded text-orange-600 accent-orange-600 cursor-pointer"
                />
              </label>

              {/* Category 4: Analytics */}
              <label className="cursor-pointer min-h-[44px] p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Settings className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300 shrink-0" />
                    <span className="text-[14px] font-semibold">App improvements</span>
                  </div>
                  <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    Help us find errors and improve app speed.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="App improvements"
                  checked={preferences.analytics}
                  onChange={(e) => setPreferences(p => ({ ...p, analytics: e.target.checked }))}
                  className="mt-1 h-5 w-5 rounded text-orange-600 accent-orange-600 cursor-pointer"
                />
              </label>
            </div>

            {saveError&&<p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300">{saveError}</p>}
            <div className="shrink-0 pt-2 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleEssentialOnly}
                className="le-polish-secondary min-h-[44px] flex-1 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => savePreferences(preferences)}
                className="le-polish-primary min-h-[44px] flex-1 justify-center px-3 py-2.5 rounded-xl bg-[#c2410c] text-white font-semibold text-[13px] shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save choices</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
