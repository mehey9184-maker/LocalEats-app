import { Bell, Search } from "lucide-react";
import { CustomerThemeButton } from "./CustomerThemeButton";

const action = "flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-orange-600";

/** Home has only frequent actions. Settings belongs to Profile. */
export function CustomerHeaderActions({dark,onToggleTheme,onSearch,onNotifications,unreadCount,orderAttentionKey}:{dark:boolean;onToggleTheme:()=>void;onSearch:()=>void;onNotifications:()=>void;unreadCount:number;orderAttentionKey?:string}){
 return <div data-home-action-group role="group" aria-label="Home quick actions" className="inline-flex w-max shrink-0 items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
  <button type="button" id="tour-search-bar" aria-label="Search stores" className={action} onClick={onSearch}><Search className="size-5" aria-hidden="true"/></button>
  <button type="button" aria-label={unreadCount>0?`Notifications, ${unreadCount} unread`:"Notifications"} className={"relative "+action} onClick={onNotifications}>
   <Bell key={orderAttentionKey??"idle"} className={"size-5"+(orderAttentionKey&&unreadCount>0?' le-order-bell-attention':'')} aria-hidden="true"/>
   {unreadCount>0&&<span aria-hidden="true" className="absolute top-1 right-1 flex h-[17px] min-w-[17px] items-center justify-center whitespace-nowrap rounded-full border border-white bg-[#c2410c] px-0.5 text-[10px] font-bold leading-none text-white dark:border-slate-900">{unreadCount>9?"9+":unreadCount}</span>}
  </button>
  <CustomerThemeButton dark={dark} onToggle={onToggleTheme}/>
 </div>;
}
