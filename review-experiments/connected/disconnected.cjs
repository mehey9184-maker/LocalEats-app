// No SDK, network, auth fallback or simulated write success.
const channel=()=>({on(){return this},subscribe(){return this},unsubscribe(){}});
const result={data:[],error:null};
const query=new Proxy({}, {get(_,key){
  if(key==="then")return (resolve)=>resolve(result);
  if(["insert","upsert","delete","update"].includes(key))return ()=>{throw Error("Not available in local mode")};
  if(["single","maybeSingle"].includes(key))return ()=>Promise.resolve({data:null,error:null});
  return ()=>query;
}});
const supabase={from:()=>query,channel,removeChannel(){},auth:{getUser:async()=>({data:{user:null}})}};
const guard={subscribeWithAuthGuard:async()=>channel()};
module.exports={auth:{currentUser:null},getAuth:()=>({currentUser:null}),supabase,getFreshChannel:channel,getSupabase:()=>supabase,isSupabaseMocked:()=>true,
  getFirebaseApp:()=>null,useAuthGuard:()=>guard,
  FirestoreService:{listenToOrderMessages:()=>()=>{},listenToRiderLocation:()=>()=>{}},getApps:()=>[]};
