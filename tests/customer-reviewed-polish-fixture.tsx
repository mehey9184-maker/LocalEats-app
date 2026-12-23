import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {DiscoverMealsScreen} from '../src/screens/DiscoverMealsScreen';
import {LocationActionCard} from '../src/components/CustomerActionCards';
import {ShopCard} from '../src/components/ShopCard';
import {BottomNavigation} from '../src/components/BottomNavigation';
import {ActiveOrderMiniTracker} from '../src/components/ActiveOrderMiniTracker';
import {PickupTrackingScreen} from '../src/screens/PickupTrackingScreen';
import {OrderHistoryScreen} from '../src/screens/OrderHistoryScreen';
import {mapPickupShop} from '../src/services/pickupMapping';
import type {Screen} from '../src/types';
import type {PickupOrder} from '../src/pickup/client';
import '../src/index.css';
import '../src/components/homePolish.css';
const shop=mapPickupShop({id:'example-shop',lat:-26.1,lng:28.1,name:'Example Kota Kitchen',category:'Street Food',is_active:false,location:'Example street',rating:0,distance_km:undefined},[{id:'example-meal',name:'Cheese and polony kota',category:'Main Course',price:25,is_available:true}]);
const pickup={id:'example-pickup-123',shop_id:shop.id,user_id:'demo',status:'ready_for_pickup',delivery_type:'collection',payment_status:'unpaid',total_price:25,revision:1,items:[{name:'Cheese and polony kota',quantity:1}],created_at:'2026-12-22T10:00:00Z'} as PickupOrder;
const order={...pickup,product_name:'Cheese and polony kota'} as any;
function Fixture(){
 const [screen,setScreen]=useState<Screen>('home'),[ack,setAck]=useState(false);
 return <div className={screen==='home'?'le-home-polish':''}>
 <p className="p-2 text-center text-xs font-semibold">UI rehearsal · fictional data · no live ordering or payment</p>
 {screen==='home'?<div className="le-home-content bg-white min-h-screen"><main className="p-4 max-w-lg mx-auto"><h1 className="text-2xl font-bold">Explore local menus</h1><LocationActionCard onCheck={()=>{}}/><ShopCard shop={shop} isFollowed={false} locationGuidanceVisible onStoreInfo={()=>setScreen('discover')} triggerHaptic={()=>{}}/></main></div>:
 screen==='discover'?<DiscoverMealsScreen shops={[shop]} onHome={()=>setScreen('home')} onExplore={()=>setScreen('home')} onSelectShop={()=>setScreen('home')} isOnline loadingShops={false}/>:
 screen==='order-tracking'?<PickupTrackingScreen signedIn orders={[pickup]} error={false} refreshing={false} shops={[shop]} changesEnabled={false} hasPendingCancellation={()=>false} onCancel={async()=>{}} onReadyReminder={()=>{setAck(true);return true}} isReadyAcknowledged={()=>ack} onBack={()=>setScreen('home')} onHistory={()=>setScreen('order-history')} onRetry={()=>{}} onSignIn={()=>{}} onBrowse={()=>setScreen('home')}/>:
 screen==='order-history'?<OrderHistoryScreen signedIn orders={[pickup]} error={false} refreshing={false} shops={[shop]} readOrder={async()=>pickup} isReadyAcknowledged={()=>ack} onRetry={()=>{}} onBack={()=>setScreen('home')} onSignIn={()=>{}} onBrowse={()=>setScreen('home')} onTracking={()=>setScreen('order-tracking')} onViewPickup={()=>setScreen('order-tracking')} onStoreInfo={()=>setScreen('discover')}/>:<p className="p-6">Another app tab</p>}
 <ActiveOrderMiniTracker currentScreen={screen} orders={[order]} shops={[shop]} isReadyAcknowledged={()=>ack} onOpenTracking={()=>setScreen('order-tracking')}/>
 <BottomNavigation currentScreen={screen} onNavigate={setScreen} activeOrdersCount={ack?0:1} isOnline/>
 </div>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
