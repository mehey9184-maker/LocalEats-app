import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {SettingsScreen} from "../src/screens/SettingsScreen";
import {useCustomerPreference} from "../src/hooks/useCustomerPreference";
import {AppHelp} from "../src/components/AppHelp";
import "../src/index.css";
const profile={id:"fixture",fullName:"SyntheticUnbrokenCustomerNameWithManyCharactersToCheckNarrowSettingsTextWrappingAndTouchTargets",email:"fixture@example.test",phone:"",city:"",address:"",country:"South Africa",role:"user" as const};
function Fixture(){
 const [tab,setTab]=useState("settings"),[notice,setNotice]=useState("");
 const [dark,chooseDark]=useCustomerPreference("fixture-dark","theme");
 const [saver,chooseSaver,system]=useCustomerPreference("fixture-data","data");
 const change=(ok:boolean)=>{setNotice(ok?"":"Preference applied now. Saving it for next time was not confirmed.");};
 return <><nav className="relative z-50 flex gap-3 min-h-16"><button onClick={()=>setTab("settings")}>Settings fixture</button><button onClick={()=>setTab("guide")}>Guide fixture</button></nav>
 {tab==="settings"&&<SettingsScreen signedIn avatarUid="fixture" userProfile={profile} onBack={()=>{}} onLogout={()=>{}} onProfile={()=>{}} onOrderHistory={()=>{}} isDarkMode={dark} onToggleDarkMode={()=>change(chooseDark(!dark))} dataSaverEnabled={saver} onToggleDataSaver={()=>change(chooseSaver(!saver))} systemDataSaver={system} onUseSystemDataSaver={()=>change(chooseSaver(null))}/>}
 {tab==="guide"&&<><main className="min-h-64">Guide fixture page</main><AppHelp currentScreen="home"/></>}
 {notice&&<p role="status" className="pointer-events-none fixed top-0 z-[100]">{notice}</p>}</>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
