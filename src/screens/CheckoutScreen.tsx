import {pickupCheckoutErrorMessage} from "../services/pickupLocationFailure";
import {pickupRecipientErrors} from "../services/pickupRecipient";
import {pickupCartMatchesIntent} from "../services/pickupMapping";
import {captureSubmittedUnits,readSubmittedUnits,saveSubmittedUnits,clearSubmittedUnits,removeSubmittedUnits,savedPickupRetrySummary} from "../services/pickupCartRules";
import {isPickupPriceConflict,pickupPriceConflictRequest,resolvePickupPriceConflict,type PickupPriceConflictRequest} from "../services/pickupPriceConflict";
import {readPickupWithDeadline} from "../services/pickupRead";
import {pickupQuoteAmounts} from "../services/pickupSummary";
import {quotePickupCart, capturePickupSession, pickupOrderingEnabled, submitPickupQuote, getPickupCreateRecovery, resolvePickupCreateRecovery} from "../services/customerPickup";
import React, {useState, useEffect, useLayoutEffect, useRef, type Dispatch, type SetStateAction} from "react";
import {pickupCreateRecoveryState,readLocalPickupRequest,clearLocalPickupRequest,type ServerRecoveryState} from "../services/pickupCreateRecovery";
import type {Shop, CartItem, Screen, UserProfile} from "../types";
import {safeLocalStorageGet,editSAPhone} from "../utils";
import type {Session} from "@supabase/supabase-js";
import {PickupCheckoutSheet} from "../components/PickupCheckoutSheet";

export function CheckoutScreen({
  recoveryOnly=false,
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
  checkoutLocationIssue=null,
  runWithProcessing,
  setPreviousScreen,
  setCurrentScreen,
  isOnline,
  triggerHaptic,
}: {
  recoveryOnly?:boolean;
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
  checkoutLocationIssue?:string|null;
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
  const [checkoutWork, setLoading] = useState<boolean | "quote" | "submit" | "retry" | "price-change">(false);
  const loading = Boolean(checkoutWork);
  const checkoutProgress = checkoutWork === "quote" ? "Checking pickup price…" :
    checkoutWork === "submit" ? "Placing pickup order…" :
    checkoutWork === "retry" ? "Retrying pickup submission…" : checkoutWork === "price-change" ? "Checking previous request and price…" : "";
  const [pickupQuote,setPickupQuote]=useState<Awaited<ReturnType<typeof quotePickupCart>>|null>(null);
  const [pickupQuoteError,setPickupQuoteError]=useState("");
  const [priceConflict,setPriceConflict]=useState<(PickupPriceConflictRequest&{currentTotalMinor:number})|null>(null);
  const [updatedReview,setUpdatedReview]=useState(false);
  // Only display a last verified policy for this account and shop. A fresh quote
  // and a server check are still required for every new order.
  const [paymentPolicy,setPaymentPolicy]=useState<{shopId:string;uid:string;methods:("cash"|"card_machine")[]}|null>(null);
  const [serverRecovery,setServerRecovery]=useState<ServerRecoveryState|null>(null);
  const [recoveryChecking,setRecoveryChecking]=useState(false);
  const recoveryRevision=useRef(0);
  const refreshRecovery=async(signal?:AbortSignal)=>{
   const revision=++recoveryRevision.current;
   if(!pickupOrderingEnabled()||!session?.user?.id)return null;
   setRecoveryChecking(true);
   try{
    const state=await getPickupCreateRecovery(signal);
    if(mounted.current&&revision===recoveryRevision.current){setServerRecovery(state);return state;}
    return null;
   }catch{
    if(mounted.current&&revision===recoveryRevision.current)setServerRecovery(null);
    return null;
   }finally{if(mounted.current&&revision===recoveryRevision.current)setRecoveryChecking(false);}
  };
  const [confirmedPickup,setConfirmedPickup]=useState<{id:string;shopName:string;title:string}|null>(null);
  const completionRef=useRef<(()=>void)|null>(null);
  const mounted=useRef(false);
  useLayoutEffect(()=>{
    mounted.current=true;
    return()=>{mounted.current=false;completionRef.current=null;};
  },[]);
  const finishVerifiedPickup=async()=>{
    if(quoteLock.current)return;
    const complete=completionRef.current;
    if(!complete)return;
    const captured=capturePickupSession();
    quoteLock.current=true;setLoading("retry");
    try{
     const state=await getPickupCreateRecovery();
     if(captured.current()&&mounted.current&&state.phase==="committed"&&state.order_id===confirmedPickup?.id){
       await resolvePickupCreateRecovery(state,"acknowledge");
       if(state.key&&captured.uid)clearSubmittedUnits(captured.uid,state.key);
     }
    }catch{/* confirmed order remains successful; ledger will require review next checkout */}
    finally{quoteLock.current=false;setLoading(false);completionRef.current=null;complete();}
  };
  useEffect(()=>{
   const controller=new AbortController();
   void refreshRecovery(controller.signal);
   return()=>{recoveryRevision.current++;controller.abort();};
  },[session?.user?.id,isOnline]);
  const quoteLock=useRef(false);
  const quoteRevision = useRef(0);
  const activeQuote = useRef<AbortController | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card_machine">(
    "cash",
  );
  const recheckPayment = useRef(false);
  const [currentStep, setCurrentStep] = useState<1 | 3>(1);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [phoneEditError,setPhoneEditError]=useState<string|null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);

  const handleNextToStep2 = () => {
    if(recoveryOnly)return;
    const errors=pickupRecipientErrors(customerName,customerPhone);
    if(phoneEditError)errors.phone=phoneEditError;
    setFormErrors(errors);
    if(errors.name||errors.phone){
      const input=errors.name?nameInputRef.current:phoneInputRef.current;
      input?.scrollIntoView({block:"center"});input?.focus();return;
    }
    setCurrentStep(3);
    triggerHaptic(10);
    window.scrollTo({ top: 0, behavior: "smooth" });
    void reviewPickupQuote();
  };

  // Helper to safely get cached profile only if it belongs to the active user
  const getValidCachedProfile = () => {
    const cached = safeLocalStorageGet("userProfile", null);
    if (!cached) return null;
    const activeId = session?.user?.id;
    if (!activeId || cached.id !== activeId) {
      return null;
    }
    return cached;
  };

  const currentProfile=session?.user?.id && userProfile?.id===session.user.id ? userProfile : null;
  // Recipient details editable inline to prevent block/exit funnel - auto-populates from verified account details
  const [customerName, setCustomerName] = useState(() => {
    const cachedProfile = getValidCachedProfile();
    return (
      currentProfile?.fullName ||
      (currentProfile as any)?.name ||
      cachedProfile?.fullName ||
      cachedProfile?.name ||
      ""
    );
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    const cachedProfile = getValidCachedProfile();
    return currentProfile?.phone || cachedProfile?.phone || "";
  });

  // Sync recipient details with userProfile updates
  useEffect(() => {
    const cachedProfile = getValidCachedProfile();
    const resolvedName =
      currentProfile?.fullName ||
      (currentProfile as any)?.name ||
      cachedProfile?.fullName ||
      cachedProfile?.name || "";
    if (!customerName.trim() && resolvedName) {
      setCustomerName(resolvedName);
    }
    const resolvedPhone = currentProfile?.phone || cachedProfile?.phone;
    if (!customerPhone.trim() && resolvedPhone) {
      setCustomerPhone(resolvedPhone);
    }
  }, [currentProfile]);

  const primaryShopId = cart.length > 0 ? cart[0].shopId : shops[0]?.id || "";
  const primaryShop = shops.find((s) => s.id === primaryShopId);
  const paymentMethods=isOnline&&paymentPolicy?.shopId===primaryShopId&&paymentPolicy.uid===session?.user?.id?paymentPolicy.methods:null;
  useLayoutEffect(()=>{setPaymentPolicy(null);},[primaryShopId,session?.user?.id,isOnline]);

  // Local prices are only estimates. A verified quote supplies the authoritative total.
  const subtotal = cart.reduce((sum, item) => {
    const options = (item.selectedCustomizations || []).reduce((acc, option) => acc + Number(option.price), 0);
    return sum + (item.price + options) * item.quantity;
  }, 0);
  const quotedPickup = pickupQuote ? pickupQuoteAmounts(pickupQuote.quote) : null;
  const estimatedTotalAmount = Math.max(0, subtotal - (quotedPickup?.discount ?? 0) + (quotedPickup?.serviceFee ?? 0));

  useLayoutEffect(() => {
    setPickupQuote(null);
    setPickupQuoteError("");
    setUpdatedReview(false);
    return () => {
      quoteRevision.current += 1;
      activeQuote.current?.abort();
    };
  }, [cart, customerName, customerPhone, paymentMethod,
    userLocation?.lat, userLocation?.lng, checkoutLocationIssue, session?.user?.id, primaryShop?.id, isOnline]);

  const reviewPickupQuote = async () => {
    if(recoveryOnly)return;
    if (quoteLock.current) return;
    const revision = quoteRevision.current;
    const controller = new AbortController();
    activeQuote.current = controller;
    const timeout = setTimeout(() => controller.abort(new Error(
      "Checking the pickup price took too long. Your cart is still here. Try again.",
    )), 15000);
    quoteLock.current = true;
    setLoading("quote");
    setPickupQuoteError("");
    try {
      if (!isOnline) throw new Error("Reconnect to check the pickup price. Your cart is still here.");
      if (!userLocation&&checkoutLocationIssue) throw new Error(checkoutLocationIssue);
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
      setPaymentPolicy({shopId:primaryShopId,uid:session.user.id,methods:result.quote.payment_methods??[]});
      } catch (error) {
      if (quoteRevision.current === revision) {
        setPaymentPolicy(null);
        setPickupQuoteError(pickupCheckoutErrorMessage(error,"Quote unavailable. No order was created."));
      }
    } finally {
      clearTimeout(timeout);
      activeQuote.current = null;
      quoteLock.current = false;
      setLoading(false);
    }
  };

  const readConflictQuote=async(method:"cash"|"card_machine")=>{
    const revision=quoteRevision.current;
    const controller=new AbortController();activeQuote.current=controller;
    try{
      if(!isOnline||!primaryShop||!cart.length)throw Error("The current pickup price is unavailable. Your basket is still here.");
      const result=await readPickupWithDeadline(signal=>quotePickupCart(cart,userLocation,customerName,customerPhone,method,signal),{signal:controller.signal,timeoutMs:15000});
      if(quoteRevision.current!==revision||!mounted.current)throw Error("Your basket changed. Check its price again.");
      return result;
    }finally{if(activeQuote.current===controller)activeQuote.current=null;}
  };

  const submitReviewedPickup = async (retry: boolean) => {
    if(recoveryOnly&&!retry)return;
    if (!pickupOrderingEnabled() || quoteLock.current) return;
    if (manualRecovery || (retry&&!hasUnresolvedPickup) || (!retry && (!canSubmitPickup || hasUnresolvedPickup))) return;
    if(!retry&&!pickupCartMatchesIntent(cart,pickupQuote?.intent)){setPickupQuote(null);setPickupQuoteError("Your basket changed. Check the pickup price again before ordering.");return;}

    const capturedSession=capturePickupSession();
    const current=()=>mounted.current && capturedSession.uid===session?.user?.id && capturedSession.current();
    if(!current())return;
    quoteLock.current = true;
    setLoading(retry ? "retry" : "submit");
    setPickupQuoteError("");setPriceConflict(null);
    try {
      // Snapshot the original request before submitPickupQuote removes its recovery key.
      // The server remains responsible for proving persistence and account/order identity.
      let submittedIntent:unknown=pickupQuote?.intent;
      if(retry){
        try{submittedIntent=JSON.parse(sessionStorage.getItem(`pickup-create:${session?.user?.id}`)??"null");}
        catch{submittedIntent=null;}
      }
      const requestKey=(submittedIntent as {idempotency_key?:string}|null)?.idempotency_key;
      const uid=capturedSession.uid;
      const submittedUnits=uid&&requestKey?(retry?readSubmittedUnits(uid,requestKey):captureSubmittedUnits(cart,submittedIntent)):[];
      if(!retry&&uid&&requestKey)saveSubmittedUnits(uid,requestKey,submittedUnits);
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
      setCart(latest=>!current()?latest:submittedUnits.length?removeSubmittedUnits(latest,submittedUnits):
        latest.every(item=>!item.cartUnits)&&pickupCartMatchesIntent(latest,submittedIntent)?[]:latest);
    } catch (error) {
      if(current()){
        setPaymentPolicy(null);
        setPickupQuoteError(pickupCheckoutErrorMessage(error,"Submission remains unconfirmed."));
        if(isPickupPriceConflict(error)){
          setPickupQuoteError("");setLoading("price-change");
          const state=await refreshRecovery();
          let pending:unknown;
          try{pending=JSON.parse(readLocalPickupRequest(capturedSession.uid!).stored??"null");}catch{}
          const conflict=pickupPriceConflictRequest(error,pending,cart,state);
          // Only compare the exact original basket; a changed/unavailable
          // basket or uncertain ledger keeps the existing recovery screen.
          if(conflict&&!recoveryOnly&&current()){
            try{
              const updated=await readConflictQuote(conflict.paymentMethod);
              if(current()){
                setPaymentMethod(conflict.paymentMethod);
                setPriceConflict({...conflict,currentTotalMinor:updated.quote.total_minor});
                setPickupQuoteError("");
              }
            }catch{
              if(current())setPickupQuoteError("Pricing changed, but the latest total could not be checked. Your original request is kept.");
            }
          }else if(current())setPickupQuoteError("Pricing changed. Check your original request before reviewing a new price.");
        }else void refreshRecovery();
      }
    } finally {
      quoteLock.current = false;
      setLoading(false);
    }
  };

  const orderingEnabled = pickupOrderingEnabled();
  const canSubmitPickup = orderingEnabled && !recoveryOnly && serverRecovery?.phase==="clear" && pickupQuote?.quote.can_submit === true && pickupQuote.intent.payment_method===paymentMethod && pickupCartMatchesIntent(cart,pickupQuote.intent) && paymentMethods?.includes(paymentMethod) === true;
  const local=readLocalPickupRequest(session?.user?.id ?? "");
  let localKey:string|undefined;
  let localPending:unknown;
  try{localPending=JSON.parse(local.stored??"null");localKey=(localPending as {idempotency_key?:string})?.idempotency_key;}catch{}
  const localRecovery = pickupCreateRecoveryState(session?.user?.id);
  const retrySummary=localKey===serverRecovery?.key?savedPickupRetrySummary(localPending):null;
  const hasUnresolvedPickup = orderingEnabled&&!!serverRecovery?.key&&localKey===serverRecovery.key&&localRecovery==="retry"&&!!retrySummary;
  const legacyManual=!!local.marker&&serverRecovery?.phase==="clear";
  const manualRecovery = orderingEnabled&&(legacyManual||!serverRecovery);
  const staleLocalDraft=orderingEnabled&&serverRecovery?.phase==="clear"&&!local.marker&&!!localKey;
  const canResolveRecovery=orderingEnabled&&!!serverRecovery?.key;

  // Only a deliberate change on the review screen can request a fresh price.
  // The layout effect above retires the prior quote before this read starts.
  const choosePayment=(method:typeof paymentMethod)=>{
    if(method===paymentMethod || quoteLock.current || !paymentMethods?.includes(method))return;
    recheckPayment.current=currentStep===3 && !!pickupQuote;
    setPaymentMethod(method);
  };
  useEffect(()=>{
    if(!recheckPayment.current)return;
    recheckPayment.current=false;
    if(currentStep===3 && orderingEnabled && isOnline && !recoveryOnly &&
       serverRecovery?.phase==="clear" && !local.marker && !localKey && paymentMethods?.includes(paymentMethod)){
      void reviewPickupQuote();
    }
  },[paymentMethod]);
  const activePriceConflict=priceConflict&&!recoveryOnly&&!recoveryChecking&&hasUnresolvedPickup&&
    serverRecovery?.phase==="reserved"&&serverRecovery.key===priceConflict.key&&serverRecovery.revision===priceConflict.revision&&
    paymentMethod===priceConflict.paymentMethod&&pickupCartMatchesIntent(cart,localPending)?priceConflict:null;

  const reviewUpdatedPrice=async()=>{
    if(!activePriceConflict||quoteLock.current||!isOnline)return;
    const conflict=activePriceConflict,captured=capturePickupSession(),revision=quoteRevision.current;
    const accountCurrent=()=>mounted.current&&captured.uid===session?.user?.id&&captured.current();
    const current=()=>accountCurrent()&&quoteRevision.current===revision;
    if(!current())return;
    quoteLock.current=true;setLoading("price-change");setPickupQuoteError("");
    // A stale, in-flight recovery read may not overwrite this guarded action.
    recoveryRevision.current++;setRecoveryChecking(false);
    try{
      // The user's click explicitly authorizes retiring only this verified,
      // still-uncommitted reservation. The server rechecks it under lock.
      const result=await resolvePickupPriceConflict(conflict,{current,read:()=>getPickupCreateRecovery(),discard:state=>resolvePickupCreateRecovery(state,"discard")});
      if(!current()){
        if(accountCurrent()){setPriceConflict(null);void refreshRecovery();}
        return;
      }
      recoveryRevision.current++;setRecoveryChecking(false);
      if(result.state)setServerRecovery(result.state);
      setPriceConflict(null);
      if(result.kind!=="cleared"){
        setPickupQuoteError("The previous request changed. Check its confirmed status before ordering again.");return;
      }
      // No submitted units are removed: this was an uncommitted request.
      if(captured.uid)clearSubmittedUnits(captured.uid,conflict.key);
      setPickupQuote(null);setPaymentPolicy(null);setCurrentStep(3);
      const updated=await readConflictQuote(conflict.paymentMethod);
      if(!current())return;
      setPickupQuote(updated);
      setPaymentPolicy({shopId:primaryShopId,uid:captured.uid!,methods:updated.quote.payment_methods??[]});
      setUpdatedReview(true);
    }catch(error){
      if(accountCurrent()){
        setPriceConflict(null);
        setPickupQuoteError(error instanceof Error?error.message:"Previous request could not be verified. Check Orders before continuing.");
        void refreshRecovery();
      }
    }finally{quoteLock.current=false;setLoading(false);}
  };

  const resolveServerRecovery=async(action:"acknowledge"|"discard")=>{
   if(!serverRecovery||quoteLock.current||!canResolveRecovery)return;
   quoteLock.current=true;setLoading("retry");setPickupQuoteError("");
   const captured=capturePickupSession();
   const key=serverRecovery.key;
   try{
    if(!captured.uid || captured.uid!==session?.user?.id || !captured.current())throw Error("Sign in again to check your previous order.");
    if(action==="acknowledge"&&serverRecovery.phase==="committed"&&captured.uid&&key&&captured.current()){
      const units=readSubmittedUnits(captured.uid,key);
      if(units.length)setCart(latest=>captured.current()?removeSubmittedUnits(latest,units):latest);
    }
    const state=await resolvePickupCreateRecovery(serverRecovery,action);
    if(captured.uid&&key)clearSubmittedUnits(captured.uid,key);
    if(!mounted.current || !captured.current())return;
    if(action==="acknowledge"){
      setCurrentScreen("order-tracking");
      return;
    }
    setServerRecovery(state);setPriceConflict(null);setPickupQuote(null);setPaymentPolicy(null);setCurrentStep(1);
   }catch(error){if(mounted.current)setPickupQuoteError(error instanceof Error?error.message:"Order status could not be confirmed.");void refreshRecovery();}
   finally{quoteLock.current=false;setLoading(false);}
  };
  return <PickupCheckoutSheet
    recoveryOnly={recoveryOnly}
    stage={currentStep===3?"review":"details"} busy={loading} quoteChecking={checkoutWork === "quote"} progress={checkoutProgress}
    shopName={primaryShop?.name||"Pickup shop"} address={primaryShop?.address}
    count={cart.reduce((sum,item)=>sum+item.quantity,0)} estimate={Number.isFinite(estimatedTotalAmount)?estimatedTotalAmount:0}
    name={customerName} phone={customerPhone} payment={paymentMethod} cashDisabled={false} paymentMethods={paymentMethods}
    errors={formErrors} nameRef={nameInputRef} phoneRef={phoneInputRef}
    onName={value=>{setCustomerName(value);setFormErrors(v=>({...v,name:""}));}}
    onPhone={value=>{const edit=editSAPhone(customerPhone,value);setCustomerPhone(edit.value);setPhoneEditError(edit.error);setFormErrors(v=>({...v,phone:edit.error??""}));}}
    onPayment={choosePayment} onClose={onBack} onReview={handleNextToStep2}
    onEdit={()=>setCurrentStep(1)} onPlace={()=>void submitReviewedPickup(false)}
    onRetryQuote={()=>void reviewPickupQuote()}
    onStopQuote={()=>activeQuote.current?.abort(new Error("Price check stopped. Your cart is still here."))}
    onRetryPrevious={()=>void submitReviewedPickup(true)} quote={pickupQuote?.quote??null} reviewNotes={pickupQuote?.intent.items.map(item=>({id:item.menu_item_id,notes:item.notes??""}))}
    locationIssue={!userLocation?checkoutLocationIssue:null} error={pickupQuoteError} enabled={orderingEnabled} canSubmit={canSubmitPickup}
    priceConflict={activePriceConflict} onReviewUpdatedPrice={()=>void reviewUpdatedPrice()} updatedReview={updatedReview}
    retrySummary={hasUnresolvedPickup&&retrySummary?{...retrySummary,shopName:shops.find(shop=>shop.id===retrySummary.shopId)?.name}:null}
    unresolved={hasUnresolvedPickup} manualRecovery={manualRecovery} recovery={orderingEnabled?serverRecovery:null} recoveryChecking={recoveryChecking} legacyManual={legacyManual} staleLocalDraft={staleLocalDraft}
    onCheckRecovery={()=>void refreshRecovery()} onResolveRecovery={action=>void resolveServerRecovery(action)}
    onOpenOrders={()=>setCurrentScreen("order-tracking")}
    onClearStaleDraft={()=>{if(localKey&&session?.user?.id&&!local.marker&&serverRecovery?.phase==="clear"){clearLocalPickupRequest(session.user.id,localKey);clearSubmittedUnits(session.user.id,localKey);setPickupQuote(null);setPickupQuoteError("");setCurrentStep(1);void refreshRecovery();}}}
    shopMissing={!primaryShop} online={isOnline}
    confirmedPickup={confirmedPickup} onDone={()=>void finishVerifiedPickup()}/>;

}
