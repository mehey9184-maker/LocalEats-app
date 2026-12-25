import {useCallback,useEffect,useRef,useState} from 'react';
import {MotionConfig} from 'motion/react';
import {OnboardingTour} from './OnboardingTour';
import {InteractiveTour} from './InteractiveTour';
import {PopiaLegalDrawer} from './PopiaLegalDrawer';
import {CookieConsentBanner} from './CookieConsentBanner';
import {CustomerEntryConsent} from './CustomerEntryConsent';
import {readEntryChoices,ENTRY_CHANGED,needsGuidedEntry,entryPending} from '../services/entryConsent';
import {CustomerCommunityIntro} from './CustomerCommunityIntro';
import {createGuideFlow,type GuideStage} from '../services/startupGuides';

function StartupGuides({requestedStage,onConsumed,autoStart=true}:{requestedStage:GuideStage;onConsumed:()=>void;autoStart?:boolean}){
 const [stage,setStage]=useState<GuideStage>(null);
 const flow=useRef<ReturnType<typeof createGuideFlow>|null>(null);
 const container=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  // Access to localStorage itself can throw in privacy-restricted browsers.
  let storage:Pick<Storage,'getItem'|'setItem'>;
  try{storage=window.localStorage;}catch{storage={getItem:()=>null,setItem:()=>{}};}
  const controller=createGuideFlow({storage,onChange:setStage,autoStart});flow.current=controller;
  const skip=()=>controller.skip();
  window.addEventListener('localeats_skip_all_tours',skip);
  return ()=>{controller.dispose();flow.current=null;window.removeEventListener('localeats_skip_all_tours',skip);};
 },[]);
 useEffect(()=>{if(requestedStage){flow.current?.start(requestedStage);onConsumed();}},[requestedStage,onConsumed]);
 useEffect(()=>{
  if(!stage)return;
  const previous=document.activeElement as HTMLElement|null;
  container.current?.querySelector<HTMLButtonElement>('button')?.focus();
  const keydown=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();flow.current?.skip();return;}
   if(event.key!=='Tab')return;
   const buttons=Array.from(container.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? []).filter(button=>button.getClientRects().length>0);
   const first=buttons[0],last=buttons.at(-1);
   if(event.shiftKey && (document.activeElement===first || !container.current?.contains(document.activeElement))){event.preventDefault();last?.focus();}
   else if(!event.shiftKey && (document.activeElement===last || !container.current?.contains(document.activeElement))){event.preventDefault();first?.focus();}
  };
  window.addEventListener('keydown',keydown);
  return ()=>{window.removeEventListener('keydown',keydown);if(previous?.isConnected)previous.focus();};
 },[stage]);
 if(!stage)return null;
 return <div ref={container} id="guide-slide-container-wrapper" role="dialog" aria-modal="true" aria-label="Pickup app guide" className="relative z-[10000]">
  <OnboardingTour isOpen={stage==='overview'} onComplete={()=>flow.current?.complete()} onSkip={()=>flow.current?.skip()}/>
  <InteractiveTour isActive={stage==='interactive'} onComplete={()=>flow.current?.complete()} onSkip={()=>flow.current?.skip()}/>
 </div>;
}

export function StartupExperience({showGuides,showConsent=true,onRequestHome,community,guidedEntry,entryUid,entryNewAccount=false,onLeaveConsent}:{showGuides:boolean;showConsent?:boolean;onRequestHome?:()=>void;community?:{uid:string;createdAt?:string|null};guidedEntry?:boolean;entryUid?:string;entryNewAccount?:boolean;onLeaveConsent?:()=>Promise<void>}){
 const [,setEntryRevision]=useState(0);
 const [pendingFor,setPendingFor]=useState<string|null>(null);
 useEffect(()=>{
  try{setPendingFor(entryPending(localStorage,entryUid,entryNewAccount)?entryUid??null:null);}
  catch{setPendingFor(entryNewAccount?entryUid??null:null);}
 },[entryUid,entryNewAccount]);
 const guidedAccount=entryNewAccount||Boolean(entryUid&&pendingFor===entryUid);
 const entry=(()=>{try{return readEntryChoices(localStorage,entryUid,guidedAccount);}catch{return {privacy:false,cookies:null};}})();
 const entryNeeded=needsGuidedEntry({enabled:Boolean(guidedEntry&&showConsent),uid:entryUid,newAccount:guidedAccount,privacy:entry.privacy,cookies:entry.cookies});
 useEffect(()=>{const refresh=()=>setEntryRevision(v=>v+1);window.addEventListener(ENTRY_CHANGED,refresh);return()=>window.removeEventListener(ENTRY_CHANGED,refresh);},[]);
 const [privacyReady,setPrivacyReady]=useState(false),[cookieReady,setCookieReady]=useState(false);
 const [communityDone,setCommunityDone]=useState<string|null>(null);
 const finishCommunity=useCallback(()=>setCommunityDone(community?.uid??null),[community?.uid]);
 const [requestedStage,setRequestedStage]=useState<GuideStage>(null);
 const [guideRequested,setGuideRequested]=useState(false);
 const dismissCookie=useCallback(()=>setCookieReady(true),[]);
 const consumeRequest=useCallback(()=>setRequestedStage(null),[]);
 useEffect(()=>{
  const request=(stage:Exclude<GuideStage,null>)=>{setGuideRequested(true);setRequestedStage(stage);onRequestHome?.();};
  const overview=()=>request('overview'),interactive=()=>request('interactive');
  window.addEventListener('localeats_restart_tour',overview);window.addEventListener('localeats_start_interactive_tour',interactive);
  return ()=>{window.removeEventListener('localeats_restart_tour',overview);window.removeEventListener('localeats_start_interactive_tour',interactive);};
 },[onRequestHome]);
 return <MotionConfig reducedMotion="user">
  <PopiaLegalDrawer uid={entryUid} enabled={!guidedEntry && showConsent} onConsentChange={setPrivacyReady}/>
  <CookieConsentBanner enabled={!guidedEntry && showConsent && privacyReady} onDismiss={dismissCookie}/>
  {entryNeeded&&entryUid&&<CustomerEntryConsent key={entryUid} uid={entryUid} newAccount={guidedAccount} existingCookies={entry.cookies} onLeave={onLeaveConsent} onFinished={()=>{setPrivacyReady(true);setCookieReady(true);setEntryRevision(v=>v+1);}}/>}
  {(guidedEntry?!entryNeeded&&entry.privacy&&Boolean(entry.cookies):privacyReady && cookieReady) && community && communityDone!==community.uid && <CustomerCommunityIntro uid={community.uid} createdAt={community.createdAt} onFinished={finishCommunity}/>}
  {showGuides && (guidedEntry?!entryNeeded&&guideRequested:privacyReady && cookieReady) && (guidedEntry||!community || communityDone===community.uid) && <StartupGuides requestedStage={requestedStage} onConsumed={consumeRequest} autoStart={!guidedEntry}/>}
 </MotionConfig>;
}
