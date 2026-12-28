import React, { memo } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Star,
  Plus,
  Heart,
  Store,
  Sparkles,
  ShoppingBag,
  MapPin,
  MapPinOff,
  BookOpen,
  Flame,
} from "lucide-react";
import { Shop, MenuItem } from "../types";
import { BlurUpImage } from "./BlurUpImage";
import {shopRatingLabel,pickupDistanceLabel} from '../services/catalogFacts';
import {isOutsidePickupArea} from '../services/pickupMapping';
import {shopCardTrustState,shopWarningGuidance} from '../services/shopCardTrustState';
import {
  getShopStatus,
  isShopAway,
  DEFAULT_MENU_IMAGE,
  formatRand,
} from "../utils";

export const ShopCard = memo(
  ({
    shop,
    isFollowed,
    onStoreInfo,
    triggerHaptic,
    dataSaverEnabled,
    priorityImage = false,
    locationGuidanceVisible = false,
    orderingEnabled = true,
  }: {
    shop: Shop;
    isFollowed: boolean;
    onStoreInfo: (id: string) => void;
    triggerHaptic: (pattern?: number | number[]) => void;
    dataSaverEnabled?: boolean;
    /** Prioritize the first visible Home image. */
    priorityImage?: boolean;
    locationGuidanceVisible?: boolean;
    orderingEnabled?: boolean;
  }) => {
    const reduceMotion=useReducedMotion();
    const status = getShopStatus(shop);
    const outsidePickupArea = isOutsidePickupArea(shop);
    const locationUnknown = shop.distance === undefined;
    const browseOnly = outsidePickupArea || locationUnknown;
    const centralLocation = locationUnknown && (locationGuidanceVisible || !orderingEnabled);
    const notAcceptingOrders = status.message === "Away / Not Accepting Orders";
    const trustState=shopCardTrustState({
      outsidePickupArea,locationUnknown,notAcceptingOrders,
      isOpen:status.isOpen,
      nextOpeningTime:status.nextOpeningTime,
    });

    const warning=shopWarningGuidance({outsidePickupArea,locationUnknown,notAcceptingOrders,isOpen:status.isOpen,
      openingTime:shop.opening_time,closingTime:shop.closing_time,storedActive:shop.stored_is_active});
    // Dynamic price tier based on menu items average
    const getPriceTier = (s: Shop) => {
      if (!s.menu || s.menu.length === 0) return "R";
      const avg = s.menu.reduce((acc, item) => acc + (item.price || 0), 0) / s.menu.length;
      if (avg < 45) return "R";
      if (avg < 80) return "RR";
      return "RRR";
    };

    // Appetizing food cover photo based on category or menu items
    const getShopHeroImage = (s: Shop) => {
      if (s.images && typeof s.images[0] === "string" && s.images[0].trim() && !s.images[0].includes("unsplash.com/photo-1546069901-ba9599a7e63c")) {
        return s.images[0];
      }
      if (s.menu && s.menu.length > 0 && s.menu[0].image) {
        return s.menu[0].image;
      }
      // Never imply a merchant uploaded a stock photo. Prefer the shop's actual logo.
      return s.logo_url || s.logo || "";
    };

    const heroImage = getShopHeroImage(shop);
    const priceTier = getPriceTier(shop);
    const distanceStr = pickupDistanceLabel(shop.distance);
    const etaStr = orderingEnabled ? trustState.actionHint : "Browse menu only";

    return (
      <motion.div
        layoutId={reduceMotion ? undefined : `shop-card-${shop.id}`}
        variants={{
          hidden: reduceMotion ? {opacity:1,y:0,scale:1} : { opacity: 0, y: 15, scale: 0.98 },
          show: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
              type: "spring",
              damping: 25,
              stiffness: 300,
            },
          },
        }}
        whileHover={reduceMotion ? undefined : { y: -3, transition: { duration: 0.18 } }}
        whileTap={reduceMotion ? undefined : { scale: 0.98 }}
        onClick={() => {
          triggerHaptic();
          onStoreInfo(shop.id);
        }}
        role="button"
        tabIndex={0}
        aria-label={outsidePickupArea
          ? `${shop.name}. ${distanceStr} away. Outside the 4 kilometer pickup area. Browse menu only.`
          : locationUnknown
            ? orderingEnabled ? `${shop.name}. Location needed to order. Browse menu only.` : `${shop.name}. Ordering paused. Browse menu only.`
            : notAcceptingOrders
              ? warning.availability?.title==="Closed now"
                ? `${shop.name}. Closed now. ${warning.availability.detail} Browse menu only.`
                : `${shop.name}. Not taking orders. Browse menu only.`
              : !status.isOpen
                ? `${shop.name}. Closed. Browse menu only.`
                : `${shop.name}. ${distanceStr} away. ${orderingEnabled ? "View menu." : "Ordering paused. Browse menu only."}`}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            triggerHaptic();
            onStoreInfo(shop.id);
          }
        }}
        className={`le-radius-card flex flex-col rounded-[28px] overflow-hidden transition-all duration-200 cursor-pointer relative group border w-full h-full active:scale-[0.98] motion-reduce:active:scale-100 motion-reduce:transition-none transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
          browseOnly
            ? "bg-slate-50 dark:bg-slate-900/80 border-slate-300 dark:border-slate-700 shadow-none hover:shadow-sm hover:border-slate-400 dark:hover:border-slate-600"
            : `bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-orange-400 dark:hover:border-orange-500/40 ${!status.isOpen ? "opacity-80" : ""}`
        }`}
      >
        {/* Top Half: Appetite-Appealing Hero Image */}
        <div className="aspect-[16/10] sm:aspect-video w-full overflow-hidden relative bg-slate-100 dark:bg-slate-800 shrink-0">
          {dataSaverEnabled ? (
            <div className="w-full h-full flex items-center justify-center bg-slate-200 dark:bg-slate-800">
              <span className="text-slate-600 dark:text-slate-300 font-bold text-xs uppercase tracking-widest px-4 text-center">
                [ Image Hidden - Data Saver ]
              </span>
            </div>
          ) : (
            <BlurUpImage
              src={heroImage}
              alt={shop.name}
              fallbackKind="shop"
              compactFallback
              priority={priorityImage}
              className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                browseOnly ? "grayscale-[0.85] saturate-[0.35] contrast-[0.9]" : !status.isOpen ? "grayscale-[0.35]" : ""
              }`}
              blurHash={`https://picsum.photos/seed/${shop.id}/10/10?blur=10`}
            />
          )}

          {/* Gradient Overlay for Text Contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />
          {/* Wash only the photo, never its status or text, so the reason stays legible. */}
          {browseOnly && (
            <div aria-hidden="true" className="absolute inset-0 z-[1] bg-white/50 dark:bg-slate-950/45 pointer-events-none" />
          )}

          {/* Absolute Overlays: Gastro Highlights */}
          <div className="absolute top-3 left-3 right-[calc(50%+4px)] min-w-0 flex flex-col items-start gap-1 z-10">
            {shop.is_special && !browseOnly ? (
              <span className="inline-flex max-w-full items-center gap-1 bg-gradient-to-r from-orange-600 to-amber-500 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-md backdrop-blur-md">
                <Flame className="w-3 h-3 fill-current" />
                Township Favourite
              </span>
            ) : (
              <span className="inline-flex max-w-full min-w-0 items-center gap-1 bg-slate-900/85 text-white text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-md">
                <span className="min-w-0 truncate" title={shop.category || "Local Spot"}>{priceTier} • {shop.category || "Local Spot"}</span>
              </span>
            )}
          </div>

          {/* Status & ETA Badge */}
          <div className="absolute top-3 right-3 left-[calc(50%+4px)] min-w-0 flex flex-wrap justify-end items-start gap-1.5 z-10">
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1 text-[11px] font-bold leading-snug px-2 py-0.5 min-h-[22px] rounded-full shadow-md backdrop-blur-md border ${
                browseOnly
                  ? "bg-white text-slate-900 border-slate-400 dark:bg-slate-100 dark:text-slate-900"
                  : status.isOpen && !notAcceptingOrders
                    ? "bg-emerald-500/90 text-white border-emerald-400/80"
                    : "bg-slate-900/85 text-slate-200 border-slate-700"
              }`}
            >
              {(browseOnly||notAcceptingOrders) && <MapPinOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
              <span className="min-w-0 [overflow-wrap:anywhere]">{centralLocation?(warning.availability?.title||"Browse only"):!browseOnly && warning.availability ? warning.availability.title : <>{trustState.badge}</>}</span>
            </span>

            {/* Heart indicator for Followed */}
            {isFollowed && (
              <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1.5 rounded-full shadow-md border border-slate-100 dark:border-slate-800">
                <Heart className="w-3.5 h-3.5 text-orange-500 fill-current" />
              </div>
            )}
          </div>

          {/* Bottom Floating Pill inside Hero: ETA and Distance */}
          {!centralLocation&&<div className="absolute bottom-2.5 left-3 right-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 items-end text-white text-[11px] font-bold z-10 drop-shadow-sm">
            <div className="flex min-w-0 justify-self-start items-center gap-1 bg-black/50 backdrop-blur-md px-2 py-0.5 rounded-lg border border-white/10">
              {browseOnly
                ? <BookOpen className="w-3 h-3 text-white" aria-hidden="true" />
                : <ShoppingBag className="w-3 h-3 text-orange-400" aria-hidden="true" />}
              <span className="min-w-0 [overflow-wrap:anywhere]" aria-label={etaStr}>{browseOnly?"Browse only":etaStr}</span>
            </div>
            <div className="flex min-w-0 justify-self-end items-center text-right gap-1 bg-black/50 backdrop-blur-md px-2 py-0.5 rounded-lg border border-white/10">
              <MapPin className="w-3 h-3 text-amber-400" />
              <span className="min-w-0 [overflow-wrap:anywhere]" aria-label={distanceStr}>{locationUnknown?"Distance unknown":distanceStr}</span>
            </div>
          </div>}
        </div>

        {/* Bottom Half: Merchant Info & Decision Metrics */}
        <div className="p-4 sm:p-5 flex flex-col flex-grow flex-1 gap-2 min-h-[110px] relative overflow-hidden transition-all duration-300">
          <div className="flex justify-between items-start gap-2">
            <h4 className="min-w-0 text-base font-bold text-slate-900 dark:text-white group-hover:text-orange-600 transition-colors flex items-start gap-1.5">
              <span className="min-w-0 [overflow-wrap:anywhere]">{shop.name}</span>
              <div className="shrink-0 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 p-0.5 rounded-full" title="Shop listing">
                <Store className="w-4 h-4" />
              </div>
            </h4>
          </div>

          {/* Social Proof & Rating Metrics */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-bold">
            <div className="flex items-center gap-1 bg-amber-500/10 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-lg border border-amber-500/20">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span className="font-black">{shopRatingLabel(shop)}</span>
            </div>

            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">•</span>

            <span className="text-[12px] min-w-0 [overflow-wrap:anywhere] font-medium text-slate-600 dark:text-slate-300">
              {shop.address || "Local Kitchen"}
            </span>
          </div>

          <div className="flex items-center gap-2 mt-auto pt-1 overflow-hidden flex-wrap">
            {browseOnly && !centralLocation && (
              <div className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                <MapPinOff className="w-4 h-4 shrink-0 text-slate-700 dark:text-slate-200" aria-hidden="true" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {outsidePickupArea ? "Outside pickup area" : "Location needed to order"} · {warning.location?.detail}
                </span>
              </div>
            )}
            {warning.availability && (
              <p className="w-full [overflow-wrap:anywhere] text-xs font-medium text-slate-700 dark:text-slate-300 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2">
                {!centralLocation&&<><span className="font-bold text-slate-900 dark:text-white">{warning.availability.title}</span> · </>}{warning.availability.detail}
              </p>
            )}
            {trustState.hoursHint && (
              <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                {trustState.hoursHint}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    );
  }
);

export const MenuItemSkeleton = memo(() => (
  <div className="bg-white dark:bg-slate-900/50 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 flex gap-4 animate-pulse shadow-sm">
    <div className="size-20 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
    </div>
    <div className="flex-1 flex flex-col justify-between py-1 space-y-2">
      <div className="space-y-2">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-3/4 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
        </div>
        <div className="h-3 bg-slate-100 dark:bg-slate-800/60 rounded-md w-full relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
        </div>
      </div>
      <div className="flex items-center justify-between pt-2">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-16 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
        </div>
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-xl w-20 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
        </div>
      </div>
    </div>
  </div>
));

export const MenuItemCard = memo(
  ({
    item,
    shop,
    addToCart,
    showAlert,
    setCurrentScreen,
    onSelect,
    onRequestLocation,
    locationChecking = false,
  }: {
    item: MenuItem;
    shop: Shop;
    addToCart?: (
      item: MenuItem,
      shopId: string,
      quantity?: number,
      specialInstructions?: string,
      selectedCustomizations?: { name: string; price: number }[],
    ) => void;
    showAlert: (title: string, message: string) => void;
    setCurrentScreen?: (screen: any) => void;
    onSelect?: (item: MenuItem) => void;
    onRequestLocation?: () => void;
    locationChecking?: boolean;
  }) => {
    const reduceMotion=useReducedMotion();
    const status = getShopStatus(shop);
    const outsidePickupArea = isOutsidePickupArea(shop);
    const locationUnknown = shop.distance === undefined;
    const isUnavailable = outsidePickupArea || locationUnknown || !status.isOpen || item.is_available === false || isShopAway(shop);

    const handleAction = () => {
          if (outsidePickupArea) {
            showAlert("Outside your pickup area", "This shop is more than 4 km away. You can browse its real menu, but ordering is unavailable from your current location.");
            return;
          }
          if (locationUnknown) {
            if (locationChecking) return;
            if (onRequestLocation) onRequestLocation();
            else showAlert("Location needed", "You can browse real menus. Allow genuine location access to check pickup eligibility before ordering.");
            return;
          }
          if (!status.isOpen) {
            showAlert(
              status.message === "Away / Not Accepting Orders" ? "Pickup unavailable" : "Closed",
              status.message === "Away / Not Accepting Orders" ? "This shop is not accepting orders. Try again later." : "This shop is closed. Browse now and check again when it opens.",
            );
            return;
          }
          if (isShopAway(shop)) {
            showAlert(
              "Ordering Disabled",
              "This shop is not accepting pickup orders. Try again later."
            );
            return;
          }
          if (item.is_available === false) {
            showAlert("Out of Stock", "This item is currently sold out.");
            return;
          }
          if (onSelect) {
            onSelect(item);
          } else if (addToCart && setCurrentScreen) {
            addToCart(item, shop.id, 1);
            setCurrentScreen("checkout");
          }
    };

    return (
      <motion.div
        variants={{
          hidden: reduceMotion ? {opacity:1,y:0,scale:1} : { opacity: 0, y: 10, scale: 0.98 },
          show: { opacity: 1, y: 0, scale: 1 },
        }}
        whileHover={reduceMotion ? undefined : { scale: 1.01 }}
        whileTap={reduceMotion ? undefined : {scale:0.98,transition:{duration:0.18,ease:[0.22,1,0.36,1]}}}
        className="le-product-card le-menu-product relative bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex group hover:border-orange-500/40 hover:shadow-md transition-all motion-reduce:transition-none cursor-pointer shadow-xs"

      >
        {/* Food Thumbnail with high-contrast ratio */}
        <div className="le-product-photo size-20 shrink-0 relative [&_button]:z-10 bg-slate-100 dark:bg-slate-800">
          <BlurUpImage
            src={item.image || DEFAULT_MENU_IMAGE}
            imageWidth={160}
            alt={item.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            blurHash={`https://picsum.photos/seed/${item.id}/10/10?blur=10`}
          />
          {item.customizations && item.customizations.length > 0 && (
            <div className="absolute bottom-1 right-1 bg-black/70 backdrop-blur-xs text-amber-300 p-1 rounded-md">
              <Sparkles className="w-2.5 h-2.5" />
            </div>
          )}
        </div>

        {/* Item Content & Price Action */}
        <div className="flex-1 flex flex-col justify-between py-0.5 min-w-0">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h4 className="min-w-0 font-bold text-sm text-slate-900 dark:text-white tracking-tight group-hover:text-orange-600 transition-colors [overflow-wrap:anywhere]">
                {item.name}
              </h4>
            </div>
            {item.description&&<p className="text-[12px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2 leading-relaxed">
              {item.description}
            </p>}
            {item.dietary_tags && item.dietary_tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {item.dietary_tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-bold tracking-tight bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-1">
            <p className="shrink-0 whitespace-nowrap font-bold tabular-nums text-[#c2410c] dark:text-orange-300 text-sm tracking-tight">
              {item.displayPrice || formatRand(item.price || 0)}
            </p>

            <button
              type="button"
              onClick={handleAction}
              disabled={locationUnknown && locationChecking}
              aria-label={locationUnknown && onRequestLocation ? "Check location for " + item.name : undefined}
              className={`le-product-action min-h-[44px] min-w-0 after:absolute after:inset-0 after:content-[''] max-w-full px-3.5 flex items-center justify-center gap-1.5 whitespace-nowrap text-[12px] font-semibold ${
                isUnavailable
                  ? locationUnknown && onRequestLocation ? "bg-orange-50 text-orange-800 dark:bg-orange-950 dark:text-orange-200 cursor-pointer disabled:opacity-60" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                  : "bg-[#c2410c] text-white group-hover:bg-orange-800 cursor-pointer"
              }`}
            >
              <span>
                {outsidePickupArea
                  ? "Outside area"
                  : locationUnknown
                    ? locationChecking ? "Checking…" : onRequestLocation ? "Check location" : "Location needed"
                  : !status.isOpen
                    ? status.message === "Away / Not Accepting Orders" ? "Unavailable" : "Closed"
                    : isShopAway(shop)
                    ? "Away"
                    : item.is_available === false
                      ? "Sold Out"
                      : item.customizations && item.customizations.length > 0
                        ? "Customise"
                        : "Add"}
              </span>
              {!isUnavailable && <Plus className="w-3.5 h-3.5 shrink-0" />}
            </button>
          </div>
        </div>
      </motion.div>
    );
  }
);
