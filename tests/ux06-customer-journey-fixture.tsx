/** UX06 journey fixture. Actual components; synthetic routing/cart data only.
 * No real location, account, quote, order, payment or provider request.
 * This is not the production App router or an end-to-end hosted checkout.
 */
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MotionConfig} from 'motion/react';
import {LanguageProvider} from '../src/contexts/LanguageContext';
import {SplashScreen} from '../src/screens/SplashScreen';
import {ShopCard,MenuItemCard} from '../src/components/ShopCard';
import {BottomNavigation} from '../src/components/BottomNavigation';
import {FloatingCartButton} from '../src/components/FloatingCartButton';
import {CartDrawer} from '../src/components/CartDrawer';
import {CheckoutScreen} from '../src/screens/CheckoutScreen';
import {AppNotificationToast} from '../src/components/AppNotificationToast';
import {mapPickupShop} from '../src/services/pickupMapping';
import {pickupOrderingEnabled} from '../src/services/customerPickup';
import {supabase} from '../src/lib/supabase';
import type {CartItem,Screen,NotificationState,Shop} from '../src/types';
import '../src/index.css';
if(pickupOrderingEnabled())throw Error('Fixture requires ordering disabled');
// Legacy rider status query is a read-only synthetic boundary here. Reject all other table access.
(supabase as any).from=(table:string)=>{
 if(table!=='rider_profiles')throw Error('Unexpected fixture table: '+table);
 return {select:()=>({eq:async()=>({data:[],error:null})})};
};
const make=(id:string,name:string,distance:number|undefined):Shop=>({...mapPickupShop({id,name,category:'Kota',location:'Synthetic preview',is_active:true,lat:-26.01,lng:28.19,rating:0},[{id:id+'-item',name:'Classic Demo Kota',description:'Fresh bread, cheese and chips.',price:25,is_available:true}]),distance});
const shops=[make('fixture-near','Demo Kitchen',1.2),make('fixture-muted','Browse Only Kitchen',undefined)];
const profile={id:'',fullName:'Demo Customer',phone:'0712345678',address:''};
const forbidden=()=>{throw Error('Forbidden fixture checkout mutation')};
function Journey(){
 const [stage,setStage]=useState<'welcome'|'home'|'menu'|'checkout'>('welcome');
 const [shop,setShop]=useState<Shop>(shops[0]);
 const [cart,setCart]=useState<CartItem[]>([]);
 const [drawer,setDrawer]=useState(false);
 const [notice,setNotice]=useState<NotificationState>(null);
 const [tab,setTab]=useState<Screen>('home');
 const alert=(title:string,message:string)=>setNotice({type:'info',message:title+': '+message});
 const home=()=>{setStage('home');setTab('home');window.scrollTo(0,0);};
 const openMenu=(id:string)=>{const s=shops.find(x=>x.id===id);if(!s)throw Error('Unknown fixture shop');setShop(s);setStage('menu');window.scrollTo(0,0);};
 return <div data-testid="ux06-shell" data-stage={stage} data-cart-qty={cart.reduce((n,i)=>n+i.quantity,0)}>
  {stage==='welcome'?<SplashScreen session={null} userProfile={null} onGuestBrowse={home} onNext={forbidden} onLogin={forbidden}/>:stage==='checkout'?<CheckoutScreen userProfile={profile as any} session={null} shops={shops} cart={cart} setCart={setCart} onBack={home} onConfirm={forbidden} onVerifiedPickupPlaced={forbidden} onIncompleteProfile={forbidden} setNotification={setNotice} showAlert={alert} showConfirm={()=>{throw Error('Unexpected confirmation')}} userLocation={null} runWithProcessing={async()=>forbidden()} setPreviousScreen={()=>{}} setCurrentScreen={()=>{}} isOnline={true} triggerHaptic={()=>{}}/>:<main className="min-h-[100dvh] bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-4 pt-6 pb-40">
   <h1 className="text-2xl font-black">{stage==='home'?'Explore local kitchens':shop.name}</h1>
   <p className="text-xs">Isolated component journey — synthetic choices only</p>
   <div className="mx-auto max-w-md space-y-3 mt-4">
   {stage==='home'?shops.map(s=><ShopCard key={s.id} shop={s} isFollowed={false} onStoreInfo={openMenu} triggerHaptic={()=>{}}/>):<>
    <button type="button" className="min-h-11" onClick={home}>Back to kitchens (fixture)</button>
    <MenuItemCard shop={shop} item={shop.menu[0]} showAlert={alert} onSelect={item=>setCart(old=>old.length?old.map(x=>({...x,quantity:x.quantity+1})):[{...item,shopId:shop.id,quantity:1} as CartItem])}/>
   </>}
   </div>
   <BottomNavigation currentScreen={tab} onNavigate={s=>{setTab(s);if(s==='home')home();}} activeOrdersCount={0}/>
   <FloatingCartButton cart={cart} shops={shops} currentScreen="home" onOpenCart={()=>setDrawer(true)} triggerHaptic={()=>{}}/>
   <CartDrawer isOpen={drawer} onClose={()=>setDrawer(false)} cart={cart} shops={shops} fulfillment="collection"
   onUpdateQuantity={(_id,_shop,delta)=>setCart(old=>old.map(i=>({...i,quantity:i.quantity+delta})).filter(i=>i.quantity>0))}
   onRemoveItem={()=>setCart([])} onClearCart={()=>setCart([])} onProceedToCheckout={()=>{setStage('checkout');window.scrollTo(0,0);}}/>
  </main>}
  <AppNotificationToast notification={notice} onDismiss={()=>setNotice(null)}/>
 </div>;
}
createRoot(document.getElementById('root')!).render(<LanguageProvider><MotionConfig reducedMotion="user"><Journey/></MotionConfig></LanguageProvider>);
