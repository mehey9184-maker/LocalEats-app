import React,{useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {NotificationsScreen} from '../src/screens/NotificationsScreen';
import {PickupTrackingScreen} from '../src/screens/PickupTrackingScreen';
import {SettingsScreen} from '../src/screens/SettingsScreen';
import {CustomerHeaderActions} from '../src/components/CustomerHeaderActions';
import {latestUnreadPickupEventId} from '../src/services/notificationInbox';
import type {PickupOrder} from '../src/pickup/client';
import type {Shop,AppNotification,UserProfile} from '../src/types';
import '../src/index.css';
const UID='example-customer';
const order={id:'example-order',shop_id:'example-shop',user_id:UID,delivery_type:'collection',status:'ready_for_pickup',payment_status:'unpaid',payment_method:'cash',total_price:25,items:[],created_at:'2026-12-24T11:00:00Z',revision:1} as unknown as PickupOrder;
const shop:Shop={id:'example-shop',name:'Example Kota Kitchen',address:'Fictional street',latitude:-26.01,longitude:28.18,logo:'',rating:0,category:'Kota',description:'Example only',menu:[],is_active:true,distance:1};
const item:AppNotification={id:'example-event',orderId:order.id,type:'order',title:'Your pickup is ready',message:'Pay at the shop. Tap to view.',read:false,timestamp:Date.now()};
const profile:UserProfile={id:UID,fullName:'Example Customer',email:'example@example.invalid',phone:'',city:'Johannesburg',address:'',country:'South Africa',role:'user'};
function Fixture(){
 const [tab,setTab]=useState('alert'),[events,setEvents]=useState([item]),[optIn,setOptIn]=useState(false),[dark,setDark]=useState(false);
 const orderAttentionKey=latestUnreadPickupEventId(events,()=>false);
 const isPromo=events[0]?.type==="promo";
 const replayId=useRef(0);
 const read=(id:string)=>setEvents(a=>a.map(n=>n.id===id?{...n,read:true}:n));
 const view=()=>{setEvents(a=>a.map(n=>n.orderId===order.id?{...n,read:true}:n));setTab('tracking');};
 return <div className={dark?'dark':''}><div className="min-h-screen bg-slate-50 dark:bg-slate-950 dark:text-white">
 <header className="border-b bg-white dark:bg-slate-900 border-slate-200 p-3"><div className="max-w-lg mx-auto"><p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Isolated example · no real device notification, account or order</p><nav className="flex flex-wrap gap-2 mt-2">{['alert','inbox','settings','tracking'].map(t=><button key={t} type="button" onClick={()=>setTab(t)} aria-pressed={tab===t} className="min-h-11 px-3 text-sm font-semibold rounded-full border aria-pressed:bg-orange-50 aria-pressed:text-orange-900">{t==='alert'?'Alert example':t==='inbox'?'Inbox':t==='settings'?'Settings':'Tracking'}</button>)}</nav></div></header>
 {tab==='alert'&&<main className="max-w-lg mx-auto p-4 space-y-4"><div className="flex justify-between items-center"><h1 className="text-xl font-bold">Pickup alert example</h1><CustomerHeaderActions dark={dark} onToggleTheme={()=>setDark(v=>!v)} onSearch={()=>{}} onNotifications={()=>{setEvents(a=>a.map(n=>({...n,read:true})));setTab('inbox')}} unreadCount={events.filter(n=>!n.read).length} orderAttentionKey={orderAttentionKey}/></div><article className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 p-4 space-y-2"><p className="text-sm font-semibold text-orange-700 dark:text-orange-300">{isPromo?"LocalEats · Shop update":"LocalEats · Ready for pickup"}</p><h2 className="text-lg font-bold">{shop.name}</h2><p className="text-sm text-slate-600 dark:text-slate-300">{isPromo?"New meal example · optional update.":"Pay at the shop. Tap to view."}</p>{!isPromo&&<button type="button" onClick={view} className="min-h-11 rounded-xl bg-[#c2410c] px-4 text-white font-bold">View pickup</button>}</article><p className="text-sm text-slate-600 dark:text-slate-300">Watch the bell after one second. It rings every three seconds until opened. Shop updates stay still. The phone chooses the actual device notification layout.</p><button type="button" className="min-h-11 px-3 border rounded-xl" onClick={()=>setEvents([{...item,id:"example-event-"+(++replayId.current),timestamp:Date.now()}])}>Replay pickup alert</button><button type="button" className="min-h-11 px-3 border rounded-xl ml-2" onClick={()=>setEvents([{...item,id:'example-promo',type:'promo',title:'New meal example',orderId:undefined}])}>Shop update example</button></main>}
 {tab==='inbox'&&<NotificationsScreen notifications={events} pickupOrders={[order]} shops={[shop]} onBack={()=>setTab('alert')} onRead={read} onDelete={id=>setEvents(a=>a.filter(n=>n.id!==id))} onTrackPickup={()=>view()} onSettings={()=>setTab('settings')}/>}
 {tab==='tracking'&&<PickupTrackingScreen signedIn orders={[order]} error={false} refreshing={false} shops={[shop]} changesEnabled={false} hasPendingCancellation={()=>false} onCancel={async()=>{}} onBack={()=>setTab('inbox')} onRetry={()=>{}} onHistory={()=>setTab('inbox')} onSignIn={()=>{}} onBrowse={()=>setTab('alert')}/>}
 {tab==='settings'&&<SettingsScreen signedIn userProfile={profile} onBack={()=>setTab('alert')} onProfile={()=>{}} onLogout={()=>{}} onOrderHistory={()=>setTab('tracking')} onSubscribeToPush={async()=>false} nearbyShopAlerts={optIn} onNearbyShopAlertsChange={setOptIn} />}
 </div></div>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
