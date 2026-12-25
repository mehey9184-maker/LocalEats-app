import React, { useState, useEffect } from "react";
import {recordPrivacyAcknowledgement,ENTRY_CHANGED} from "../services/entryConsent";
import {
  ShieldAlert,
  X,
  ChevronRight,
  CheckCircle2,
  Scale,
  ShieldCheck,
  UserCheck,
  Flame,
  UtensilsCrossed,
  Sparkles,
  Lock
} from "lucide-react";

interface PopiaLegalDrawerProps {
  onConsentChange?: (consented: boolean) => void;
  enabled?: boolean;
  uid?:string;
}

export function PopiaLegalDrawer({ onConsentChange,enabled=true,uid }: PopiaLegalDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [saveError,setSaveError]=useState("");
  const [hasAcknowledged, setHasAcknowledged] = useState(false);
  const [activeSection, setActiveSection] = useState<"privacy" | "culture" | "rider" | "merchant" | "safeguards">("privacy");

  useEffect(() => {
    try {
      const consent = localStorage.getItem("localeats_popia_consent");
      const isConsented = consent === "acknowledged" || consent === "acknowledged:v1";
      setHasAcknowledged(isConsented);
      if (onConsentChange) {
        onConsentChange(isConsented);
      }
    } catch (e) {
      console.warn("Storage access not available:", e);
    }
  }, [onConsentChange]);
  useEffect(()=>{
    const open=()=>{setSaveError("");setIsOpen(true);};
    window.addEventListener("localeats_open_privacy_notice",open);
    return()=>window.removeEventListener("localeats_open_privacy_notice",open);
  },[]);

  const handleAcknowledge = () => {
    try {
      recordPrivacyAcknowledgement(localStorage,uid);
      setSaveError("");
      window.dispatchEvent(new Event(ENTRY_CHANGED));
      setHasAcknowledged(true);
      setIsOpen(false);
      if (onConsentChange) {
        onConsentChange(true);
      }
    } catch (e) {
      setSaveError("Could not remember your acknowledgment. Your choice was not saved. Try again when browser storage is available.");
    }
  };

  return (
    <>
      {/* Persistent Bottom Legal Compliance Bar - Glass-morphic Deep Teal */}
      {enabled && !hasAcknowledged && !isOpen && (
        <div
          id="popia-legal-bar"
          className="le-onboarding-steady le-polish-dialog le-polish-legal fixed bottom-0 left-0 right-0 z-[999] bg-slate-950/95 backdrop-blur-md text-slate-100 py-3.5 le-polish-inset text-sm flex flex-wrap items-center justify-between gap-3 border-t border-orange-500/20 select-none shadow-xl"
        >
          {saveError&&<p role="alert" className="w-full text-sm text-red-200">{saveError}</p>}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="inline-flex items-center justify-center bg-orange-500/20 text-orange-400 p-1.5 rounded-full shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <p className="font-medium text-slate-100 text-[13px] leading-relaxed">
              We use your location to help find nearby pickup shops. Read our privacy information anytime.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              id="popia-review-btn"
              onClick={() => setIsOpen(true)}
              className="le-polish-secondary min-h-[44px] text-orange-300 font-semibold underline text-[13px] px-2"
            >
              Review Details
            </button>
            <button
              onClick={handleAcknowledge}
              className="le-polish-primary min-h-[44px] bg-[#c2410c] text-white font-semibold px-5 rounded-xl text-[14px]"
            >
              Accept
            </button>
          </div>
        </div>
      )}

      {/* Elegant POPIA Glass-morphic Modal Drawer */}
      {isOpen && (
        <div
          id="popia-modal-overlay"
          className="le-onboarding-overlay fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-300"
        >
          <div
            id="popia-modal-container"
            className="le-onboarding-steady le-polish-privacy-detail le-polish-dialog le-polish-settings w-full max-w-xl bg-white dark:bg-slate-900 rounded-t-[32px] sm:rounded-[24px] max-h-[85vh] sm:max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          >

            {/* Header with South African Culinary Pride Banner */}
            <header className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0 relative overflow-hidden">
              <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-4 -translate-y-4">
                <Flame className="w-40 h-40 text-orange-400" />
              </div>

              <div className="flex items-center gap-3 z-10">
                <div className="size-12 rounded-2xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400">
                  <Scale className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                      LocalEats privacy
                    </h2>
                    <span className="bg-[#c2410c] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">
                      Act 4 of 2013
                    </span>
                  </div>

                </div>
              </div>
              <button
                id="popia-close-btn"
                onClick={() => {setSaveError("");setIsOpen(false);}}
                className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer border border-slate-500/10"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            {/* Quick Section Tab Switcher */}
            <div className="flex flex-wrap border-b border-slate-200 dark:border-slate-700 p-2 shrink-0 bg-slate-50 dark:bg-slate-900 gap-1.5">
              {[
                { id: "privacy", label: "POPIA Privacy" },
                { id: "culture", label: "Local food" },
                { id: "rider", label: "Pickup service" },
                { id: "merchant", label: "Local Joints" },
                { id: "safeguards", label: "Your choices" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  id={`popia-tab-${tab.id}`}
                  onClick={() => setActiveSection(tab.id as any)}
                  className={`px-2.5 py-1 text-[12px] min-h-[44px] font-semibold rounded-xl transition-all cursor-pointer border shrink-0 ${
                    activeSection === tab.id
                      ? "bg-[#c2410c] text-white border-transparent shadow shadow-orange-500/20"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {activeSection==="privacy"&&<div className="space-y-3"><h3 className="font-bold text-slate-900 dark:text-white">Location and contact information</h3><p>Location helps find nearby shops and check pickup availability. Your account contact details and order information help the shop prepare your pickup. LocalEats currently supports pickup rather than rider delivery.</p></div>}
              {activeSection==="culture"&&<div className="space-y-3"><h3 className="font-bold text-slate-900 dark:text-white">Supporting local food businesses</h3><p>Browse menus, review the total and send an order to the shop. You collect and pay at the shop.</p></div>}
              {activeSection==="rider"&&<div><h3 className="font-bold text-slate-900 dark:text-white">Pickup only</h3><p className="mt-2">Rider delivery is not part of the current pickup service.</p></div>}
              {activeSection==="merchant"&&<div><h3 className="font-bold text-slate-900 dark:text-white">Your order and the shop</h3><p className="mt-2">The shop needs order details and relevant contact information to prepare your meal and arrange collection.</p></div>}
              {activeSection==="safeguards"&&<div><h3 className="font-bold text-slate-900 dark:text-white">Your choices</h3><p className="mt-2">Manage optional cookie preferences in Settings. Change location and notification permissions in your browser or device. Use Support to ask about your information.</p></div>}
            </div>

            {saveError&&<p role="alert" className="px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-300">{saveError}</p>}
            {/* Bottom Footer with High-Trust Actions */}
            <footer className="px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className={`w-5 h-5 ${hasAcknowledged ? "text-orange-400" : "text-slate-600"}`} />
                <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold">
                  {hasAcknowledged ? "Privacy information acknowledged" : "Review at your own pace"}
                </span>
              </div>

              <div className="flex gap-2.5 w-full sm:w-auto">
                <button
                  id="popia-dismiss-btn"
                  type="button"
                  onClick={() => {setSaveError("");setIsOpen(false);}}
                  className="flex-1 sm:flex-none px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-black uppercase tracking-wider rounded-2xl transition-all cursor-pointer text-center"
                >
                  Dismiss
                </button>
                <button
                  id="popia-accept-btn"
                  type="button"
                  onClick={handleAcknowledge}
                  className="flex-1 sm:flex-none px-6 py-3 bg-[#c2410c] hover:bg-orange-800 text-white text-[11px] font-black uppercase tracking-wider rounded-2xl transition-all shadow-lg active:scale-[0.98] cursor-pointer text-center"
                >
                  Acknowledge & Accept
                </button>
              </div>
            </footer>

          </div>
        </div>
      )}
    </>
  );
}
