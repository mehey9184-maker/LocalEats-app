import {ActiveMissionView} from "./App";
import {RiderOffers} from "./components/RiderOffers";
import {createDeliveryFlow} from "./services/deliveryFlow";
const id="local-rider",shop="local-shop";
const profile={id,full_name:"Local Rider",verification_status:"approved",is_online:true,vehicle_type:"Road"};
const connections=[{shop_id:shop,shop:{id:shop,name:'Corner Kitchen'},shop_name:"Corner Kitchen",status:"approved"}];
const flow=createDeliveryFlow({base:location.origin,online:()=>navigator.onLine,send:fetch.bind(window),
  identity:()=>({uid:id,getIdToken:async()=>"loopback"})});
function Trips(){
  const [state,refresh]=useRead(async()=>{
    const results=await Promise.all(["active","available","history"].map(scope=>flow.list(scope,id)));
    if(results.some(r=>!r.success))throw Error("Refresh required");
    return results.map(r=>r.data);
  });
  async function change(orderId,status,pin,onFailure){
    const action={claim:"claim",picked_up:"picked-up",delivering:"delivering",delivered:"delivered"}[status];
    const order=state?.flat().find(o=>o.id===orderId);
    if(!action||!order){unavailable();return false}
    const result=await flow.change(action,orderId,id,shop,order.delivery_status,pin);
    if(!result.success){
      onFailure?.(result.error.message==="Incorrect delivery PIN"?"invalid":"unconfirmed");
      toast.error(result.error.message);
    }
    else if(status==="delivered")toast.success("Delivery completed.");
    await refresh();
    return result.success;
  }
  if(!state)return null;
  const [active,available,history]=state;
  const now=Date.now();
  const fixtureFix={latitude:-26.20,longitude:28,accuracy:5,timestamp:now,mocked:false};
  return <main className="min-h-screen bg-rider-surface text-rider-content">
    <div className="text-center text-xs p-2 text-rider-secondary">Local practice · Simulated shop location</div>
    {active.length?<ActiveMissionView orders={active} onUpdateStatus={change} profile={profile}
      riderFix={fixtureFix} gpsNow={now} onRefresh={refresh} onCheckPosition={async()=>true} readState="ready"/>:
     <RiderOffers orders={available} connections={connections} now={now} onClaimVisible={noop}
      onAccept={async oid=>await change(oid,"claim")?{kind:"claimed"}:{kind:"refresh-required",message:"Refresh deliveries."}}
      isOnline offerReadState="ready" activeCount={0} setView={unavailable} onRefresh={refresh}/>}
  </main>;
}
mount(Trips);
