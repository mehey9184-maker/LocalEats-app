import React, { useState, useRef, Suspense, lazy } from "react";
import {
  ArrowLeft,
  ArrowRight,
  User,
  Phone,
  Mail,
  MapPin,
  LocateFixed,
  Upload,
  Camera,
  Loader2,
} from "lucide-react";
import { UserProfile, NotificationState } from "../../types";
import { SUPPORTED_CITIES, formatSAPhone, validateSAPhone, editSAPhone } from "../../utils";
import {LocalAvatarPicker} from "../../components/LocalAvatar";
// These are only displayed during precise-location editing. Retain the existing
// Suspense placeholders and original map controls without eager Leaflet loading.
const AddressSearch = lazy(() => import("../../components/MapComponents").then(({AddressSearch}) => ({default:AddressSearch})));
const LocationPickerMap = lazy(() => import("../../components/MapComponents").then(({LocationPickerMap}) => ({default:LocationPickerMap})));
import { WidgetErrorBoundary } from "../../components/WidgetErrorBoundary";

export interface CompleteProfileScreenProps {
  userProfile: UserProfile;
  avatarUid?:string;
  onBack: () => void;
  onSave: (data: Partial<UserProfile>) => void;
  setNotification: (n: NotificationState) => void;
}

export function CompleteProfileScreen({
  userProfile,
  avatarUid,
  onBack,
  onSave,
  setNotification,
}: CompleteProfileScreenProps) {
  const [email] = useState(userProfile.email);
  const [address, setAddress] = useState(userProfile.address);
  const [phone, setPhone] = useState(formatSAPhone(userProfile.phone));
  const [phoneEditError,setPhoneEditError]=useState<string|null>(null);
  const [fullName, setFullName] = useState(userProfile.fullName);
  const [city, setCity] = useState(userProfile.city);
  const [latitude, setLatitude] = useState<number | undefined>(
    userProfile.latitude
  );
  const [longitude, setLongitude] = useState<number | undefined>(
    userProfile.longitude
  );

  const [isSaving, setIsSaving] = useState(false);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const [formErrors, setFormErrors] = useState<{ fullName?: string }>({});

  const handleSave = async () => {
    if (!fullName || !phone) {
      setNotification({
        message: "Please fill in all required fields to proceed.",
        type: "error",
      });
      return;
    }

    if (phoneEditError || !validateSAPhone(phone)) {
      setNotification({
        message: phoneEditError||"Use 071 234 5678 or +27 71 234 5678.",
        type: "error",
      });
      return;
    }

    setIsSaving(true);
    try {
      await onSave({ fullName, phone, city, address, latitude, longitude });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 min-h-[100dvh] flex flex-col">
      <div className="flex-1 flex flex-col w-full max-w-screen-xl mx-auto overflow-x-hidden pb-24 relative">
        {/* Top App Bar */}
        <div className="flex items-center bg-white dark:bg-slate-950 p-4 pb-2 sticky top-0 z-10 border-b border-primary/10 pt-[calc(1rem+env(safe-area-inset-top))]">
          <button
            onClick={onBack}
            className="text-primary flex size-12 shrink-0 items-center justify-center rounded-full hover:bg-primary/5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-slate-900 dark:text-slate-100 text-lg font-bold leading-tight tracking-tight flex-1 text-center pr-12">
            Complete Your Profile
          </h2>
        </div>

        <div className="max-w-md mx-auto w-full px-6 py-6 space-y-3 text-center">
          <LocalAvatarPicker uid={avatarUid} name={fullName}/>
          <p className="font-bold text-lg">{fullName || "Your name"}</p>
        </div>

        {/* Form Fields */}
        <div className="px-6 space-y-6 max-w-md mx-auto w-full">
          <div className="space-y-4">
            <label className="block">
              <span className="block text-slate-700 dark:text-slate-300 text-sm font-bold mb-2 ml-1">
                Full Name
              </span>
              <div className="relative group">
                <User className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors" />
                <input
                  ref={fullNameRef}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setFormErrors((prev) => ({ ...prev, fullName: undefined }));
                  }}
                  className={`w-full rounded-2xl text-slate-900 dark:text-slate-100 focus:ring-2 outline-none border-2 ${
                    formErrors.fullName
                      ? "border-red-500 focus:ring-red-500"
                      : "border-slate-200 dark:border-slate-800 focus:ring-primary/20 focus:border-primary"
                  } bg-white dark:bg-slate-900 h-14 pl-12 pr-4 text-base font-medium transition-all`}
                  placeholder="e.g. John Doe"
                  type="text"
                />
              </div>
              {formErrors.fullName && (
                <p className="text-red-500 text-[10px] mt-1">
                  {formErrors.fullName}
                </p>
              )}
            </label>

            <label className="block">
              <span className="block text-slate-700 dark:text-slate-300 text-sm font-bold mb-2 ml-1">
                Phone Number
              </span>
              <div className="relative group">
                <Phone className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors" />
                <input
                  value={phone}
                  onChange={(e) => {const edit=editSAPhone(phone,e.target.value);setPhone(edit.value);setPhoneEditError(edit.error);}}
                  aria-invalid={!!phoneEditError} aria-describedby={phoneEditError?"complete-phone-error":undefined} inputMode="tel"
                  className="w-full rounded-2xl text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary/20 focus:border-primary border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-14 pl-12 pr-4 text-base font-medium transition-all outline-none"
                  placeholder="071 234 5678"
                  type="tel"
                />
              </div>
              {phoneEditError&&<p id="complete-phone-error" role="alert" className="mt-1 text-xs text-red-700">{phoneEditError}</p>}
            </label>

            <label className="block opacity-60">
              <span className="block text-slate-700 dark:text-slate-300 text-sm font-bold mb-2 ml-1">
                Email (Read Only)
              </span>
              <div className="relative w-full max-w-[100vw] overflow-x-hidden">
                <Mail className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={email}
                  disabled
                  className="w-full rounded-2xl text-slate-400 border-2 border-slate-100 dark:border-slate-900 bg-slate-100 dark:bg-slate-950 h-14 pl-12 pr-4 text-base font-medium cursor-not-allowed"
                  type="email"
                />
              </div>
            </label>

            <label className="block">
              <span className="block text-slate-700 dark:text-slate-300 text-sm font-bold mb-2 ml-1">
                City
              </span>
              <div className="relative w-full max-w-[100vw] overflow-x-hidden">
                <MapPin className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-2xl text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary/20 focus:border-primary border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-14 pl-12 pr-4 text-base font-medium transition-all outline-none appearance-none"
                >
                  {SUPPORTED_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <div className="space-y-4">
              <label className="block p-4 bg-orange-50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30 rounded-2xl">
                <span className="block text-orange-900 dark:text-orange-300 text-sm font-bold mb-3 ml-1 flex items-center gap-2">
                  <LocateFixed className="w-4 h-4" />
                  Optional Home Location
                </span>

                <div className="space-y-4">
                  <WidgetErrorBoundary fallbackName="Location Search">
                    <Suspense
                      fallback={
                        <div className="h-12 w-full animate-pulse bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
                      }
                    >
                      <AddressSearch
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

                  {latitude && longitude && (
                    <WidgetErrorBoundary fallbackName="Location Picker">
                      <Suspense
                        fallback={
                          <div className="h-48 w-full animate-pulse bg-slate-200 dark:bg-slate-800 rounded-xl mt-4"></div>
                        }
                      >
                        <LocationPickerMap
                          coords={{ lat: latitude, lng: longitude }}
                          onCoordsChange={(c) => {
                            setLatitude(c.lat);
                            setLongitude(c.lng);
                          }}
                        />
                      </Suspense>
                    </WidgetErrorBoundary>
                  )}

                  {!latitude && (
                    <div className="text-[10px] text-slate-500 italic bg-white dark:bg-slate-900/50 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                      * Optional for pickup. Nearby shops use your device location, not a delivery address.
                    </div>
                  )}
                </div>
              </label>
            </div>
          </div>
        </div>

        <div className="px-6 py-4">
          <button type="button" onClick={()=>window.dispatchEvent(new Event("localeats_open_privacy_notice"))}
            className="min-h-11 text-sm font-medium text-orange-700 dark:text-orange-300 underline">
            Review privacy information
          </button>
        </div>
      </div>

      {/* Sticky Save Button Container */}
      <div className="fixed bottom-0 left-0 right-0 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] bg-white/80 dark:bg-slate-950/80 backdrop-blur-lg border-t border-primary/10 max-w-md mx-auto">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full bg-primary hover:bg-primary text-white font-black h-16 rounded-2xl shadow-xl shadow-primary/20 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 text-lg disabled:opacity-70 disabled:cursor-wait"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Saving Profile...
            </>
          ) : (
            <>
              Save Profile Info
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
