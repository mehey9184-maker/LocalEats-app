import {OrdersManagement} from "./components/OrdersManagement";
import {DashboardOverview} from "./components/DashboardOverview";
import {MenuManagement} from "./components/MenuManagement";
import {MerchantMobileNavigation} from "./components/MerchantMobileNavigation";
import {LocalEatsLogo} from "./components/LocalEatsLogo";
import {registerVerifiedShopId} from "./utils/shopOwnership";
import {useScreenScrollMemory} from "./hooks/useScreenScrollMemory";
import {motion,useReducedMotion} from "framer-motion";
import {LayoutDashboard,UtensilsCrossed,ReceiptText,Bike,ChevronLeft,ChevronRight} from "lucide-react";
import {cn} from "./lib/utils";
import {bindMenu} from "./services/MerchantApi";
const user={id:"local-editor",name:"Local kitchen"};
const shop={id:"local-shop",name:"Corner Kitchen",linked_rider_id:"local-rider",is_open:true,is_active:true,
  approval_status:"approved",owner_id:user.id,menu_editing_enabled:true,menu_photos_enabled:false};
const shops=[shop];
const tabs=["dashboard","menu","orders"];
function currentTab(){const tab=location.hash.slice(1);return tabs.includes(tab)?tab:"orders"}
const api=(path,body)=>request("dashboard",path,body);
function Kitchen(){
  const [orders,refresh]=useRead(async()=>(await api("orders")).orders);
  const [menu,refreshMenu]=useRead(async()=>{
    const r=await fetch("/api/local/menu",{cache:"no-store",signal:AbortSignal.timeout(5000)});
    if(!r.ok)throw Error();
    const {menu_items}=await r.json();
    if(!Array.isArray(menu_items)||menu_items.some(i=>i.shop_id!=="local"))throw Error();
    registerVerifiedShopId(user.id,shop.id);
    return menu_items.map(i=>({...i,shop_id:shop.id}));
  });
  bindMenu(menu||[],refreshMenu);
  const [activeTab,navigate]=useState(currentTab);
  const remember=useScreenScrollMemory(activeTab);
  const reduceNavMotion=useReducedMotion(),topNavScrollRef=useRef(null);
  const navAttention={};
  const lowStockMenuCount=(menu||[]).filter(i=>i.stock_quantity!=null&&i.stock_quantity<5).length;
  const pendingOrdersCount=orders?.filter(o=>o.status==="pending").length;
  /*original-nav-items*/
  const setActiveTab=tab=>{
    if(tab==="riders"&&location.port==="4722"){
      window.open("http://127.0.0.1:4723/","_blank","noopener,noreferrer");return;
    }
    if(!tabs.includes(tab))return unavailable();
    remember(tab);location.hash=tab;
  };
  useEffect(()=>{
    const sync=()=>{navigate(currentTab());refresh();refreshMenu()};
    window.addEventListener("hashchange",sync);return ()=>window.removeEventListener("hashchange",sync)
  },[]);
  const [mode,setMode]=useState(false);
  const lock=useRef(false);
  async function change(id,status){
    if(lock.current)return;
    if(!["preparing","ready"].includes(status)){unavailable();return}
    lock.current=true;
    try{
      const {revision}=orders.find(o=>o.id===id);
      await api("orders/"+id+"/"+status,{revision});
    }catch(e){
      try{
        if((await api("orders")).orders.find(o=>o.id===id)?.status!==status)toast.error(e.message);
      }catch{toast.error("Update unconfirmed. Refresh after reconnecting.")}
    }finally{await refresh();lock.current=false}
  }
  const [sound,setSound]=useState(false);
  return <div className="min-h-screen bg-surface text-on-surface">
    {!mode&&<header className="fixed top-0 w-full z-50 bg-white/70 dark:bg-surface-container-lowest/70 backdrop-blur-xl shadow-sm shadow-orange-900/5">
      <div className="flex justify-between items-center px-2.5 sm:px-4 md:px-6 h-16 max-w-[1600px] mx-auto">
        {/*original-desktop*/}
        <span className="text-xs font-bold text-on-surface-variant">Local practice</span>
      </div>
    </header>}
    <main className={cn("px-4 md:px-6 max-w-7xl mx-auto",mode?"pt-4 pb-6":"pt-[72px] md:pt-20 pb-28 md:pb-10")}>
    {activeTab==="dashboard"&&menu&&<DashboardOverview orders={orders||[]} orderReadState={orders?"fresh":"unverified"}
      loading={!orders} shops={shops} user={user} onNavigate={setActiveTab} currentShop={shop}
      menuItems={menu} menuReadState="ready" onEditProfile={unavailable} darkMode={false}
      onRefresh={async()=>{await Promise.all([refresh(),refreshMenu()]);return shop}}/>}
    <div hidden={activeTab!=="menu"}>{menu&&<MenuManagement shops={shops} user={user}
      menuSnapshot={{scope:user.id+":"+shop.id,state:"ready",items:menu}}/>}</div>
    {activeTab==="orders"&&<OrdersManagement orders={orders||[]} currentShop={shop} orderReadState={orders?"fresh":"unverified"} loading={!orders} onRefresh={refresh}
    kitchenMode={mode} setKitchenMode={setMode} soundAlerts={sound} setSoundAlerts={setSound} onUpdateStatus={change}
    onRequestRider={()=>toast.info("Mark ready to offer this delivery.")} onDispatchToRider={unavailable}
    onUnassignRider={unavailable} onDeleteAllOrders={unavailable} onTabChange={setActiveTab}
    sendRiderNudge={unavailable}/>}
    </main>
    {!mode&&<MerchantMobileNavigation navItems={navItems} activeTab={activeTab} setActiveTab={setActiveTab}
      navAttention={navAttention} isMobileMoreOpen={false} onMore={unavailable}/>}
  </div>;
}
mount(Kitchen);
