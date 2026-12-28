import {pickupCartLineKey} from "../services/pickupCartRules";
import { MAX_PICKUP_ITEM_QUANTITY } from "../services/pickupMapping";
import React from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { 
  ShoppingBag, 
  Trash2, 
  Plus, 
  Minus, 
  ArrowRight, 
  Store, 
  Sparkles, 
  MessageSquare,
  AlertCircle
} from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import {QuantityValue} from "./QuantityValue";
import { CartItem, Shop } from "../types";
import { BlurUpImage } from "./BlurUpImage";
import { DEFAULT_MENU_IMAGE } from "../utils";

interface CartDrawerProps {
  isOpen: boolean;
  fulfillment?: "collection" | "delivery";
  onClose: () => void;
  cart: CartItem[];
  shops: Shop[];
  onUpdateQuantity: (
    itemId: string,
    shopId: string,
    delta: number,
    specialInstructions?: string,
    customizations?: { name: string; price: number }[]
  ) => void;
  onRemoveItem: (
    itemId: string,
    shopId: string,
    specialInstructions?: string,
    customizations?: { name: string; price: number }[]
  ) => void;
  onClearCart: () => void;
  onProceedToCheckout?: () => void;
  triggerHaptic?: (pattern?: number | number[]) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  fulfillment = "collection",
  onClose,
  cart,
  shops,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
  triggerHaptic,
}) => {
  const reduceMotion=useReducedMotion();
  const activeShopId = cart.length > 0 ? cart[0].shopId : null;
  const activeShop = shops.find((s) => s.id === activeShopId);

  const subtotal = cart.reduce((sum, item) => {
    const customSum = (item.selectedCustomizations || []).reduce((c, val) => c + val.price, 0);
    return sum + (item.price + customSum) * item.quantity;
  }, 0);

  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const estDeliveryFee = fulfillment === "collection" ? 0 : 15.0;
  const serviceFee = fulfillment === "collection" ? 0 : 2.5;
  const estimatedTotal = subtotal > 0 ? subtotal + estDeliveryFee + serviceFee : 0;

  const handleCheckoutClick = () => {
    if (triggerHaptic) triggerHaptic(15);
    onClose();
    onProceedToCheckout?.();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Your cart"
      maxHeight="max-h-[88dvh]"
      contentLayout="split"
      triggerHaptic={triggerHaptic}
    >
      <div className="le-polish-cart flex flex-col flex-1 min-h-0 overflow-hidden">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="w-20 h-20 rounded-3xl bg-orange-50 dark:bg-slate-800 flex items-center justify-center text-orange-500 mb-4 border border-orange-100 dark:border-slate-700">
              <ShoppingBag className="w-10 h-10 stroke-[1.5]" />
            </div>
            <h4 className="text-lg font-black text-slate-900 dark:text-white">Cart is empty</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs font-medium">
              Add a meal to start.
            </p>
            <button
              onClick={onClose}
              className="mt-6 px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-orange-600/25 active:scale-[0.98] transition-all cursor-pointer"
            >
              Browse menus
            </button>
          </div>
        ) : (
          <>
            {/* Active Shop Banner */}
            {activeShop && (
              <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-700 shrink-0 border border-slate-200/80 dark:border-slate-700">
                    <BlurUpImage src={activeShop.logo} alt={activeShop.name} fallbackKind="shop" imageWidth={160} className="w-full h-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white [overflow-wrap:anywhere]">
                      {activeShop.name}
                    </p>
                    <p className="text-[12px] text-slate-600 dark:text-slate-300 flex items-center gap-1 [overflow-wrap:anywhere]">
                      <Store className="w-3 h-3 text-orange-500 shrink-0" />
                      <span>{activeShop.address || "Local Kitchen"}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (triggerHaptic) triggerHaptic(10);
                    onClearCart();
                  }}
                  className="flex items-center gap-1 min-h-[44px] text-[12px] font-semibold text-rose-700 dark:text-rose-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2.5 py-1 rounded-lg transition-colors cursor-pointer shrink-0"
                  title="Clear Cart"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              </div>
            )}

            {/* Scrollable Cart Items List */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3">
              <AnimatePresence initial={false}>
                {cart.map((item) => {
                  const customSum = (item.selectedCustomizations || []).reduce((c, val) => c + val.price, 0);
                  const itemUnitPrice = item.price + customSum;
                  const itemTotalPrice = itemUnitPrice * item.quantity;

                  return (
                    <motion.div
                      key={pickupCartLineKey(item)}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? {opacity:1,y:0} : { opacity: 0, y: -5 }}
                      transition={reduceMotion ? {duration:0} : { duration: 0.18 }}
                      className="le-polish-card bg-white dark:bg-slate-800/80 rounded-2xl p-3 border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex items-start gap-3 relative"
                    >
                      {/* Item Thumbnail */}
                      <div className="size-12 sm:size-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-700 shrink-0 relative">
                        <BlurUpImage src={item.image || DEFAULT_MENU_IMAGE} alt={item.name} fallbackKind="food" imageWidth={160} className="w-full h-full" />
                      </div>

                      {/* Item Details */}
                      <div className="flex-1 min-w-0">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                          <h5 className="min-w-0 text-[14px] font-semibold text-slate-900 dark:text-white [overflow-wrap:anywhere]">
                            {item.name}
                          </h5>
                          <span className="text-[14px] font-bold tabular-nums text-right text-orange-800 dark:text-orange-300 [overflow-wrap:anywhere] max-w-[6rem]">
                            R {itemTotalPrice.toFixed(2)}
                          </span>
                        </div>

                        {/* Customizations tags */}
                        {item.selectedCustomizations && item.selectedCustomizations.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {item.selectedCustomizations.map((c, cIdx) => (
                              <span
                                key={cIdx}
                                className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200/50 dark:border-orange-900/40"
                              >
                                + {c.name} (R{c.price})
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Special instructions */}
                        {item.specialInstructions && (
                          <p className="mt-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 italic flex items-center gap-1">
                            <MessageSquare className="w-2.5 h-2.5 text-orange-500 shrink-0" />
                            <span className="truncate">"{item.specialInstructions}"</span>
                          </p>
                        )}

                        {/* Quantity and Controls Row */}
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12px] text-slate-600 dark:text-slate-300 font-medium">
                            R {itemUnitPrice.toFixed(2)} each
                          </span>

                          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/80 p-1 rounded-xl border border-slate-200/60 dark:border-slate-600/60">
                            <button
                              type="button"
                              onClick={() => {
                                if (triggerHaptic) triggerHaptic(8);
                                onUpdateQuantity(
                                  item.id,
                                  item.shopId,
                                  -1,
                                  item.specialInstructions,
                                  item.selectedCustomizations
                                );
                              }}
                              className="min-h-[44px] min-w-[44px] motion-safe:active:scale-[0.98] disabled:opacity-50 flex items-center justify-center rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-2xs hover:bg-orange-50 hover:text-orange-600 transition-colors cursor-pointer"
                              aria-label={item.quantity === 1 ? `Remove ${item.name}` : `Decrease quantity of ${item.name}`}
                            >
                              {item.quantity === 1 ? (
                                <Trash2 className="w-3 h-3 text-rose-500" />
                              ) : (
                                <Minus className="w-3 h-3" />
                              )}
                            </button>

                            <span className="w-6 text-center text-sm tabular-nums font-semibold text-slate-900 dark:text-white">
                              <QuantityValue value={item.quantity}/>
                            </span>

                            <button
                              type="button"
                              onClick={() => {
                                if (triggerHaptic) triggerHaptic(8);
                                onUpdateQuantity(
                                  item.id,
                                  item.shopId,
                                  1,
                                  item.specialInstructions,
                                  item.selectedCustomizations
                                );
                              }}
                              className="min-h-[44px] min-w-[44px] motion-safe:active:scale-[0.98] disabled:opacity-50 flex items-center justify-center rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-2xs hover:bg-orange-50 hover:text-orange-600 transition-colors cursor-pointer"
                              disabled={cart.filter(line=>line.id===item.id&&line.shopId===item.shopId).reduce((sum,line)=>sum+line.quantity,0) >= MAX_PICKUP_ITEM_QUANTITY}
                              aria-label={`Increase quantity of ${item.name}`}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {/* Bill Breakdown Summary Card */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200/60 dark:border-slate-700/60 space-y-2 mt-4">
                <div className="flex justify-between text-[13px] text-slate-600 dark:text-slate-300 font-medium">
                  <span>Subtotal ({totalItemsCount} {totalItemsCount === 1 ? "item" : "items"})</span>
                  <span className="font-bold text-slate-900 dark:text-white">R {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[13px] text-slate-600 dark:text-slate-300 font-medium">
                  <span>{fulfillment === "collection" ? "Pickup fee" : "Estimated Delivery"}</span>
                  <span className="font-bold text-slate-900 dark:text-white">R {estDeliveryFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[13px] text-slate-600 dark:text-slate-300 font-medium">
                  <span>Service fee</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {fulfillment === "collection" && serviceFee === 0 && <span className="text-emerald-700 dark:text-emerald-300">Promotion · </span>}
                    R{serviceFee.toFixed(2)}
                  </span>
                </div>
                <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between text-sm font-black text-slate-900 dark:text-white">
                  <span>{fulfillment === "collection" ? "Estimated pay at shop" : "Est. Total"}</span>
                  <span className="text-orange-800 dark:text-orange-300 tabular-nums">
                    R {estimatedTotal.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Checkout CTA Bar */}
            <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
              {!onProceedToCheckout ? (
                <>
                  <p role="status" className="mb-2 text-center text-sm text-slate-700 dark:text-slate-300">
                    Ordering paused · Estimate <strong className="whitespace-nowrap tabular-nums">R{estimatedTotal.toFixed(2)}</strong>
                  </p>
                  <button type="button" onClick={onClose} className="le-polish-primary w-full min-h-[48px] rounded-2xl px-3 py-3 text-sm font-semibold text-white">
                    Keep browsing
                  </button>
                </>
              ) : <button
                type="button"
                onClick={handleCheckoutClick}
                className="le-polish-primary w-full min-h-[48px] py-3 px-3 text-white rounded-2xl font-semibold text-[14px] flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span className="bg-white/20 px-2 py-0.5 rounded-md text-[11px]">
                    {totalItemsCount}
                  </span>
                  <span>Proceed to Checkout</span>
                </div>
                <div className="flex items-center gap-1.5 tabular-nums text-sm">
                  <span>R {estimatedTotal.toFixed(2)}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>}
            </div>
          </>
        )}
      </div>
    </BottomSheet>
  );
};
