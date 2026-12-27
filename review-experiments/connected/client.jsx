import {StoreInfoScreen} from "./App";
import {CartDrawer} from "./components/CartDrawer";
import {FloatingCartButton} from "./components/FloatingCartButton";
import {CheckoutScreen} from "./screens/CheckoutScreen";
import {OrderTrackingScreen} from "./screens/OrderTrackingScreen";
const api=(path,body)=>request("client",path,body);
const locationFixture={lat:-26.202,lng:28.003};
const profile={id:"local-customer",fullName:"Local Customer",phone:"0000000000",address:"12 Practice Road"};
const session={user:{id:profile.id}};
const pending=()=>JSON.parse(localStorage.getItem("pending")||"null");
const matches=(i,id,notes)=>i.id===id&&(i.specialInstructions||"")===(notes||"");
function Client(){
  const [cart,setCart]=useState(()=>{
    try{return JSON.parse(localStorage.getItem("local-basket")||"[]")}catch{return []}
  });
  const [screen,go]=useState("opening");
  const [drawer,open]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{localStorage.setItem("local-basket",JSON.stringify(cart))},[cart]);
  function confirm(order){
    toast.dismiss("pending");
    localStorage.setItem("tracking",order.id);
    localStorage.removeItem("pending");
    localStorage.removeItem("local-basket");
    setCart([]);open(false);go("tracking");
  }
  const [state,refresh]=useRead(async()=>{
    const draft=pending();
    if(draft&&!lock.current){
      const {order}=await api("receipt/"+draft.request);
      if(pending()?.request===draft.request){
        if(order)confirm(order);
        else localStorage.removeItem("pending");
      }
    }
    const [{shop},{orders}]=await Promise.all([api("menu"),api("orders")]);
    return {shop,orders};
  });
  if(!state)return null;
  const {shop,orders}=state;
  function check(items){
    const counts=new Map();
    for(const line of items){
      const product=shop.menu.find(i=>i.id===line.id);
      if(!product?.is_available||product.name!==line.name||product.price!==line.price){
        toast.error(line.name+" changed or sold out. Remove it and check the menu.");return false;
      }
      const count=(counts.get(line.id)||0)+line.quantity;
      counts.set(line.id,count);
      if(count>20||product.stock_quantity!==null&&count>product.stock_quantity){
        toast.error("Not enough stock for "+line.name);return false;
      }
    }
    return true;
  }
  function change(id,shopId,delta,notes,item){
    if(pending()){toast.info("Checking your last order. Reconnect before editing.");return}
    const next=cart.map(i=>matches(i,id,notes)?{...i,quantity:i.quantity+delta}:i).filter(i=>i.quantity>0);
    if(item&&!cart.some(i=>matches(i,id,notes)))next.push({...item,shopId,quantity:delta,specialInstructions:notes||""});
    if(delta>0&&!check(next))return;
    setCart(next);
  }
  async function checkout(input){
    if(lock.current)return;
    if(!check(cart)){go("menu");open(true);return}
    lock.current=true;
    try{
      const draft=pending()||{request:crypto.randomUUID(),...input};
      if(Object.keys(input).some(k=>JSON.stringify(draft[k])!==JSON.stringify(input[k]))){
        toast.error("Check the previous submission before changing the order.");return;
      }
      localStorage.setItem("pending",JSON.stringify(draft));
      const {order}=await api("checkout",draft);
      confirm(order);
    }catch(e){
      if(e.rejected)localStorage.removeItem("pending");
      toast.error(e.rejected?e.message:"Order unconfirmed. Checking after reconnect…",{id:"pending"});
    }finally{lock.current=false;await refresh()}
  }
  const back=()=>{localStorage.removeItem("tracking");go("menu")};
  const props={shops:[shop],userProfile:profile,session,showAlert:(_,msg)=>toast.info(msg),
    triggerHaptic:noop,showConfirm:(_title,msg,yes)=>{if(window.confirm(msg))yes()},isOnline:navigator.onLine};
  const resume=screen==="opening"&&orders.some(o=>o.id===localStorage.getItem("tracking")&&o.status!=="completed");
  if(resume||screen==="tracking")return <OrderTrackingScreen {...props} orders={orders} onBack={back} syncOfflineOrders={refresh}/>;
  if(screen==="checkout"&&cart.length)return <CheckoutScreen {...props} cart={cart} setCart={setCart}
    onConfirm={checkout} onBack={back} userLocation={locationFixture} setNotification={noop}
    onIncompleteProfile={noop} setPreviousScreen={noop} setCurrentScreen={back} runWithProcessing={async fn=>fn()}/>;
  return <div>
    <StoreInfoScreen {...props} shop={shop} onBack={()=>orders.length&&go("tracking")}
      isFavorite={false} onToggleFavorite={unavailable} onSignUp={unavailable} setCurrentScreen={unavailable}
      addToCart={(item,id,qty=1,notes)=>change(item.id,id,qty,notes,item)}/>
    <FloatingCartButton {...props} cart={cart} currentScreen="store-info" onOpenCart={()=>open(true)}/>
    <CartDrawer {...props} cart={cart} isOpen={drawer} fulfillment="delivery" onClose={()=>open(false)}
      onUpdateQuantity={change} onRemoveItem={(id,_,notes)=>setCart(cart.filter(i=>!matches(i,id,notes)))}
      onClearCart={()=>setCart([])} onProceedToCheckout={()=>{if(check(cart)){open(false);go("checkout")}}}/>
  </div>;
}
mount(Client);
