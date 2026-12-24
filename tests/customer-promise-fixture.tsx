import React,{useCallback,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SettingsScreen} from '../src/screens/SettingsScreen';
import {CustomerCommunityIntro} from '../src/components/CustomerCommunityIntro';
import {PopiaLegalDrawer} from '../src/components/PopiaLegalDrawer';
import {CookieConsentBanner} from '../src/components/CookieConsentBanner';
import {LocalEatsLogo} from '../src/components/LocalEatsLogo';
import '../src/index.css';

function Fixture(){
 const [dark,setDark]=useState(false),[welcome,setWelcome]=useState<{uid:string,createdAt:string}|null>(null),[notice,setNotice]=useState('');
 const [orderAgain,setOrderAgain]=useState(true),[dataSaver,setDataSaver]=useState(false),[haptic,setHaptic]=useState(true);
 const complete=useCallback(()=>{setWelcome(null);setNotice('Welcome skipped. No new step or account was created.');},[]);
 useLayoutEffect(()=>{document.documentElement.classList.toggle('dark',dark)},[dark]);
 const openAbout=()=>{const node=document.getElementById('localeats-about') as HTMLDetailsElement|null;if(node){node.open=true;node.scrollIntoView({block:'start',behavior:'instant'});}};
 const start=()=>{setNotice('');setWelcome({uid:'isolated-promise-'+crypto.randomUUID(),createdAt:new Date().toISOString()})};
 const noop=()=>setNotice('This control is part of the isolated preview.');
 return <>
 <header className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white sticky top-0 z-[60] border-b border-slate-200 dark:border-slate-700 px-4 py-2">
 <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-1"><LocalEatsLogo width={140} height={38}/><span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Isolated preview · no live data</span></div>
 <div className="max-w-2xl mx-auto flex flex-wrap gap-x-3 gap-y-1"><button type="button" className="min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300 underline" onClick={openAbout}>Open About</button><button type="button" className="min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300 underline" onClick={start}>New account welcome</button><button type="button" className="min-h-11 text-sm font-semibold" onClick={()=>setDark(v=>!v)}>{dark?'Light mode':'Dark mode'}</button></div>
 {notice&&<p role="status" className="max-w-2xl mx-auto text-xs">{notice}</p>}</header>
 <div className="text-slate-900 dark:text-white [&_#localeats-about]:scroll-mt-32"><SettingsScreen userProfile={{} as any} signedIn={false} onBack={noop} onLogout={noop} onProfile={noop} onOrderHistory={noop} onContactUs={noop} isDarkMode={dark} onToggleDarkMode={()=>setDark(v=>!v)} dataSaverEnabled={dataSaver} onToggleDataSaver={()=>setDataSaver(v=>!v)} orderAgainEnabled={orderAgain} onToggleOrderAgain={()=>setOrderAgain(v=>!v)} hapticEnabled={haptic} onToggleHaptic={()=>setHaptic(v=>!v)}/></div>
 <PopiaLegalDrawer enabled={false}/><CookieConsentBanner enabled={false}/>
 {welcome&&<CustomerCommunityIntro key={welcome.uid} uid={welcome.uid} createdAt={welcome.createdAt} onFinished={complete}/>}
 </>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
