import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {StartupExperience} from "../src/components/StartupExperience";
import {SignUpScreen} from "../src/screens/auth/SignUpScreen";
import {SetupPasswordScreen} from "../src/screens/auth/SetupPasswordScreen";
import {SuccessScreen} from "../src/screens/auth/SuccessScreen";
import "../src/index.css";
const uid="fictional-entry-customer";
function Fixture(){
 const [stage,setStage]=useState("details"),[data,setData]=useState({fullName:"",email:"",phone:""}),[email,setEmail]=useState(false),[notice,setNotice]=useState(""),[createdAt]=useState(()=>new Date().toISOString());
 return <><p className="bg-orange-50 p-2 text-center text-xs text-orange-900">Fictional preview only. No real account, order or payment.</p>
 {stage==="details"&&<SignUpScreen initialDetails={data} onNext={v=>{setData(v);setStage("password")}} onLogin={()=>setStage("login")} onBack={()=>setStage("startup")} setNotification={n=>setNotice(n?.message??"")}/>}
 {stage==="password"&&<SetupPasswordScreen onNext={v=>{setEmail(v);setStage("success")}} onBack={()=>setStage("details")} signupData={data} setNotification={n=>setNotice(n?.message??"")} runWithProcessing={async()=>{}}/>}
 {stage==="success"&&<SuccessScreen verificationEmailSent={email} email={data.email} onExplore={()=>setStage("home")} onCompleteProfile={()=>setStage("home")}/>}
 {["login","startup","home"].includes(stage)&&<main className="p-5"><h1 className="text-2xl font-bold">{stage==="home"?"Example Home":stage==="login"?"Existing sign in is unchanged":"Original startup is unchanged"}</h1><button className="min-h-12 underline" onClick={()=>setStage("details")}>Return to signup</button></main>}
 {["success","home"].includes(stage)&&<StartupExperience showGuides={false} guidedEntry entryUid={uid} entryNewAccount showConsent community={stage==="home"?{uid,createdAt}:undefined}/>}
 {notice&&<p role="alert">{notice}</p>}</>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
