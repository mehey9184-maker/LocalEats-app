import {Navigation,MessageCircle,Share2} from "lucide-react";

/** Neutral secondary menu tools; shared by menu, reviews and shop information. */
export function StoreMenuActions({onDirections,onHelp,onShare,copied}:{onDirections:()=>void;onHelp:()=>void;onShare:()=>void;copied:boolean}){
 return (
          <div className="grid grid-cols-3 gap-2 mb-3 sm:flex sm:flex-wrap">
            <button
              onClick={onDirections}
              className="le-store-action min-h-11 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-2 sm:px-5 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-xl font-semibold text-xs motion-safe:active:scale-[0.98] transition-colors cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              Directions
            </button>
            <button
              onClick={onHelp}
              className="le-store-action min-h-11 px-2 sm:px-5 py-2 flex-col sm:flex-row border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-xl flex items-center justify-center gap-1 sm:gap-2 font-semibold text-xs motion-safe:active:scale-[0.98] transition-colors cursor-pointer"
              title="Automated menu help"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Menu help</span>
            </button>
            <button
              onClick={onShare}
              className="le-store-action min-h-11 px-2 sm:px-5 py-2 flex-col sm:flex-row border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-xl flex items-center justify-center gap-1 sm:gap-2 font-semibold text-xs motion-safe:active:scale-[0.98] transition-colors cursor-pointer"
              title="Share this menu deep link"
            >
              <Share2 className="w-4 h-4 text-orange-600" />
              <span>{copied ? "Link Copied! ✓" : "Share Menu"}</span>
            </button>
          </div>
 );
}
