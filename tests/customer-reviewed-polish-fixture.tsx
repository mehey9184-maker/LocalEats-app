import React,{useState,useRef,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {DiscoverMealsScreen} from '../src/screens/DiscoverMealsScreen';
import {LocationActionCard} from '../src/components/CustomerActionCards';
import {ShopCard} from '../src/components/ShopCard';
import {BottomNavigation} from '../src/components/BottomNavigation';
import {ActiveOrderMiniTracker} from '../src/components/ActiveOrderMiniTracker';
import {PickupTrackingScreen} from '../src/screens/PickupTrackingScreen';
import {OrderHistoryScreen} from '../src/screens/OrderHistoryScreen';
import {SettingsScreen} from '../src/screens/SettingsScreen';
import {NotificationsScreen} from '../src/screens/NotificationsScreen';
import {PickupCheckoutSheet} from '../src/components/PickupCheckoutSheet';
import type {PickupQuote} from '../src/pickup/client';
import {mapPickupShop} from '../src/services/pickupMapping';
import type {Screen} from '../src/types';
import type {PickupOrder} from '../src/pickup/client';
import '../src/index.css';
import '../src/components/homePolish.css';
const shop=mapPickupShop({id:'example-shop',lat:-26.1,lng:28.1,name:'Example Kota Kitchen',category:'Street Food',is_active:false,location:'Example street',rating:0,distance_km:undefined},[{id:'example-meal',name:'Cheese and polony kota',category:'Main Course',price:25,is_available:true}]);
const pickup={id:'example-pickup-123',shop_id:shop.id,user_id:'demo',status:'ready_for_pickup',delivery_type:'collection',payment_status:'unpaid',total_price:25,revision:1,items:[{name:'Cheese and polony kota',quantity:1}],created_at:'2026-12-22T10:00:00Z'} as PickupOrder;
const order={...pickup,product_name:'Cheese and polony kota'} as any;
const stressShop={...shop,id:'stress-shop',name:'Example Family Kitchen and Traditional Township Food',category:'Traditional South African Street Food and Local Specials',address:'123 Very Long Example Shopping Centre Name, Ivory Park',menu:shop.menu.map(item=>({...item,name:'Double cheese, polony and caramelised onion kota'}))};
const stressOrders=[{...pickup,id:'stress-1',shop_id:stressShop.id,total_price:125.50,items:[{name:'Double cheese, polony and caramelised onion kota',quantity:3}]},{...pickup,id:'stress-2',shop_id:stressShop.id,total_price:89.90,status:'preparing'},{...pickup,id:'stress-3',shop_id:stressShop.id,total_price:49.50,status:'pending'}] as PickupOrder[];
function Fixture(){
 const [screen,setScreen]=useState<Screen>('home'),[acked,setAcked]=useState<string[]>([]),[stress,setStress]=useState(false),[locationChecked,setLocationChecked]=useState(false);
 const [dark,setDark]=useState(false);
 useEffect(()=>{document.documentElement.classList.toggle('dark',dark);return()=>document.documentElement.classList.remove('dark')},[dark]);
 const visibleShops=stress?[stressShop]:[shop], visibleOrders=stress?stressOrders:[pickup];
 const [checkout,setCheckout]=useState(false),[stage,setStage]=useState<'details'|'review'>('details'),[confirmed,setConfirmed]=useState(false),[name,setName]=useState('Example Customer'),[phone,setPhone]=useState('0712345678'),[payment,setPayment]=useState<'cash'|'card_machine'>('cash'),[read,setRead]=useState(false);
 const nameRef=useRef<HTMLInputElement>(null),phoneRef=useRef<HTMLInputElement>(null);
 const quote:PickupQuote={can_submit:true,lines:[{menu_item_id:'fixture-meal',name:stress?'Double cheese, polony and caramelised onion kota':'Cheese and polony kota',quantity:1,unit_minor:2500,line_minor:2500}],total_minor:2750,subtotal_minor:2500,service_fee_minor:250,pricing_fingerprint:'fictional'};
 const isAck=(id:string)=>acked.includes(id);
 const setMode=(value:boolean)=>{setStress(value);setAcked([]);setLocationChecked(false);setScreen('home')};
 return <div className={screen==='home'?'le-home-polish':''}>
 <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"><p className="text-center">Preview · No real orders or payments</p><div className="mt-1 flex justify-center gap-2"><button type="button" aria-pressed={!stress} onClick={()=>setMode(false)} className="min-h-11 rounded-xl border border-slate-300 px-3 aria-pressed:bg-orange-100 aria-pressed:text-orange-800">Standard</button><button type="button" aria-pressed={stress} onClick={()=>setMode(true)} className="min-h-11 rounded-xl border border-slate-300 px-3 aria-pressed:bg-orange-100 aria-pressed:text-orange-800">Long names + 3 orders</button></div><div className="mt-1 flex justify-center gap-2"><button type="button" onClick={()=>{setCheckout(true);setStage('details');setConfirmed(false)}} className="min-h-11 rounded-xl border border-slate-300 px-3">Checkout demo</button><button type="button" onClick={()=>setScreen('notifications')} className="min-h-11 rounded-xl border border-slate-300 px-3">Alerts demo</button><button type="button" onClick={()=>setDark(v=>!v)} className="min-h-11 rounded-xl border border-slate-300 px-3">{dark?"Light":"Dark"}</button></div></div>
 {screen==='home'?<div className="le-home-content bg-white min-h-screen"><main className="p-4 max-w-lg mx-auto"><h1 className="text-2xl font-bold">Explore local menus</h1><LocationActionCard onCheck={()=>setLocationChecked(true)} issue={locationChecked?"Location access denied":undefined}/><ShopCard shop={visibleShops[0]} isFollowed={false} locationGuidanceVisible onStoreInfo={()=>setScreen('discover')} triggerHaptic={()=>{}}/></main></div>:
 screen==='discover'?<DiscoverMealsScreen shops={visibleShops} onHome={()=>setScreen('home')} onExplore={()=>setScreen('home')} onSelectShop={()=>setScreen('home')} isOnline loadingShops={false}/>:
 screen==='order-tracking'?<PickupTrackingScreen signedIn orders={visibleOrders} error={false} refreshing={false} shops={visibleShops} changesEnabled={false} hasPendingCancellation={()=>false} onCancel={async()=>{}} onReadyReminder={(id,action)=>{if(action==='acknowledge')setAcked(ids=>[...ids,id]);return true}} isReadyAcknowledged={isAck} onBack={()=>setScreen('home')} onHistory={()=>setScreen('order-history')} onRetry={()=>{}} onSignIn={()=>{}} onBrowse={()=>setScreen('home')}/>:
 screen==='notifications'?<NotificationsScreen notifications={[{id:'example-alert',title:'Ready for pickup',message:'Collect at the shop.',orderId:visibleOrders[0].id,type:'order',read}]} onBack={()=>setScreen('home')} onRead={()=>setRead(true)} onDelete={()=>{}} onTrackPickup={()=>setScreen('order-tracking')} pickupOrders={visibleOrders} acknowledgedPickupIds={acked} onViewOrderHistory={()=>setScreen('order-history')}/>:
 screen==='order-history'?<OrderHistoryScreen signedIn orders={visibleOrders} error={false} refreshing={false} shops={visibleShops} readOrder={async id=>({order:visibleOrders.find(o=>o.id===id)||pickup})} isReadyAcknowledged={isAck} onRetry={()=>{}} onBack={()=>setScreen('home')} onSignIn={()=>{}} onBrowse={()=>setScreen('home')} onTracking={()=>setScreen('order-tracking')} onViewPickup={()=>setScreen('order-tracking')} onStoreInfo={()=>setScreen('discover')}/>:screen==='settings'?<SettingsScreen userProfile={{id:'demo',fullName:'Example Customer',email:'example@example.com',role:'user'} as any} onBack={()=>setScreen('profile')} onLogout={()=>{}} onProfile={()=>setScreen('profile')} onOrderHistory={()=>setScreen('order-history')} onContactUs={()=>setScreen('contact')} isDarkMode={dark} onToggleDarkMode={()=>setDark(v=>!v)}/>:
 screen==='profile'?<main className="p-4"><h1 className="le-customer-page-title">Profile</h1><p className="text-sm mt-2">Navigation test only</p><button type="button" onClick={()=>setScreen('settings')} className="le-polish-secondary border px-4 rounded-xl mt-3">Settings demo</button></main>:<main className="p-4"><h1 className="le-customer-page-title">Map</h1><p className="text-sm mt-2">Navigation test only · no GPS or maps requested.</p></main>}
 {checkout&&<PickupCheckoutSheet stage={stage} busy={false} progress="" shopName={visibleShops[0].name} address={visibleShops[0].address} count={1} estimate={25} name={name} phone={phone} payment={payment} cashDisabled={false} errors={{}} nameRef={nameRef} phoneRef={phoneRef} onName={setName} onPhone={setPhone} onPayment={setPayment} onClose={()=>setCheckout(false)} onReview={()=>setStage('review')} onEdit={()=>setStage('details')} onPlace={()=>setConfirmed(true)} onRetryQuote={()=>{}} onStopQuote={()=>{}} onRetryPrevious={()=>{}} quote={stage==='review'?quote:null} error="" enabled canSubmit unresolved={false} shopMissing={false} online confirmedPickup={confirmed?{id:'example-order',shopName:visibleShops[0].name,title:'Demo order sent'}:null} onDone={()=>setCheckout(false)}/>}
 <ActiveOrderMiniTracker currentScreen={screen} orders={visibleOrders.map(o=>({...o,product_name:o.items?.[0]?.name}) as any)} shops={visibleShops} isReadyAcknowledged={isAck} onOpenTracking={()=>setScreen('order-tracking')}/>
 <BottomNavigation currentScreen={screen} onNavigate={setScreen} activeOrdersCount={visibleOrders.filter(o=>!isAck(o.id)).length} isOnline/>
 </div>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
