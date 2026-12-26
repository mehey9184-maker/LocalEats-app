import {useEffect, useRef, useState} from "react";
import {toast} from "sonner";
import type {PickupTrackingOrder} from "../pickup/client";
import type {AppNotification} from "../types";
import {pickupReminderDue, pickupReminderNextCheck, schedulePickupReminder, canAcknowledgeReadyPickup, type PickupReminderState} from "../services/pickupReminder";

type History = {userId: string; orders: PickupTrackingOrder[] | null; refreshing: boolean; error: boolean};

export function usePickupReadyReminder(
  uid: string | null | undefined,
  history: History | null,
  notifications: AppNotification[],
  openTracking: (orderId: string) => void,
) {
  const [reminderRevision, refreshAcknowledgement] = useState(0);
  const memory = useRef(new Map<string, PickupReminderState>());
  const displayed = useRef(new Map<string, string | number>());
  const keyFor = (orderId: string) => `localeats-pickup-reminder:${uid}:${orderId}`;
  // Only a local acknowledgement expiry is persisted, never order details. Scoped by
  // account + order so reopening the installed app or another tab does not revive it.
  const devicePrefix = "localeats-pickup-ack-v1:";
  const acknowledgementLifetime = 7 * 24 * 60 * 60_000;
  const deviceKey = (key:string) => devicePrefix+key;
  const readDeviceAcknowledgement = (key:string):boolean => {
    try {
      const raw=localStorage.getItem(deviceKey(key));
      if(raw===null)return false;
      const until=Number(raw);
      if(Number.isFinite(until)&&until>Date.now()&&until<=Date.now()+acknowledgementLifetime)return true;
      localStorage.removeItem(deviceKey(key));
    }catch{/* Storage can be unavailable in private mode. */}
    return false;
  };
  const read = (key: string): PickupReminderState => {
    if(readDeviceAcknowledgement(key))return {acknowledged:true};
    const cached = memory.current.get(key);
    if (cached) return cached;
    try {
      const state = JSON.parse(sessionStorage.getItem(key) ?? "{}");
      return state && typeof state === "object" ? state : {};
    } catch {
      return {};
    }
  };
  const save = (key: string, state: PickupReminderState) => {
    memory.current.set(key, state);
    try {
      if(state.acknowledged===true)localStorage.setItem(deviceKey(key),String(Date.now()+acknowledgementLifetime));
      else if(state.snoozedUntil!==undefined)localStorage.removeItem(deviceKey(key));
    }catch{/* Browser storage may be blocked; tab-scoped fallback remains. */}
    try { sessionStorage.setItem(key, JSON.stringify(state)); } catch { /* Still dedupe in this tab. */ }
  };
  const readyOrders = () => {
    if (!uid || history?.userId !== uid || history.error || history.refreshing) return [];
    return (history.orders ?? []).filter(order =>
      order.user_id === uid && order.delivery_type === "collection" && order.status === "ready_for_pickup"
    );
  };
  const dismiss = (key: string) => {
    const id = displayed.current.get(key);
    if (id !== undefined) toast.dismiss(id);
    displayed.current.delete(key);
  };

  useEffect(() => {
    if (!history || history.refreshing) return;
    const ready = readyOrders();
    const activeKeys = new Set(ready.map(order => keyFor(order.id)));
    for (const key of displayed.current.keys()) {
      if (!activeKeys.has(key)) dismiss(key);
    }
    if (document.visibilityState !== "visible" || !navigator.onLine) return;
    const now = Date.now();
    let nextAt:number|undefined;
    for (const order of ready) {
      const key = keyFor(order.id);
      const times = notifications
        .filter(event => event.type === "order" && event.data?.pickupStage!=="accepted" && event.orderId === order.id && Number.isFinite(event.timestamp))
        .map(event => event.timestamp);
      const readyAt = times.length ? Math.max(...times) : undefined;
      const state=read(key);
      if (!pickupReminderDue(state, readyAt, now)) {
        const due=pickupReminderNextCheck(state,readyAt,now);
        if(due!==undefined&&(nextAt===undefined||due<nextAt))nextAt=due;
        continue;
      }
      save(key, {automaticShown: true});
      displayed.current.set(key, toast.info("Your pickup is still ready", {
        description: "Check your order for pickup details.",
        action: {label: "Track pickup", onClick: () => openTracking(order.id)},
        onDismiss: () => displayed.current.delete(key),
        onAutoClose: () => displayed.current.delete(key),
      }));
    }
    const timer=nextAt===undefined?undefined:setTimeout(()=>refreshAcknowledgement(value=>value+1),Math.min(nextAt-now,60_000));
    return ()=>{if(timer!==undefined)clearTimeout(timer);};
  }, [uid, history, notifications, openTracking,reminderRevision]);
  useEffect(()=>{
    const wake=()=>refreshAcknowledgement(value=>value+1);
    document.addEventListener("visibilitychange",wake);window.addEventListener("online",wake);
    return()=>{document.removeEventListener("visibilitychange",wake);window.removeEventListener("online",wake);};
  },[]);

  useEffect(() => () => {
    for (const id of displayed.current.values()) toast.dismiss(id);
    displayed.current.clear();
    memory.current.clear();
  }, [uid]);

  useEffect(()=>{
    if(!uid)return;
    const ownPrefix=devicePrefix+`localeats-pickup-reminder:${uid}:`;
    const sync=(event:StorageEvent)=>{
      if(!event.key?.startsWith(ownPrefix))return;
      const key=event.key.slice(devicePrefix.length);
      memory.current.delete(key);
      try{sessionStorage.removeItem(key);}catch{/* Optional. */}
      if(event.newValue!==null)dismiss(key);
      refreshAcknowledgement(value=>value+1);
    };
    window.addEventListener("storage",sync);
    try{
      const expired:string[]=[];
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i);
        if(key?.startsWith(ownPrefix)&&Number(localStorage.getItem(key))<=Date.now())expired.push(key);
      }
      expired.forEach(key=>localStorage.removeItem(key));
    }catch{/* Storage can be unavailable. */}
    return()=>window.removeEventListener("storage",sync);
  },[uid]);

  const updatePickupReminder = (orderId: string, action: "acknowledge" | "snooze", feedback?:{inlineFeedback?:boolean}) => {
    if (!canAcknowledgeReadyPickup(uid,history,orderId)) {toast.info("Refresh your pickup before dismissing this reminder.");return false;}
    const key = keyFor(orderId);
    const state = action === "snooze" ? schedulePickupReminder(Date.now()) : {acknowledged: true};
    save(key, state);
    dismiss(key);
    refreshAcknowledgement(value => value + 1);
    const remaining=history?.orders?.filter(order=>order.user_id===uid&&order.delivery_type==="collection"&&order.status==="ready_for_pickup"&&!read(keyFor(order.id)).acknowledged).length??0;
    if(action==="snooze"||!feedback?.inlineFeedback)toast.success(action === "snooze" ? "Reminder set for this open tab in 10 minutes" : `Got it. Reminder #${orderId.slice(0,8)} hidden. ${remaining ? `${remaining} other ready pickup${remaining===1?"":"s"} still need${remaining===1?"s":""} your attention.` : "Your pickup remains in Orders → Tracking."}`);
    return true;
  };
  return {updatePickupReminder, isReadyAcknowledged: (orderId: string) => !!uid && read(keyFor(orderId)).acknowledged === true};
}
