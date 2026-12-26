import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {createSupportJournal,createSupportTransport} from "../src/services/customerSupport";
import {ContactScreen} from "../src/screens/ContactScreen";
import {AppHelp} from "../src/components/AppHelp";
import {AddressSearch} from "../src/components/MapComponents";
import "../src/index.css";
import "leaflet/dist/leaflet.css";
const supportClient={enabled:true,journal:createSupportJournal("fixture"),transport:createSupportTransport(window.location.origin,fetch,false,1000)};
const profile={fullName:"",email:"",phone:"",city:"",address:"",country:"South Africa",role:"user" as const};
function Fixture(){
 const [tab,setTab]=useState("support"),[notice,setNotice]=useState(""),[selection,setSelection]=useState("");
 return <><nav className="relative z-50 flex flex-wrap gap-3 min-h-20"><button onClick={()=>setTab("support")}>Support fixture</button><button onClick={()=>setTab("map")}>Address fixture</button><button onClick={()=>setTab("guide")}>Guide fixture</button></nav>
 {tab==="support"&&<ContactScreen userProfile={profile} supportClient={supportClient} onBack={()=>setTab("guide")} showAlert={(title,message)=>setNotice(title+" "+message)}/>}
 {tab==="map"&&<><AddressSearch onSelect={value=>setSelection(value.address)}/><p data-testid="selection">{selection}</p></>}
 {tab==="guide"&&<><main className="min-h-64">Guide page fixture</main><AppHelp currentScreen="home"/></>}
 <p role="status">{notice}</p></>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
