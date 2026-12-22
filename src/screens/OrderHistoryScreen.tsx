import { ArrowLeft, ShoppingBag, Clock, Receipt, PackageCheck, MapPin, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Shop } from "../types";
import { pickupStatus, type PickupOrder, type PickupOrderDetail, type PickupHistoryBefore, type PickupHistoryPage } from "../pickup/client";
import { readPickupWithDeadline } from "../services/pickupRead";
import { PickupOrderTabs } from "../components/PickupOrderTabs";
import { historyPickups,isAcknowledgedReady,isFinishedPickup } from "../services/pickupOrderViews";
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

  if (!result) return <p role="status" className="text-xs">Loading pickup receipt…</p>;
  if ("error" in result) return (
    <>
      <p role="status" className="text-xs">Couldn’t load the pickup receipt.</p>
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
        <p className="mt-2 text-xs">Confirmed payment details are unavailable for this pickup.</p>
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
        {open ? "Hide pickup receipt" : "View pickup receipt"}
      </summary>
      {open && (
        <div className="pb-3 text-slate-700 dark:text-slate-200">
          <PickupReceiptBody order={order} readOrder={readOrder} />
        </div>
      )}
    </details>
  );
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
}

export function OrderHistoryScreen({
  signedIn, orders, error, refreshing, shops, readOrder, readOlder, historyCursor, onBack, onRetry, onSignIn, onBrowse, onStoreInfo, onTracking, onViewPickup,isReadyAcknowledged,
}: OrderHistoryScreenProps) {
  const initialBefore = historyCursor ?? ((orders?.length ?? 0) >= 50 ? orders?.at(-1) : undefined);
  const anchor = signedIn
    ? JSON.stringify([orders?.[0]?.user_id ?? initialBefore?.user_id, orders?.[0]?.id,
        initialBefore?.id, initialBefore?.created_at]) : "";
  const scope = useRef(anchor);
  scope.current = anchor;
  const pendingPage = useRef<AbortController | null>(null);
  const [older, setOlder] = useState<{anchor:string;rows:PickupOrder[];more:boolean;busy:boolean;failed:boolean}>({
    anchor:"",rows:[],more:true,busy:false,failed:false,
  });
  useEffect(() => {
    pendingPage.current?.abort();
    pendingPage.current = null;
    return () => pendingPage.current?.abort();
  }, [anchor]);
  const extra = older.anchor === anchor ? older.rows : [];
  const history = [...(orders ?? []), ...extra]; // raw cursor and deduplication, not filtered UI
  const displayedHistory=historyPickups(orders,extra,isReadyAcknowledged);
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
      <div className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 pt-3 pb-3">
        <div className="mx-auto max-w-2xl flex items-center gap-2 mb-3">
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="min-h-[44px] min-w-11 grid place-items-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-[23px] font-bold leading-tight text-slate-900 dark:text-white">
              Order history
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Acknowledged and past pickups
            </p>
          </div>
        </div>

        {onTracking&&<PickupOrderTabs active="history" onTracking={onTracking} onHistory={()=>{}}/>}
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5 sm:px-6 space-y-5">
        {signedIn && error && (
          <div className="rounded-2xl border border-amber-200 p-4 dark:border-amber-800">
            <p role="status" className="text-sm text-slate-700 dark:text-slate-200">
              {orders?.length ? "Couldn’t refresh pickup orders. The status below is from the last successful update." : "Couldn’t load pickup orders."}
            </p>
            <button type="button" onClick={onRetry} disabled={refreshing}
              className="mt-2 min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-semibold disabled:opacity-50 dark:border-slate-600">
              {refreshing ? "Retrying…" : "Retry"}
            </button>
          </div>
        )}
        {!signedIn ? (
          <div className="py-16 text-center">
            <h2 className="font-semibold">Sign in to see your pickup orders</h2>
            <button type="button" onClick={onSignIn} className="mt-4 min-h-[44px] rounded-xl bg-orange-600 px-6 text-sm font-bold text-white">
              Sign in
            </button>
          </div>
        ) : orders === null && !error ? (
          <div className="space-y-4" role="status" aria-label="Loading pickup orders">
            {[1, 2, 3].map((n) => (
              <div
                key={`history-skeleton-${n}`}
                className="p-4 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-sm motion-safe:animate-pulse space-y-3"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1.5 w-1/2">
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded-md w-3/4" />
                    <div className="h-3 bg-slate-100 dark:bg-slate-700/60 rounded-md w-1/2" />
                  </div>
                  <div className="space-y-1.5 w-20 flex flex-col items-end">
                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded-md w-14" />
                    <div className="h-4 bg-slate-100 dark:bg-slate-700/60 rounded-full w-16" />
                  </div>
                </div>
                <div className="h-10 bg-slate-100 dark:bg-slate-700/40 rounded-2xl" />
                <div className="flex justify-between pt-1">
                  <div className="h-3 bg-slate-100 dark:bg-slate-700/50 rounded w-20" />
                  <div className="h-7 bg-slate-200 dark:bg-slate-700 rounded-xl w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : error && !orders?.length ? null : displayedHistory.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-400">
              <Receipt className="w-8 h-8 opacity-40" />
            </div>
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-1">
              {initialBefore ? "No pickups in recent orders" : (orders?.length?"No history yet":"No pickup orders yet")}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto mb-6">
              {initialBefore ? "Load older orders to check your pickup history." : (orders?.length?"Your current pickups are in Tracking. Acknowledged reminders and finished pickups appear here.":"Your pickup orders and their latest status will appear here.")}
            </p>
            <button type="button" onClick={onBrowse}
              className="min-h-[44px] rounded-xl bg-orange-600 px-6 text-xs font-bold text-white">
              Browse pickup shops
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
                    <h3 className="font-display text-[18px] leading-snug font-bold break-words text-slate-900 dark:text-white">
                      {shop?.name || `Store #${order.shop_id}`}
                    </h3>
                    <p className="text-[13px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1 mt-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {dateStr}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">Order #{String(order.id).slice(0, 8)}</p>
                  </div>
                  <div className="text-right max-w-[7rem] break-words">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Order total</p>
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
                {acknowledged&&<p className="text-xs text-slate-600 dark:text-slate-300">Reminder hidden on this device. The shop still needs to confirm collection.</p>}

                {order.items && Array.isArray(order.items) && (
                  <div className="text-[14px] leading-relaxed text-slate-700 dark:text-slate-200">
                    {order.items.map((it: any, idx: number) => (
                      <span key={idx}>
                        {it.quantity || 1}x {it.name || "Menu item"}
                        {idx < order.items.length - 1 ? ", " : ""}
                      </span>
                    ))}
                  </div>
                )}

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
                      View current menu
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
