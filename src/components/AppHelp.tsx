import { useState,useEffect,useRef,useId,lazy,Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HelpCircle, X, ChevronRight, Map, Bell, Star, Store, ShoppingBag, Bike, Clock, Sparkles, Volume2, VolumeX, Music, MessageCircle } from 'lucide-react';
import { audioHelper, SoundType } from '../lib/audioHelper';
const DeliveryChatWidget = lazy(() => import('./ChatWidget').then(m => ({default:m.DeliveryChatWidget})));

export function AppHelp({
  currentScreen = "splash",
  cartCount = 0,
  activeOrder = null,
  userProfile = null,
}: {
  currentScreen?: string;
  cartCount?: number;
  activeOrder?: any;
  userProfile?: any;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef=useRef<HTMLDivElement>(null), titleId=useId();
  useEffect(()=>{
    if(!isOpen)return;
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const scrollbar=document.body.style.overflow;
    document.body.style.overflow="hidden";
    const focusable=()=>Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')??[]).filter(el=>el.getClientRects().length>0);
    focusable()[0]?.focus({preventScroll:true});
    const keydown=(event:KeyboardEvent)=>{
      if(event.key === "Escape"){event.preventDefault();setIsOpen(false);}
      else if(event.key==="Tab"){
        const items=focusable(),first=items[0],last=items.at(-1);
        if(!first||!last){event.preventDefault();dialogRef.current?.focus();return;}
        if(event.shiftKey&&(document.activeElement===first||!dialogRef.current?.contains(document.activeElement))){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&(document.activeElement===last||!dialogRef.current?.contains(document.activeElement))){event.preventDefault();first.focus();}
      }
    };
    window.addEventListener("keydown",keydown);
    return()=>{window.removeEventListener("keydown",keydown);document.body.style.overflow=scrollbar;if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[isOpen]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [, setMuteTrigger] = useState(false);
  const soundsMuted=audioHelper.getMuteStatus();

  // Define screens where the floating help button is contextually helpful.
  const activeHelpScreens = ["home", "discover", "explore", "store-info", "order-history", "notifications", "contact"];
  
  // Dynamic conflict avoidance: Only show help when browsing non-critical screens AND when floating checkout is NOT active.
  const shouldShowButton = activeHelpScreens.includes(currentScreen) && cartCount === 0;
  
  const floatingGuide = currentScreen === "explore";
  const hasActiveDelivery = activeOrder && (activeOrder.status === 'out_for_delivery' || activeOrder.status === 'ready' || activeOrder.status === 'preparing' || activeOrder.status === 'confirmed' || activeOrder.status === 'pending');

  return (
    <>
      {hasActiveDelivery ? (
        <AnimatePresence>
          {shouldShowButton && (
            <div className="fixed bottom-[92px] right-4 md:right-6 md:bottom-6 z-[90]">
              <Suspense fallback={null}><DeliveryChatWidget
                orderId={activeOrder.id} 
                userId={userProfile?.id || ""} 
                riderName={activeOrder.rider_name || "Rider"} 
                isActive={true} 
              /></Suspense>
            </div>
          )}
        </AnimatePresence>
      ) : (
        <>
          <AnimatePresence>
            {shouldShowButton && (
              <div className={floatingGuide ? "fixed bottom-[92px] right-4 md:right-6 md:bottom-6 z-[90] hidden md:flex" : "le-app-guide-footer relative -mt-16 flex justify-end px-4 pt-2 pb-[calc(92px+env(safe-area-inset-bottom))] max-w-screen-xl mx-auto"}>
              <motion.button
                id="tour-help-trigger"
                initial={{ scale: 0, opacity: 0, y: 15 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0, opacity: 0, y: 15 }}
                transition={{ type: "spring", stiffness: 280, damping: 22 }}
                onClick={() => setIsOpen(true)}
                className="w-11 h-11 md:w-14 md:h-14 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-2 border-slate-200 dark:border-slate-700 rounded-full shadow-lg hover:shadow-xl hover:border-orange-500 hover:text-orange-500 dark:hover:border-orange-500 flex items-center justify-center active:scale-[0.98] group cursor-pointer"
                aria-label="App Guide"
                title="App Guide"
              >
                <HelpCircle className="w-5 h-5 md:w-6 md:h-6 group-hover:scale-110 transition-transform" />
              </motion.button>
              </div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {isOpen && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsOpen(false)}
                  className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-0"
                />
            <motion.div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 rounded-[28px] sm:rounded-[32px] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[88dvh] my-auto"
            >
              <div className="p-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center sticky top-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md z-10">
                <div className="flex items-center gap-3">
                  <div className="bg-orange-100 dark:bg-orange-500/20 p-2 rounded-xl">
                    <HelpCircle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <h2 id={titleId} className="text-xl font-black tracking-tight text-slate-900 dark:text-white">How it Works</h2>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  aria-label="Close guide"
                  className="w-11 h-11 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full flex items-center justify-center text-slate-500 transition-colors active:scale-[0.98]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto custom-scrollbar space-y-6">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-3">Welcome to LocalEats</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    Find nearby kitchens, browse their menus and order for pickup. Pay at the shop.
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-3">Your Journey</h3>
                  <div className="space-y-3">
                    <FeatureRow icon={Store} title="1. Find a Store" desc="Browse nearby shops and their menus." />
                    <FeatureRow icon={ShoppingBag} title="2. Customize Order" desc="Choose your meals and add any special instructions." />
                    <FeatureRow icon={Map} title="3. Check location" desc="Allow location to check whether pickup is available." />
                    <FeatureRow icon={ShoppingBag} title="4. Track pickup" desc="Check Orders for updates and collect when the shop marks it ready." />
                  </div>
                </div>

                <div className="bg-orange-50 dark:bg-orange-500/10 p-5 rounded-2xl border border-orange-100 dark:border-orange-500/20">
                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-orange-600 mt-0.5 shrink-0" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Pickup area</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                        Browse any listed menu. Order for pickup within 4 km when the shop is open and pickup is available.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Cognitive Audio Psychology Center */}
                <div className="bg-slate-50 dark:bg-slate-800/60 p-5 rounded-[24px] border border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Music className="w-5 h-5 text-orange-500" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">App sounds</h3>
                    </div>
                    
                    <button type="button" aria-label="Mute app sounds" aria-pressed={soundsMuted}
                      onClick={() => {
                        audioHelper.toggleMute();
                        // Force state update by toggling local dummy trigger
                        setMuteTrigger(prev => !prev);
                        // Play demo sound if unmuted
                        if (!audioHelper.getMuteStatus()) {
                          audioHelper.play('alert');
                        }
                      }}
                      className={`min-h-11 px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                        audioHelper.getMuteStatus() 
                          ? 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400' 
                          : 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400'
                      }`}
                    >
                      {soundsMuted ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          Muted
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          Active
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                    {soundsMuted?"App sounds are muted. Unmute to preview.":"Preview the sounds used for order updates, or mute them."}
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {[
                      { id: 'placed' as SoundType, label: 'Order sent', emoji: '🛒', desc: 'Warm chime' },
                      { id: 'confirmed' as SoundType, label: 'Order accepted', emoji: '✓', desc: 'Double chime' },
                      { id: 'ready' as SoundType, label: 'Ready for pickup', emoji: '🛍️', desc: 'Triple chime' },
                      { id: 'delivered' as SoundType, label: 'Order collected', emoji: '🎉', desc: 'Final chime' }
                    ].map((sound) => (
                      <button
                        key={sound.id}
                        type="button"
                        disabled={soundsMuted}
                        onClick={() => audioHelper.play(sound.id)}
                        className="disabled:opacity-60 disabled:cursor-not-allowed motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 p-2.5 bg-white dark:bg-slate-900 hover:border-orange-500/50 dark:hover:border-orange-500/40 border border-slate-100 dark:border-slate-800 rounded-xl text-left transition-all hover:scale-[1.02] active:scale-[0.98] group cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-tight">{sound.label}</span>
                          <span className="text-xs motion-safe:group-hover:animate-bounce">{sound.emoji}</span>
                        </div>
                        <p className="text-[9px] text-slate-400 font-bold mt-1 line-clamp-1">{sound.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3.5 pt-2">
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      setTimeout(() => {
                        window.dispatchEvent(new CustomEvent('localeats_start_interactive_tour'));
                      }, 250);
                    }}
                    className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-orange-600/15 transition-all active:scale-[0.98] text-center flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 motion-safe:animate-bounce" />
                    Start interactive guide
                  </button>

                  <button
                    onClick={() => {
                      setIsOpen(false);
                      // Give a tiny frame delay so help closes beautifully before tour runs
                      setTimeout(() => {
                        window.dispatchEvent(new CustomEvent('localeats_restart_tour'));
                      }, 250);
                    }}
                    className="w-full py-3.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-[0.98] text-center flex items-center justify-center gap-2 border border-slate-100 dark:border-slate-700 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                    View welcome guide
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
        </>
      )}
    </>
  );
}

function FeatureRow({ icon: Icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <div className="flex gap-4 items-start group">
      <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700 shrink-0 shadow-sm">
        <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
      </div>
      <div>
        <p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p>
        <p className="text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium mt-0.5">{desc}</p>
      </div>
    </div>
  );
}
