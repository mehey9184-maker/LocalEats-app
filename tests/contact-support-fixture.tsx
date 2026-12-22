import React,{useState} from "react";
import{createRoot}from"react-dom/client";
import{ContactScreen}from"../src/screens/ContactScreen";
import type{UserProfile}from"../src/types";
import "../src/index.css";
function Page(){const[feedback,setFeedback]=useState("");
const profile:UserProfile={fullName:"Example Customer",email:"customer@example.com",phone:"",city:"",address:"",country:"South Africa",role:"user"};
return <><p className="bg-orange-50 p-3 text-center text-xs font-medium text-orange-800">LocalEats support preview · no messages or personal data sent</p><ContactScreen userProfile={profile} onBack={()=>setFeedback("Preview only")} showAlert={(title,message)=>setFeedback(title+". "+message)}/>{feedback&&<div role="status" className="fixed top-4 left-1/2 -translate-x-1/2 max-w-[85vw] rounded-xl bg-white shadow-xl p-3 text-sm font-semibold">{feedback}</div>}</>}
createRoot(document.getElementById("root")!).render(<Page/>);
