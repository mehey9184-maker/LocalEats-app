/** UX06A isolated journey shell; actual UI components, fictional catalog/cart.
 * No App.tsx routing, live session, real location, account or order authority.
 */
import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {SplashScreen} from "../src/screens/SplashScreen";
import {ShopCard,MenuItemCard} from "../src/components/ShopCard";
import {BottomNavigation} from "../src/components/BottomNavigation";
import {FloatingCartButton} from "../src/components/FloatingCartButton";
import {CartDrawer} from "../src/components/CartDrawer";
import {CheckoutScreen} from "../src/screens/CheckoutScreen";
import {AppNotificationToast} from "../src/components/AppNotificationToast";
import {LanguageProvider} from "../src/contexts/LanguageContext";
import {mapPickupShop} from "../src/services/pickupMapping";
import {pickupOrderingEnabled} from "../src/services/customerPickup";
import type {CartItem,Screen,NotificationState} from "../src/types";
import "../src/index.css";

if(pickupOrderingEnabled())throw Error("UX06 fixture must never enable pickup writes");
const raw={id:"fixture-kitchen",name:"Fictional Kota Kitchen",category:"Kota",location:"Demo kitchen",is_active:true,rating:0};
const item={id:"fixture-kota",name:"Classic Demo Kota",price:25,is_available:true,description:"Freshly prepared local food."};
const shop={...mapPickupShop(raw,[item]),distance:1.2};
const muted={...mapPickupShop({...raw,id:"fixture-muted",name:"Fictional Browse Kitchen"},[{...item,id:"fixture-muted-item"}]),distance:undefined};
const shops=[shop,muted];
const fail=()=>{throw Error("Forbidden fixture mutation or real submission")};
const query=new URLSearchParams(location.search);
document.documentElement.classList.toggle("dark",query.get("theme")==="dark");
function Journey(){
 const [stage,setStage]=useState<"welcome"|"catalog">("welcome");
 const [screen,setScreen]=useState<Screen>("home");
 const [selected,setSelected]=useState(shop.id);
 const [cart,setCart]=useState<CartItem[]>([]);
 const [drawer,setDrawer]=useState(false);
 const [notice,setNotice]=useState<NotificationState>(null);
 const [online,setOnline]=useState(true);
 const [moves,setMoves]=useState(0);
 const [events,setEvents]=useState(0);
 const [lastAlert,setLastAlert]=useState("");
 const active=shops.find(s=>s.id===selected)!;
 const move=(s:Screen)=>{setScreen(s);setMoves(n=>n+1);window.scrollTo(0,0);};
 const alert=(title:string,message:string)=>{setLastAlert(title+": "+message);setNotice({type:"info",message:title+": "+message});};
 const add=(m:any)=>{setEvents(n=>n+1);setCart(old=>old.length?old.map(x=>({...x,quantity:x.quantity+1})):[{...m,shopId:active.id,quantity:1,selectedCustomizations:[]}]);};
 const update=(id:string,shopId:string,delta:number)=>setCart(old=>old.map(x=>x.id===id&&x.shopId===shopId?{...x,quantity:x.quantity+delta}:x).filter(x=>x.quantity>0));
 const back=()=>move("store-info");
 return <LanguageProvider>
  {stage==="welcome"?<SplashScreen session={null} userProfile={null} onNext={fail} onLogin={fail} onGuestBrowse={()=>{setStage("catalog");move("home")}}/>:
   screen==="checkout"?<CheckoutScreen userProfile={{fullName:"Demo Customer",phone:"0712345678",address:""} as any} session={null} shops={shops} cart={cart} setCart={setCart} onBack={back} onConfirm={fail} onVerifiedPickupPlaced={fail} onIncompleteProfile={fail} setNotification={setNotice} showAlert={alert} showConfirm={fail} userLocation={null} runWithProcessing={async()=>fail()} setPreviousScreen={()=>{}} setCurrentScreen={move} isOnline={online} triggerHaptic={()=>{}}/>:
   <main className="min-h-[100dvh] bg-white dark:bg-slate-950 text-slate-900 dark:text-white px-4 pt-5 pb-44">
     <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-black">{screen==="store-info"?active.name:screen==="home"?"Explore local kitchens.":"Discover demo kitchens."}</h1>
      <p className="text-sm">Isolated journey fixture — fictional data; no account or order.</p>
      {screen==="store-info"?<MenuItemCard shop={active} item={active.menu[0]} showAlert={alert} onSelect={add}/>:
       <section aria-label="Synthetic catalog" className="grid gap-4 sm:grid-cols-2">{shops.map(s=><div key={s.id}><ShopCard shop={s} isFollowed={false} onStoreInfo={id=>{setSelected(id);move("store-info")}} triggerHaptic={()=>{}} dataSaverEnabled/></div>)}</section>}
      <button type="button" data-testid="offline-toggle" className="min-h-11 border rounded-lg px-3" onClick={()=>setOnline(v=>!v)}>{online?"Simulate offline":"Restore online"}</button>
     </div>
     <BottomNavigation currentScreen={screen} onNavigate={move} activeOrdersCount={0} isOnline={online}/>
     <FloatingCartButton cart={cart} shops={shops} currentScreen={screen} onOpenCart={()=>setDrawer(true)}/>
     <CartDrawer isOpen={drawer} onClose={()=>setDrawer(false)} cart={cart} shops={shops} fulfillment="collection" onUpdateQuantity={update} onRemoveItem={(id,sid)=>setCart(old=>old.filter(x=>x.id!==id||x.shopId!==sid))} onClearCart={()=>setCart([])} onProceedToCheckout={()=>move("checkout")}/>
   </main>}
   <AppNotificationToast notification={notice} onDismiss={()=>setNotice(null)}/>
   <output data-testid="journey-state" className="sr-only">{JSON.stringify({stage,screen,quantity:cart.reduce((s,x)=>s+x.quantity,0),moves,events,lastAlert,online})}</output>
 </LanguageProvider>;
}
createRoot(document.getElementById("root")!).render(<Journey/>);
