import {pickupCartMatchesIntent} from "../services/pickupMapping";
import {pickupQuoteAmounts} from "../services/pickupSummary";
import {quotePickupCart, capturePickupSession, pickupOrderingEnabled, submitPickupQuote} from "../services/customerPickup";
import React, {useState, useEffect, useLayoutEffect, useRef, type Dispatch, type SetStateAction} from "react";
import {supabase} from "../lib/supabase";
import type {Shop, CartItem, Screen, UserProfile} from "../types";
import {formatSAPhone, safeLocalStorageGet} from "../utils";
import type {Session} from "@supabase/supabase-js";
import {PickupCheckoutSheet} from "../components/PickupCheckoutSheet";

export function CheckoutScreen({
  userProfile,
  session,
  shops,
  onBack,
  onConfirm,
  onVerifiedPickupPlaced,
  onIncompleteProfile,
  cart,
  setCart,
  setNotification,
  showAlert,
  showConfirm,
  userLocation,
  runWithProcessing,
  setPreviousScreen,
  setCurrentScreen,
  isOnline,
  triggerHaptic,
}: {
  userProfile: UserProfile;
  session: Session | null;
  shops: Shop[];
  onBack: () => void;
  onConfirm: () => void;
  onVerifiedPickupPlaced?: (orderId: string) => void;
  onIncompleteProfile: () => void;
  cart: CartItem[];
  setCart: Dispatch<SetStateAction<CartItem[]>>;
  setNotification: Dispatch<SetStateAction<any>>;
  showAlert: (title: string, message: string) => void;
  showConfirm: (
    title: string,
    message: string,
    onConfirm: () => void,
    confirmText?: string,
    cancelText?: string,
  ) => void;
  userLocation: { lat: number; lng: number } | null;
  runWithProcessing: (
    action: () => Promise<any>,
    successCallback?: () => void,
    loadingLabel?: string,
    idempotencyKey?: string,
  ) => Promise<any>;
  setPreviousScreen: (screen: Screen | null) => void;
  setCurrentScreen: (screen: Screen) => void;
  isOnline: boolean;
  triggerHaptic: (pattern?: number | number[]) => void;
}) {
  const [checkoutWork, setLoading] = useState<boolean | "quote" | "submit" | "retry">(false);
  const loading = Boolean(checkoutWork);
  const checkoutProgress = checkoutWork === "quote" ? "Checking pickup price…" :
    checkoutWork === "submit" ? "Placing pickup order…" :
    checkoutWork === "retry" ? "Retrying pickup submission…" : "";
  const [pickupQuote,setPickupQuote]=useState<Awaited<ReturnType<typeof quotePickupCart>>|null>(null);
  const [pickupQuoteError,setPickupQuoteError]=useState("");
  const [confirmedPickup,setConfirmedPickup]=useState<{id:string;shopName:string;title:string}|null>(null);
  const completionRef=useRef<(()=>void)|null>(null);
  const mounted=useRef(false);
  useLayoutEffect(()=>{
    mounted.current=true;
    return()=>{mounted.current=false;completionRef.current=null;};
  },[]);
  const finishVerifiedPickup=()=>{
    const complete=completionRef.current;completionRef.current=null;complete?.();
  };
  useEffect(()=>{
    if(!confirmedPickup)return;
    const timer=setTimeout(finishVerifiedPickup,2500);
    return()=>clearTimeout(timer);
  },[confirmedPickup?.id]);
  const quoteLock=useRef(false);
  const quoteRevision = useRef(0);
  const activeQuote = useRef<AbortController | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card_machine">(
    "cash",
  );
  const [currentStep, setCurrentStep] = useState<1 | 3>(1);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);

  const handleNextToStep2 = () => {
    setFormErrors({});
    if (!customerName.trim()) {
      setFormErrors({ name: "Please enter the recipient name" });
      nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameInputRef.current?.focus();
      return;
    }
    if (!customerPhone.trim() || customerPhone.replace(/\D/g, "").length < 9) {
      setFormErrors({ phone: "Valid mobile number required" });
      phoneInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      phoneInputRef.current?.focus();
      return;
    }
    setCurrentStep(3);
    triggerHaptic(10);
    window.scrollTo({ top: 0, behavior: "smooth" });
    void reviewPickupQuote();
  };

  const [userOrderCount, setUserOrderCount] = useState<number>(() => {
    try {
      const cached = localStorage.getItem("cached_orders");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed.length;
      }
    } catch (_) {}
    return 0;
  });

  useEffect(() => {
    const fetchUserOrderCount = async () => {
      if (!session?.user?.id) return;
      try {
        const { data, error, count } = await supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("user_id", session.user.id);
        if (!error && typeof count === "number") {
          setUserOrderCount(count);
        }
      } catch (e) {
        console.warn("Failed to fetch exact order count", e);
      }
    };
    fetchUserOrderCount();
  }, [session]);

  // Helper to safely get cached profile only if it belongs to the active user
  const getValidCachedProfile = () => {
    const cached = safeLocalStorageGet("userProfile", null);
    if (!cached) return null;
    const activeId = userProfile?.id || session?.user?.id;
    if (activeId && cached.id && cached.id !== activeId) {
      return null;
    }
    return cached;
  };

  // Recipient details editable inline to prevent block/exit funnel - auto-populates from account details
  const [customerName, setCustomerName] = useState(() => {
    const cachedProfile = getValidCachedProfile();
    return (
      userProfile?.fullName ||
      (userProfile as any)?.name ||
      cachedProfile?.fullName ||
      cachedProfile?.name ||
      (userProfile?.email ? userProfile.email.split("@")[0] : "") ||
      ""
    );
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    const cachedProfile = getValidCachedProfile();
    return userProfile?.phone || cachedProfile?.phone || "";
  });

  // Sync recipient details with userProfile updates
  useEffect(() => {
    const cachedProfile = getValidCachedProfile();
    const resolvedName =
      userProfile?.fullName ||
      (userProfile as any)?.name ||
      cachedProfile?.fullName ||
      cachedProfile?.name ||
      (userProfile?.email ? userProfile.email.split("@")[0] : "");
    if (!customerName.trim() && resolvedName) {
      setCustomerName(resolvedName);
    }
    const resolvedPhone = userProfile?.phone || cachedProfile?.phone;
    if (!customerPhone.trim() && resolvedPhone) {
      setCustomerPhone(resolvedPhone);
    }
  }, [userProfile]);

  const primaryShopId = cart.length > 0 ? cart[0].shopId : shops[0]?.id || "";
  const primaryShop = shops.find((s) => s.id === primaryShopId);

  // Local prices are only estimates. A verified quote supplies the authoritative total.
  const subtotal = cart.reduce((sum, item) => {
    const options = (item.selectedCustomizations || []).reduce((acc, option) => acc + Number(option.price), 0);
    return sum + (item.price + options) * item.quantity;
  }, 0);
  const quotedPickup = pickupQuote ? pickupQuoteAmounts(pickupQuote.quote) : null;
  const estimatedTotalAmount = Math.max(0, subtotal - (quotedPickup?.discount ?? 0) + (quotedPickup?.serviceFee ?? 0));
  const totalAmount = quotedPickup?.total ?? estimatedTotalAmount;

  const isCashTrustActive = primaryShop
    ? localStorage.getItem("localeats_cash_trust_" + primaryShop.id) ===
        "true" ||
      (primaryShop as any).cash_trust_enabled === true ||
      (primaryShop as any).cash_trust_enabled === "true" ||
      (primaryShop as any).localeats_cash_trust === true ||
      (primaryShop as any).localeats_cash_trust === "true"
    : false;
  const isCoaDisabled =
    isCashTrustActive && userOrderCount > 0 && totalAmount >= 350;

  useEffect(() => {
    if (isCashTrustActive && userOrderCount === 0 && !isCoaDisabled) {
      setPaymentMethod("cash");
    }
  }, [userOrderCount, isCashTrustActive, isCoaDisabled]);

  useEffect(() => {
    if (isCoaDisabled && paymentMethod === "cash") {
      setPaymentMethod("card_machine");
    }
  }, [isCoaDisabled, paymentMethod]);

  useLayoutEffect(() => {
    setPickupQuote(null);
    setPickupQuoteError("");
    return () => {
      quoteRevision.current += 1;
      activeQuote.current?.abort();
    };
  }, [cart, customerName, customerPhone, paymentMethod,
    userLocation?.lat, userLocation?.lng, session?.user?.id, primaryShop?.id]);

  const reviewPickupQuote = async () => {
    if (quoteLock.current) return;
    const revision = quoteRevision.current;
    const controller = new AbortController();
    activeQuote.current = controller;
    const timeout = setTimeout(() => controller.abort(new Error(
      "Checking the pickup price took too long. Your cart is saved. Try again.",
    )), 15000);
    quoteLock.current = true;
    setLoading("quote");
    setPickupQuoteError("");
    try {
      if (!isOnline) throw new Error("Reconnect to check the pickup price. Your cart is saved.");
      if (!primaryShop) throw new Error("Reload shops to verify this cart’s pickup shop before reviewing a quote.");
      if (!session?.user?.id) throw new Error("Please sign in with your existing account to review a quote.");
      // The abort also releases checkout while an auth token is still being restored.
      const stopped = new Promise<never>((_, reject) => {
        controller.signal.addEventListener("abort", () => reject(controller.signal.reason), { once: true });
      });
      const result = await Promise.race([
        stopped,
        quotePickupCart(cart, userLocation, customerName, customerPhone, paymentMethod, controller.signal),
      ]);
      if (quoteRevision.current !== revision) return;
      setPickupQuote(result);
      } catch (error) {
      if (quoteRevision.current === revision) {
        setPickupQuoteError(error instanceof Error ? error.message : "Quote unavailable. No order was created.");
      }
    } finally {
      clearTimeout(timeout);
      activeQuote.current = null;
      quoteLock.current = false;
      setLoading(false);
    }
  };

  const submitReviewedPickup = async (retry: boolean) => {
    if (!pickupOrderingEnabled() || quoteLock.current) return;
    if (!retry && (!canSubmitPickup || hasUnresolvedPickup)) return;

    const capturedSession=capturePickupSession();
    const current=()=>mounted.current && capturedSession.uid===session?.user?.id && capturedSession.current();
    if(!current())return;
    quoteLock.current = true;
    setLoading(retry ? "retry" : "submit");
    setPickupQuoteError("");
    try {
      // Snapshot the original request before submitPickupQuote removes its recovery key.
      // The server remains responsible for proving persistence and account/order identity.
      let submittedIntent:unknown=pickupQuote?.intent;
      if(retry){
        try{submittedIntent=JSON.parse(sessionStorage.getItem(`pickup-create:${session?.user?.id}`)??"null");}
        catch{submittedIntent=null;}
      }
      const verifiedOrder = await submitPickupQuote(retry ? null : pickupQuote);
      if(!current())return;
      const shopName=shops.find(shop=>shop.id===verifiedOrder.shop_id)?.name || "the pickup shop";
      completionRef.current=()=>{
        if(!current())return;
        setNotification({type:"success",message:"Order sent to "+shopName+". Reference #"+verifiedOrder.id.slice(0,8)+". Wait for the shop to confirm; pay at collection."});
        onConfirm();
        // The optional post-order notification prompt follows verified success.
        onVerifiedPickupPlaced?.(verifiedOrder.id);
      };
      setConfirmedPickup({id:verifiedOrder.id,shopName,title:"Order sent"});
      setCart(latest=>current() && pickupCartMatchesIntent(latest,submittedIntent)?[]:latest);
    } catch (error) {
      setPickupQuoteError(error instanceof Error ? error.message : "Submission remains unconfirmed.");
    } finally {
      quoteLock.current = false;
      setLoading(false);
    }
  };

  const orderingEnabled = pickupOrderingEnabled();
  const canSubmitPickup = orderingEnabled && pickupQuote?.quote.can_submit === true;
  // Show "Retry previous submission" only when an unresolved request exists for this account
  // (same UID-scoped key written by submitPickupQuote). Re-evaluated on every render.
  const hasUnresolvedPickup = (()=>{try{return typeof sessionStorage !== "undefined" && !!session?.user?.id &&
    !!sessionStorage.getItem(`pickup-create:${session.user.id}`);}catch{return false;}})();
  return <PickupCheckoutSheet
    stage={currentStep===3?"review":"details"} busy={loading} progress={checkoutProgress}
    shopName={primaryShop?.name||"Pickup shop"} address={primaryShop?.address}
    count={cart.reduce((sum,item)=>sum+item.quantity,0)} estimate={Number.isFinite(estimatedTotalAmount)?estimatedTotalAmount:0}
    name={customerName} phone={customerPhone} payment={paymentMethod} cashDisabled={isCoaDisabled}
    errors={formErrors} nameRef={nameInputRef} phoneRef={phoneInputRef}
    onName={value=>{setCustomerName(value);setFormErrors(v=>({...v,name:""}));}}
    onPhone={value=>{setCustomerPhone(formatSAPhone(value));setFormErrors(v=>({...v,phone:""}));}}
    onPayment={setPaymentMethod} onClose={onBack} onReview={handleNextToStep2}
    onEdit={()=>setCurrentStep(1)} onPlace={()=>void submitReviewedPickup(false)}
    onRetryQuote={()=>void reviewPickupQuote()}
    onStopQuote={()=>activeQuote.current?.abort(new Error("Price check stopped. Your cart is saved."))}
    onRetryPrevious={()=>void submitReviewedPickup(true)} quote={pickupQuote?.quote??null}
    error={pickupQuoteError} enabled={orderingEnabled} canSubmit={canSubmitPickup}
    unresolved={hasUnresolvedPickup} shopMissing={!primaryShop} online={isOnline}
    confirmedPickup={confirmedPickup} onDone={finishVerifiedPickup}/>;

}
