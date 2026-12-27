import {createRequire} from "node:module";
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
const here=fileURLToPath(new URL(".",import.meta.url));
const read=file=>readFileSync(file,"utf8");
const replace=(src,from,to)=>{
  if(!src.includes(from))throw Error("Local adapter needs review: "+from);
  return src.replace(from,to);
};
// Changes exist only in the loopback build. Never mutate the launch entry points.
function checkout(src){
  return [
    ['Order collection','Order delivery'],
    ['R0 Pickup Fee','Standard delivery'],
    ['Counter Pickup','Local delivery'],
    ['R0.00 Pickup Fee','R5.00 delivery fee'],
    ['Collect at the shop','Practice address'],
    ['>Pay at the shop</legend>','>Payment method</legend>'],
    ['Choose how you plan to pay when you collect. No online payment or card details needed.','Simulated cash on delivery. No money changes hands.'],
    ['Pay cash at the shop','Cash on delivery (practice)'],
    ['Card at the shop','Card unavailable in practice'],
    ['I confirm the pinned location on the map accurately matches my delivery address:', 'I confirm this practice delivery address:'],
    ['const [isLocationConfirmed, setIsLocationConfirmed] =\n    useState<boolean>(false);','const [isLocationConfirmed, setIsLocationConfirmed] = useState(true);'],
    ['Ordering is temporarily disabled. You can review your cart; no order or payment will be submitted.','Local delivery practice · Use test details only. No payment is taken.'],
    ['1. Pickup details','1. Delivery details'],
    ['Cash at the shop','Cash on delivery (practice)'],
    ['name="pickup-payment" checked={paymentMethod==="card_machine"}','name="pickup-payment" disabled checked={paymentMethod==="card_machine"}'],
    ['Pickup · Pay at the shop','Local delivery · No payment is taken'],
    ['Review the server quote to confirm the price and check pickup availability.','The local service checks your total before accepting this order.'],
    ['"collection",\n  );','"delivery",\n  );'],
    ['setDeliveryAddressText("Current Location (GPS)");\n      setIsLocationConfirmed(false);','setDeliveryAddressText("12 Practice Road"); setIsLocationConfirmed(true);'],
    ['void reviewPickupQuote();','return;'],
    ['Review pickup quote <ArrowRight','Review delivery <ArrowRight'],
    ['onClick={handleConfirm}',`onClick={async()=>{
        if(loading)return;
        setLoading(true);
        try {await onConfirm({lines:cart.map(i=>({id:i.id,name:i.name,price:i.price,quantity:i.quantity,notes:i.specialInstructions||''})),tip:Math.round(tipAmount*100),
          total:Math.round(totalAmount*100),address:deliveryAddressText,name:customerName,
          phone:customerPhone,notes:deliveryInstructions})}finally{setLoading(false)}
      }}`],
    [': checkoutAction\n',': "Place delivery order · R "+totalAmount.toFixed(2)\n'],
    ['onClick={() => setDeliveryType("collection")}','disabled'],
  ].reduce((s,[a,b])=>replace(s,a,b),src);
}
for(const role of (process.argv.length>2?process.argv.slice(2):["client","dashboard","rider"])){
  const root=join(here,"..",role),out=join(here,"dist",role);
  mkdirSync(out,{recursive:true});
  const {build}=createRequire(join(root,"package.json"))("esbuild");
  const source=join(here,"../evidence","original-"+({dashboard:"merchant",client:"customer",rider:"rider"})[role],"src");
  let entry=read(join(here,"common.jsx"))+"\n"+read(join(here,role+".jsx"));
  if(role==="dashboard"){
    const app=read(join(source,"App.tsx"));
    const section=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i);if(i<0||j<0)throw Error("Navigation changed");return app.slice(i,j)};
    entry=entry.replace("/*original-nav-items*/",section("const navItems:","    { id: \"marketing\"")+"];")
      .replace("{/*original-desktop*/}",section('<div className="flex items-center gap-2 md:gap-3 shrink-0">','<div className="flex items-center gap-0 sm:gap-1'));
  }
  const result=await build({
    nodePaths:[join(root,"node_modules")],
    stdin:{contents:entry,loader:"tsx",resolveDir:source},bundle:true,jsx:"automatic",
    define:{"import.meta.env":JSON.stringify({PROD:true,BASE_URL:"/"}),"process.env.NODE_ENV":'"production"'},
    outfile:join(out,"app.js"),minify:true,legalComments:"none",metafile:true,
    loader:{".webp":"dataurl",".svg":"dataurl",".png":"dataurl",".woff2":"dataurl",".css":"empty"},
    plugins:[{name:"loopback",setup(b){
      if(role==="client")b.onResolve({filter:/^\.\/screens\/(CheckoutScreen|OrderTrackingScreen)$/},args=>
        ({path:join(root,"src",args.path+".tsx")}));
      if(role==="rider")b.onResolve({filter:/\/services\/deliveryFlow$/},()=>({path:join(root,"src/services/deliveryFlow.ts")}));
      if(role==="dashboard")b.onResolve({filter:/\/MerchantApi$/},()=>({path:join(here,"merchant-api.js")}));
      b.onResolve({filter:/^(firebase(\/.*)?|@supabase\/.*|.*\/(firebase|supabase|firestoreData|profileService)|.*\/hooks\/useAuthGuard)$/},
        args=>({path:join(here,"disconnected.cjs")}));
      b.onLoad({filter:/CheckoutScreen\.tsx$/},args=>({loader:"tsx",contents:checkout(read(args.path).replaceAll("\r\n","\n"))}));
      b.onLoad({filter:/OrderTrackingScreen\.tsx$/},args=>({loader:"tsx",contents:read(args.path)
        .replaceAll('order.price + (order.delivery_fee || 0)','order.total_price')
        .replace(' and activated live GPS tracking','').replace('Live GPS courier delivery','Delivery in progress')
        .replace('Order Confirmed by Kitchen','Waiting for kitchen acceptance')
        .replace('setLocalOrders((prev) => DualSyncEngine.reconcileEntities(prev, orders));','setLocalOrders(orders);')}));
      b.onLoad({filter:/OrdersManagement\.tsx$/},args=>({loader:"tsx",contents:read(args.path)
        .replace("const compactAvailable=isMerchantOrdersFocusedEnabled();",'const compactAvailable=location.hostname==="127.0.0.1";')
        .replace(/Pickup order changes are not enabled[^"]+/, "Local delivery practice · Mark ready to offer an order to the rider.")}));
      b.onLoad({filter:/DashboardOverview\.tsx$/},args=>({loader:"tsx",contents:read(args.path)
        .replace("pickupHomeOrders(allOrders,currentShop?.id)","allOrders.filter(o=>o.shop_id===currentShop?.id)")
        .replace("Ready for pickup","Ready for rider")
        .replace("Your shop is available to browse. Pickup ordering is not enabled.","Your local menu is available for practice orders.")}));
      b.onLoad({filter:/CartDrawer\.tsx$/},args=>({loader:"tsx",contents:read(args.path)
        .replace('? 0 : 15.0','? 0 : 5.0')
        .replace('subtotal > 0 ? subtotal + estDeliveryFee + serviceFee : 0','subtotal + estDeliveryFee + (subtotal ? serviceFee : 0)')}));
      b.onLoad({filter:/FloatingCartButton\.tsx$/},args=>({loader:"tsx",contents:read(args.path).replace('Final pickup price','Final delivery price')}));
      if(role==="client")b.onLoad({filter:/[\\/]App\.tsx$/},args=>({loader:"tsx",contents:read(args.path)
        .replace("Ordering paused. You can browse the menu and review prices; no orders can be sent.","Local delivery practice · Use test details only.")
        .replace("pickupOrderingEnabled() && storeStatus.isOpen","storeStatus.isOpen")
        .replaceAll("Pickup at shop","Local delivery").replace("No pickup items available","No items available")+"\nexport { StoreInfoScreen };"}));
      if(role==="rider")b.onLoad({filter:/[\\/]App\.tsx$/},args=>({loader:"tsx",contents:read(args.path)+"\nexport { ActiveMissionView };"}));
    }}]
  });
  const unwanted=Object.keys(result.metafile.inputs).filter(x=>/node_modules[\\/](firebase|@firebase|@supabase)[\\/]/.test(x));
  if(unwanted.length)throw Error("External SDK included "+unwanted[0]);
  let css;
  {
    const require=createRequire(join(root,"package.json"));
    const {compile}=require("@tailwindcss/node"),{Scanner}=require("@tailwindcss/oxide");
    const styles=read(join(source,"index.css")).replace(/^@import url.*$/gm,"")
      .replace('@import "./assets/fonts/localeats-fonts.css";',"");
    const compiler=await compile(styles,{base:root,onDependency:()=>{}});
    const scanner=new Scanner({sources:[{base:source.replaceAll("\\","/"),pattern:"**/*.{tsx,ts}",negated:false}]});
    const candidates=scanner.scan();
    if(role==="client"){
      candidates.push(...scanner.scanFiles(["CheckoutScreen","OrderTrackingScreen"].map(name=>({
        content:read(join(root,"src","screens",name+".tsx")),extension:"tsx"
      }))));
    }
    css=compiler.build(candidates);
    if(role==="client"){
      const fonts=join(source,"assets/fonts");
      css=read(join(fonts,"localeats-fonts.css")).replace(/url\(\.\/([\w.-]+\.woff2)\)/g,
        (_,name)=>"url(data:font/woff2;base64,"+readFileSync(join(fonts,name)).toString("base64")+")")+css;
    }
  }
  writeFileSync(join(out,"app.css"),css);
  console.log(role,"built");
}
