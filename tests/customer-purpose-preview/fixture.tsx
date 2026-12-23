import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {DiscoverMealsScreen} from '../../src/screens/DiscoverMealsScreen';
import {NotificationsScreen} from '../../src/screens/NotificationsScreen';
import {SettingsScreen} from '../../src/screens/SettingsScreen';
import {LocalAvatarPicker} from "../../src/components/LocalAvatar";
import {BottomNavigation} from '../../src/components/BottomNavigation';
import type {Shop,Screen,UserProfile} from '../../src/types';
import type {PickupOrder} from '../../src/pickup/client';
import "../../src/index.css";
const shop={id:"fictional-kitchen",name:"Example Kota Kitchen",address:"Fictional shop",category:"Street food",rating:0,distance:undefined,logo:"",description:"Example only",menu:[{id:"one",name:"Cheese & polony kota",price:25,category:"Kotas",description:"Example meal",image:"",displayPrice:"R25"},{id:"two",name:"Russian kota",price:30,category:"Kotas",description:"Example meal",image:"",displayPrice:"R30"},{id:"three",name:"Orange juice",price:12,category:"Drinks",image:"",displayPrice:"R12"}]} as Shop;
const orders=[{id:"ready-example",delivery_type:"collection",status:"ready_for_pickup"},{id:"old-example",delivery_type:"collection",status:"collected"}] as PickupOrder[];
const events=orders.map(o=>({id:o.id,orderId:o.id,type:"order",title:"Your pickup is ready",message:"Earlier order alert",read:true,timestamp:Date.now()}));
function Fixture(){
 const [screen,setScreen]=useState<Screen>("discover"),[menu,setMenu]=useState(false),[dark,setDark]=useState(false);
 function navigate(s:Screen){setMenu(false);setScreen(s)}
 return <div className={dark?"dark":""}><div className="bg-orange-50 px-3 py-2 text-center text-xs font-medium text-orange-900">Design rehearsal · fictional data · no orders or API requests</div>
 {menu?<main className="p-5 space-y-4"><button onClick={()=>setMenu(false)} className="min-h-11 font-bold text-orange-700">Back to Discover</button><h1 className="text-2xl font-bold">{shop.name}</h1><p>Example menu only</p>{shop.menu.map(i=><p key={i.id}>{i.name} · R {i.price}</p>)}</main>:screen==="discover"?<DiscoverMealsScreen shops={[shop]} onHome={()=>navigate("home")} onExplore={()=>navigate("explore")} onSelectShop={()=>setMenu(true)} onScanFlyer={()=>navigate("store-info")} isOnline loadingShops={false}/>:screen==="notifications"?<NotificationsScreen notifications={events} pickupOrders={orders} onViewOrderHistory={()=>navigate("order-history")} onBack={()=>navigate("home")} onSettings={()=>navigate("settings")} onTrackPickup={()=>navigate("order-tracking")} onRead={()=>{}} onDelete={()=>{}}/>:screen==="settings"?<SettingsScreen avatarUid="fictional-avatar" userProfile={{role:"user",fullName:"Example Customer",email:"demo@example.invalid"} as UserProfile} onBack={()=>navigate("home")} onProfile={()=>navigate("profile")} onOrderHistory={()=>navigate("order-history")} onLogout={()=>{}} isDarkMode={dark} onToggleDarkMode={()=>setDark(v=>!v)} onContactUs={()=>navigate("contact")}/>:<main className="space-y-4 p-5 dark:bg-slate-900 dark:text-white"><h1 className="font-display text-2xl font-bold">{screen==="home"?"LocalEats":screen==="explore"?"Map":screen==="profile"?"Profile":screen==="store-info"?"Scan menu":screen==="order-history"?"Order history":screen==="order-tracking"?"Tracking":"Support"}</h1>{screen==="profile"?<LocalAvatarPicker uid="fictional-avatar" name="Example Customer"/>:<p>Only the actual Discover, Notifications, Settings and avatar controls are exercised in this preview.</p>}<button className="min-h-11 block text-orange-700 font-bold" onClick={()=>navigate("notifications")}>Notifications</button><button className="min-h-11 block text-orange-700 font-bold" onClick={()=>navigate("settings")}>Settings</button><button className="min-h-11 block text-orange-700 font-bold" onClick={()=>navigate("discover")}>Discover</button></main>}
 <BottomNavigation currentScreen={screen} onNavigate={navigate} activeOrdersCount={1}/></div>
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
