import React from "react";
import {isFinishedPickup} from "../services/pickupOrderViews";
import type {PickupOrder} from "../pickup/client";
import type {Shop} from "../types";
import {pickupDirectionsUrl} from "../services/customerNotificationExperience";
import { ArrowLeft, Bell, Trash2, CheckCircle2, ShoppingBag, Info, AlertTriangle, MoreHorizontal, Settings } from "lucide-react";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp?: string | number;
  read?: boolean;
  type?: "order" | "promo" | "info" | "warning" | string;
  orderId?: string;
  data?: {pickupStage?:string};
}

interface NotificationsScreenProps {
  notifications: NotificationItem[];
  signedIn?:boolean;
  loading?:boolean;
  error?:boolean;
  onRetry?:()=>void;
  onBack: () => void;
  onRead: (id: string) => void;
  onDelete: (id: string) => void;
  onTrackPickup?: (orderId: string) => void;
  pickupOrders?: PickupOrder[];
  shops?: Shop[];
  onViewOrderHistory?: () => void;
  acknowledgedPickupIds?: string[];
  onSettings?: () => void;
}

export function NotificationsScreen({
  notifications = [],
  signedIn=true,loading=false,error=false,onRetry,
  onBack,
  onRead,
  onDelete,
  onTrackPickup,
  pickupOrders = [],
  shops = [],
  onViewOrderHistory,
  acknowledgedPickupIds = [],
  onSettings,
}: NotificationsScreenProps) {
  const getIcon = (type?: string) => {
    switch (type) {
      case "order":
        return <ShoppingBag className="w-5 h-5 text-orange-500" />;
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case "success":
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      default:
        return <Info className="w-5 h-5 text-slate-500 dark:text-slate-300" />;
    }
  };

  const formatTime = (timestamp?: string | number) => {
    if (!timestamp) return "Time unavailable";
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return String(timestamp);
    return date.toLocaleString("en-ZA", {timeZone:"Africa/Johannesburg",hourCycle:"h23",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit" });
  };

  const acknowledged = new Set(acknowledgedPickupIds);
  const pickupById=new Map(pickupOrders.filter(o=>o.delivery_type==="collection").map(o=>[o.id,o]));
  const recent = notifications.filter(n=>!(n.type==="order"&&n.orderId&&acknowledged.has(n.orderId)));
  // Archived reminders represent local acknowledgement, not a new server event.
  // Keep one row per order, preferring the latest real notification if available.
  const historyByOrder = new Map<string,NotificationItem>();
  for(const n of notifications) if(n.type==="order"&&n.orderId&&acknowledged.has(n.orderId)){
    const previous=historyByOrder.get(n.orderId);
    if(!previous||Number(n.timestamp??0)>Number(previous.timestamp??0))historyByOrder.set(n.orderId,n);
  }
  for(const id of acknowledged)if(!historyByOrder.has(id))historyByOrder.set(id,{id:"local-reminder:"+id,orderId:id,title:"Pickup reminder",message:"",read:true,type:"order"});
  const reminderHistory=[...historyByOrder.values()];

  return (
    <div className="min-h-[100dvh] bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] p-2 -ml-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="le-customer-page-title text-slate-900 dark:text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-orange-500" />
              Notifications
            </h1>

          </div>
        </div>
        {onSettings&&<button type="button" onClick={onSettings} aria-label="Notification settings" className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"><Settings aria-hidden="true" className="size-5"/></button>}
      </div>

      {/* Notifications List */}
      <div className="max-w-2xl mx-auto p-4 space-y-3">
        {signedIn&&error&&<div role="status" className="rounded-xl border border-amber-200 p-4 text-sm dark:border-amber-800">{notifications.length?"Couldn't refresh alerts. Showing last known alerts.":"Couldn't load alerts."}{onRetry&&<button type="button" disabled={loading} onClick={onRetry} className="ml-2 min-h-11 px-3 font-semibold underline disabled:opacity-50">{loading?"Retrying…":"Retry"}</button>}</div>}
        {signedIn&&loading&&!error&&<p role="status" className="text-sm text-slate-600 dark:text-slate-300">Checking alerts…</p>}
        {recent.length>0&&<div className="flex items-center justify-between pt-1">
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">Recent alerts</h2>
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{error||loading?"Last known alerts":recent.some(n=>!n.read)?"New updates":"All caught up"}</span>
        </div>}
        {!signedIn ? <p className="py-8 text-center text-sm">Sign in to see your pickup alerts.</p> : recent.length === 0 && reminderHistory.length === 0 && !error && !loading ? (
          <div className="text-center py-16 px-4">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-400">
              <Bell className="w-8 h-8 opacity-40" />
            </div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-1">
              No alerts yet
            </h3>
          </div>
        ) : (
          recent.map((n) => {
            const pickup=!!n.orderId && n.type==="order";
            const order=pickup?pickupById.get(n.orderId!):undefined;
            const finished=!!order&&isFinishedPickup(order);
            const accepted=n.data?.pickupStage==="accepted";
            const title=accepted?"Your order has been accepted":finished?(order?.status==="collected"||order?.status==="completed"?"Pickup collected":"Pickup closed"):pickup&&(!order||order.status!=="ready_for_pickup")?"Pickup ready alert":n.title;
            return (
              <article key={n.id} className={`le-polish-card rounded-2xl border p-4 sm:p-4 bg-white dark:bg-slate-800 shadow-[0_2px_6px_rgba(15,23,42,0.07),0_9px_24px_rgba(15,23,42,0.055)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.25)] ${n.read?"border-slate-200 dark:border-slate-700":"border-orange-200 dark:border-orange-900/50"}`}>
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-slate-100 dark:bg-slate-700/50 shrink-0">{getIcon(n.type)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-[16px] font-bold text-slate-900 dark:text-white break-words">{title}</h3>
                      {!n.read&&<span aria-label="Unread" className="size-2 shrink-0 rounded-full bg-orange-600"/>}
                    </div>
                    {pickup?<p className="text-[13px] font-medium text-slate-600 dark:text-slate-300">Order #{n.orderId?.slice(0,8)}{accepted?" · Verified status":n.timestamp!==undefined?" · "+formatTime(n.timestamp):""}</p>:
                      <><p className="text-[14px] leading-relaxed text-slate-700 dark:text-slate-200 break-words">{n.message}</p>{n.timestamp!==undefined&&<p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">{formatTime(n.timestamp)}</p>}</>}
                  {accepted&&<p className="text-sm text-slate-700 dark:text-slate-200">{n.message}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 mt-2">
                  {finished&&onViewOrderHistory?(<button type="button" className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-semibold dark:border-slate-600" onClick={()=>{onRead(n.id);onViewOrderHistory();}}>View history</button>):!finished&&n.orderId && onTrackPickup ? (
                    <button type="button" className="le-polish-primary min-h-[44px] flex-1 sm:flex-none rounded-xl bg-[#c2410c] hover:bg-orange-800 text-white px-4 text-[14px] font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                      onClick={()=>{onRead(n.id);onTrackPickup(n.orderId!);}}>{order?.status==="ready_for_pickup"?"Track pickup":"View order"}</button>
                  ):!n.read&&<button type="button" onClick={()=>onRead(n.id)} className="min-h-[44px] rounded-xl px-3 text-[14px] text-slate-700 dark:text-slate-100 font-semibold">Mark read</button>}
                  {order?.status==="ready_for_pickup"&&order.delivery_type==="collection"&&pickupDirectionsUrl(shops.find(s=>s.id===order.shop_id))&&
                    <a href={pickupDirectionsUrl(shops.find(s=>s.id===order.shop_id))} target="_blank" rel="noopener noreferrer" onClick={()=>onRead(n.id)} className="min-h-11 inline-flex items-center justify-center rounded-xl border border-slate-300 px-3 text-sm font-semibold dark:border-slate-600">Directions</a>}
                  <details className="group">
                    <summary aria-label="More notification actions" className="list-none cursor-pointer min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"><MoreHorizontal aria-hidden="true" className="size-5"/></summary>
                    <div className="mt-2 space-y-1">
                      {pickup&&<p className="text-xs font-medium text-slate-600 dark:text-slate-300">{accepted?n.message:finished||order?.status!=="ready_for_pickup"?"Earlier alert. Check Orders.":n.message}</p>}
                      <button type="button" onClick={()=>onDelete(n.id)} className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-rose-700 dark:text-rose-300"><Trash2 aria-hidden="true" className="size-4"/>Delete alert</button>
                    </div>
                  </details>
                </div>
              </article>
            );
          })
        )}
        {reminderHistory.length>0&&(
          <section aria-label="Reminder history" className="pt-3 space-y-2">
            <h2 className="font-display text-[16px] font-bold text-slate-900 dark:text-white">Reminder history</h2>
            <p className="text-[14px] font-medium leading-relaxed text-slate-600 dark:text-slate-300">Reminders hidden only. Orders and payment are unchanged.</p>
            {reminderHistory.map(n=>(
              <article key={n.orderId} className="le-polish-card flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white dark:bg-slate-800 dark:border-slate-700 p-3.5 shadow-[0_2px_6px_rgba(15,23,42,0.06),0_8px_20px_rgba(15,23,42,0.05)]">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200"><CheckCircle2 className="size-5"/></span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-[16px] font-bold text-slate-900 dark:text-white">Pickup reminder</h3>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Order #{n.orderId?.slice(0,8)}</p>
                  <p className="text-xs font-medium text-emerald-800 dark:text-emerald-200"><span aria-hidden="true">Hidden</span><span className="sr-only">Reminder hidden on this device</span>{n.timestamp!==undefined&&<span className="text-slate-600 dark:text-slate-300"> · {formatTime(n.timestamp)}</span>}</p>
                </div>
                {n.orderId&&onTrackPickup&&<button type="button" onClick={()=>{const order=pickupById.get(n.orderId!);if(order&&isFinishedPickup(order)&&onViewOrderHistory)onViewOrderHistory();else onTrackPickup(n.orderId!);}} className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-600 px-3 font-semibold text-[14px] text-slate-700 dark:text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600">{pickupById.get(n.orderId!)&&isFinishedPickup(pickupById.get(n.orderId!)!)&&onViewOrderHistory?"View history":"View pickup"}</button>}
              </article>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
