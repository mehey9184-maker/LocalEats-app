import {ScreenSkeleton} from "../components/ScreenSkeleton";
import { ArrowLeft, ShoppingBag, Clock, Receipt, PackageCheck, MapPin, ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Shop } from "../types";
import { pickupStatus, type PickupOrder, type PickupOrderDetail, type PickupHistoryBefore, type PickupHistoryPage } from "../pickup/client";
import { readPickupWithDeadline } from "../services/pickupRead";
import { PickupOrderTabs } from "../components/PickupOrderTabs";
import { historyPickups,isAcknowledgedReady,isFinishedPickup,readableHistoryItems,retainOlderHistoryOnArrival } from "../services/pickupOrderViews";
import { requireRealLocation } from "../services/pickupMapping";
import { pickupReceipt, type PickupReceipt } from "../services/pickupReceipt";

type ReadOrder = (orderId: string, signal: AbortSignal) => Promise<PickupOrderDetail>;

function PickupReceiptBody({ order, readOrder }: { order: PickupOrder; readOrder: ReadOrder }) {
  const { id, user_id, shop_id, revision } = order;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ receipt: PickupReceipt | null } | { error: true }>();

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const detail = await readPickupWithDeadline(signal => readOrder(id, signal), { signal: controller.signal });
        if (!controller.signal.aborted) {
          setResult({ receipt: pickupReceipt(detail, { id, user_id, shop_id, revision }) });
        }
      } catch {
        if (!controller.signal.aborted) setResult({ error: true });
      }
    })();
    return () => controller.abort();
  }, [attempt, id, user_id, shop_id, revision, readOrder]);

  if (!result) return <p role="status" className="text-xs">Loading receipt…</p>;
  if ("error" in result) return (
    <>
      <p role="status" className="text-xs">Couldn’t load receipt.</p>
      <button type="button" className="min-h-[44px] text-xs font-semibold text-orange-700 dark:text-orange-300"
        onClick={() => { setResult(undefined); setAttempt(previous => previous + 1); }}>
        Retry receipt
      </button>
    </>
  );
  const { receipt } = result;
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
        <dt>Order number</dt>
        <dd className="text-right font-semibold">#{receipt?.orderNumber ?? id.slice(0, 8)}</dd>
        {receipt?.payment && (
          <>
            <dt>Amount paid</dt>
            <dd className="text-right font-semibold">R {receipt.payment.amount.toFixed(2)}</dd>
            <dt>Payment method</dt>
            <dd className="text-right font-semibold">{receipt.payment.method === "cash" ? "Cash" : "Card machine"}</dd>
          </>
        )}
        {receipt?.collectedAt && (
          <>
            <dt>Collected at</dt>
            <dd className="text-right font-semibold">
              <time dateTime={receipt.collectedAt}>{new Date(receipt.collectedAt).toLocaleString(undefined, {
                dateStyle: "medium", timeStyle: "short",
              })}</time>
            </dd>
          </>
        )}
      </dl>
      {!receipt?.payment && (
        <p className="mt-2 text-xs">Payment details unconfirmed.</p>
      )}
    </>
  );
}

function PickupReceiptPanel({ order, readOrder }: { order: PickupOrder; readOrder: ReadOrder }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="rounded-2xl border border-slate-200 px-3 dark:border-slate-700"
      onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="min-h-[44px] cursor-pointer py-3 text-sm font-semibold text-slate-900 dark:text-white">
        {open ? "Hide receipt" : "View receipt"}
      </summary>
      {open && (
        <div className="pb-3 text-slate-700 dark:text-slate-200">
          <PickupReceiptBody order={order} readOrder={readOrder} />
        </div>
      )}
    </details>
  );
}

function PickupClosureReason({order,readOrder}:{order:PickupOrder;readOrder:ReadOrder}){
 const [result,setResult]=useState<string|null>(null),[busy,setBusy]=useState(false);
 const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>request.current?.abort(),[]);
 const read=async()=>{if(request.current)return;const controller=new AbortController();request.current=controller;setBusy(true);
 try{const detail=await readPickupWithDeadline(signal=>readOrder(order.id,signal),{signal:controller.signal});
 const verified=detail.order;
 if(!verified||verified.id!==order.id||verified.user_id!==order.user_id||verified.shop_id!==order.shop_id||verified.revision!==order.revision||verified.status!=="cancelled"||verified.delivery_type!=="collection")throw Error("Unverified closure");
 const events=(detail.events??[]).filter(event=>event.revision===order.revision);
 if(!controller.signal.aborted){const label=pickupStatus(verified,events);setResult(label==="Pickup closed"?"Closure reason unavailable":label);}
 }catch{if(!controller.signal.aborted)setResult("Closure reason unavailable");}
 finally{request.current=null;if(!controller.signal.aborted)setBusy(false);}};
 return <div className="text-xs"><button type="button" disabled={busy} onClick={()=>void read()} className="min-h-11 font-semibold text-orange-700 dark:text-orange-300 underline disabled:opacity-50">{busy?"Checking…":result?"Check reason again":"Check closure reason"}</button>{result&&<p role="status">{result}</p>}</div>;
}

interface OrderHistoryScreenProps {
  signedIn: boolean;
  orders: PickupOrder[] | null;
  error: boolean;
  refreshing: boolean;
  shops: Shop[];
  readOrder: ReadOrder;
  readOlder?: (before: PickupHistoryBefore, signal: AbortSignal) => Promise<PickupHistoryPage>;
  historyCursor?: PickupHistoryBefore & {user_id:string};
  onBack: () => void;
  onRetry: () => void;
  onSignIn: () => void;
  onBrowse: () => void;
  onStoreInfo: (shopId: string) => void;
  onTracking?: () => void;
  onViewPickup?: (id:string) => void;
  isReadyAcknowledged?: (id:string) => boolean;
  activePickupIds?: readonly string[];
}

export function OrderHistoryScreen({
  signedIn, orders, error, refreshing, shops, readOrder, readOlder, historyCursor, onBack, onRetry, onSignIn, onBrowse, onStoreInfo, onTracking, onViewPickup,isReadyAcknowledged,activePickupIds=[],
}: OrderHistoryScreenProps) {
  const initialBefore = historyCursor ?? ((orders?.length ?? 0) >= 50 ? orders?.at(-1) : undefined);
  const anchor = signedIn
    ? JSON.stringify([orders?.[0]?.user_id ?? initialBefore?.user_id, orders?.[0]?.id,
        initialBefore?.id, initialBefore?.created_at]) : "";
  const scope = useRef(anchor);
  scope.current = anchor;
  const pendingPage = useRef<AbortController | null>(null);
  const previousWindow=useRef<{anchor:string;rows:PickupOrder[];cursor?:PickupHistoryBefore&{user_id:string}}|null>(null);
  const [older, setOlder] = useState<{anchor:string;rows:PickupOrder[];more:boolean;busy:boolean;failed:boolean}>({
    anchor:"",rows:[],more:true,busy:false,failed:false,
  });
  useLayoutEffect(() => {
    const previous=previousWindow.current;
    previousWindow.current={anchor,rows:orders??[],cursor:initialBefore};
    if(previous?.anchor===anchor)return;
    pendingPage.current?.abort();pendingPage.current=null;
    const uid=initialBefore?.user_id;
    if(previous&&uid&&previous.cursor?.user_id===uid&&previous.rows.at(-1)?.id===previous.cursor.id&&orders?.at(-1)?.id===initialBefore?.id){
      setOlder(state=>{
        if(state.anchor!==previous.anchor)return state;
        const retained=retainOlderHistoryOnArrival(previous.rows,orders,state.rows,uid);
        return retained?{anchor,rows:retained,more:state.more,busy:false,failed:false}:state;
      });
    }
  }, [anchor,orders,initialBefore]);
  useEffect(()=>()=>pendingPage.current?.abort(),[]);
  const extra = older.anchor === anchor ? older.rows : [];
  const history = [...(orders ?? []), ...extra]; // raw cursor and deduplication, not filtered UI
  const displayedHistory=historyPickups(orders,extra).filter(order=>!activePickupIds.includes(order.id));
  const loadingOlder = older.anchor === anchor && older.busy;
  const failedOlder = older.anchor === anchor && older.failed;
  const hasOlder = older.anchor === anchor ? older.more : Boolean(initialBefore);
  const loadOlder = async () => {
    const before = extra.at(-1) ?? initialBefore;
    if (!signedIn || !readOlder || !before || error || refreshing || pendingPage.current) return;
    const controller = new AbortController();
    pendingPage.current = controller;
    setOlder({anchor,rows:extra,more:true,busy:true,failed:false});
    try {
      const page = await readPickupWithDeadline(signal => readOlder(before, signal), {signal:controller.signal});
      if (controller.signal.aborted || scope.current !== anchor) return;
      const seen = new Set(history.map(order => order.id));
      if (page.orders.some(order => !order || order.user_id !== before.user_id || order.delivery_type !== "collection" ||
          typeof order.id !== "string" || seen.has(order.id) || !Number.isFinite(Date.parse(order.created_at)))) {
        throw new Error("Older orders could not be verified.");
      }
      const pageIds = new Set(page.orders.map(order => order.id));
      if (pageIds.size !== page.orders.length || (page.has_more && page.orders.length === 0))
        throw new Error("Older orders could not be verified.");
      setOlder({anchor,rows:[...extra,...page.orders],more:page.has_more,busy:false,failed:false});
    } catch {
      if (!controller.signal.aborted && scope.current === anchor)
        setOlder({anchor,rows:extra,more:true,busy:false,failed:true});
    } finally {
      if (pendingPage.current === controller) pendingPage.current = null;
    }
  };
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-28">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 pt-2 pb-2">
        <div className="mx-auto max-w-2xl flex items-center gap-2 mb-2">
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="min-h-[44px] min-w-11 grid place-items-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="le-customer-page-title text-slate-900 dark:text-white">
              Order history
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Past orders
            </p>
          </div>
        </div>

        {onTracking&&<PickupOrderTabs active="history" onTracking={onTracking} onHistory={()=>{}}/>}
      </div>

      <div className="max-w-2xl mx-auto px-4 py-3 sm:px-6 space-y-4">
        {signedIn && error && (
          <div className="rounded-2xl border border-amber-200 p-4 dark:border-amber-800">
            <p role="status" className="text-sm text-slate-700 dark:text-slate-200">
              {orders?.length ? "Refresh failed. Showing last known status." : "Couldn’t load orders."}
            </p>
            <button type="button" onClick={onRetry} disabled={refreshing}
              className="mt-2 min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-semibold disabled:opacity-50 dark:border-slate-600">
              {refreshing ? "Retrying…" : "Retry"}
            </button>
          </div>
        )}
        {!signedIn ? (
          <div className="py-8 text-center">
            <h2 className="font-semibold">Sign in to see past orders</h2>
            <button type="button" onClick={onSignIn} className="mt-4 min-h-[44px] rounded-xl bg-orange-600 px-6 text-sm font-bold text-white">
              Sign in
            </button>
            <button type="button" onClick={onBrowse} className="block mx-auto mt-2 min-h-11 px-4 text-sm font-semibold text-orange-700 dark:text-orange-300">Browse shops</button>
          </div>
        ) : orders === null && !error ? (
          <ScreenSkeleton label="Loading order history…"/>
        ) : error && !orders?.length ? null : displayedHistory.length === 0 ? (
          <div className="text-center py-8 px-4">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-400">
              <Receipt className="w-8 h-8 opacity-40" />
            </div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-1">
              {initialBefore ? "No recent pickups" : (orders?.length?"No history yet":"No pickup orders yet")}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto mb-6">
              {initialBefore ? "Load older orders." : (orders?.length?"Active pickups are in Tracking.":"Your past pickups will appear here.")}
            </p>
            <button type="button" onClick={onBrowse}
              className="min-h-[44px] rounded-xl bg-orange-600 px-6 text-xs font-bold text-white">
              Browse shops
            </button>
          </div>
        ) : (
          displayedHistory.map((order) => {
            const shop = shops.find(s => s.id === order.shop_id);
            const dateStr = order.created_at
              ? new Date(order.created_at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Recent Order";

            const acknowledged=isAcknowledgedReady(order,isReadyAcknowledged);
            const finished=isFinishedPickup(order);
            const payment=order.payment_status==="paid"?"Paid at shop":order.payment_status==="unpaid"?"Unpaid · Pay at shop":"Payment status unavailable";
            let directions:string|undefined;
            if(!finished&&shop&&typeof shop.latitude==="number"&&typeof shop.longitude==="number"){try{const p=requireRealLocation({lat:shop.latitude,lng:shop.longitude});directions="https://www.google.com/maps/dir/?"+new URLSearchParams({api:"1",destination:p.lat+","+p.lng});}catch{}}
            return (
              <article
                key={order.id}
                className="le-polish-card p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 space-y-4 shadow-sm"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-[18px] leading-snug font-bold [overflow-wrap:anywhere] text-slate-900 dark:text-white">
                      {shop?.name || `Store #${order.shop_id}`}
                    </h3>
                    <p className="text-[13px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1 mt-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {dateStr}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">Order #{String(order.id).slice(0, 8)}</p>
                  </div>
                  <div className="text-right max-w-[7rem] [overflow-wrap:anywhere]">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Order total</p>
                    <span className="text-[17px] font-bold tabular-nums text-slate-900 dark:text-white">
                      {order.total_price != null && Number.isFinite(Number(order.total_price))
                        ? `R ${Number(order.total_price).toFixed(2)}` : "Total unavailable"}
                    </span>
                  </div>
                </div>
                <div className={`grid gap-1.5 rounded-xl border px-3.5 py-3 text-left ${acknowledged?"border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30":"border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/50"}`}>
                  <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"><PackageCheck className="size-4 text-orange-700 dark:text-orange-300" aria-hidden="true"/>{pickupStatus(order)}</span>
                  <span className="pl-6 text-[13px] font-medium text-slate-700 dark:text-slate-300">{payment}</span>
                </div>
                {acknowledged&&<p className="text-xs text-slate-600 dark:text-slate-300">Older pickup. Reminder hidden on this device; collection not confirmed.</p>}

                <div className="text-[14px] [overflow-wrap:anywhere] leading-relaxed text-slate-700 dark:text-slate-200">
                  {readableHistoryItems(order.items)?.join(", ")??"Item details unavailable"}
                </div>
                {order.status==="cancelled"&&<PickupClosureReason key={JSON.stringify([order.id,order.user_id,order.revision])} order={order} readOrder={readOrder}/> }

                {order.status === "collected" && order.delivery_type === "collection" && (
                  <PickupReceiptPanel key={JSON.stringify([order.id, order.user_id, order.shop_id, order.revision])}
                    order={order} readOrder={readOrder} />
                )}

                <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700/60 gap-2">

                  {!finished&&onViewPickup&&orders?.some(o=>o.id===order.id)&&<button type="button" onClick={()=>onViewPickup(order.id)} className="min-h-[44px] flex-1 whitespace-nowrap rounded-xl border border-slate-300 dark:border-slate-600 px-2 text-sm font-semibold">View pickup <ChevronRight className="inline size-4" aria-hidden="true"/></button>}
                  {directions&&<a href={directions} target="_blank" rel="noopener noreferrer" className="min-h-[44px] flex-1 whitespace-nowrap inline-flex items-center justify-center gap-1 rounded-xl px-2 text-sm font-semibold text-orange-700 dark:text-orange-300"><MapPin className="size-4" aria-hidden="true"/>Directions</a>}
                  {shop && finished && (
                    <button type="button" onClick={() => onStoreInfo(shop.id)}
                      className="ml-auto min-h-[44px] rounded-xl px-3 text-sm font-semibold text-orange-700 dark:text-orange-300">
                      View menu
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
        {signedIn && readOlder && initialBefore && hasOlder && (
          <div className="space-y-2">
            {failedOlder && <p role="status" className="text-sm text-amber-800 dark:text-amber-200">Couldn’t load older pickup orders. Your current history is still available.</p>}
            <button type="button" disabled={loadingOlder || refreshing || error}
              onClick={() => { void loadOlder(); }}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600">
              {loadingOlder ? "Loading older orders…" : failedOlder ? "Retry older orders" : "Load older orders"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
