import React, { useState,useEffect,useRef,useMemo } from "react";
import { ArrowLeft, MessageSquare, Send, Mail, ExternalLink, MapPin, CheckCircle2 } from "lucide-react";
import { UserProfile } from "../types";
import {createCustomerSupport,supportKeyExpired,type CustomerSupport,type SupportReceipt} from "../services/customerSupport";
import {SUPPORT_EMAIL_MAX,SUPPORT_SUBJECT_MAX,SUPPORT_MESSAGE_MAX,validateSupportDraft} from "../services/supportDraft";
import { LOCAL_EATS_VIDEO_URL } from "../components/CustomerCommunityIntro";

interface ContactScreenProps {
  onBack: () => void;
  userProfile: UserProfile;
  showAlert: (title: string, message: string, type?: "success" | "error" | "info" | "warning") => void;
  supportClient?:CustomerSupport;
}

export function ContactScreen({
  onBack,
  userProfile,
  showAlert,supportClient,
}: ContactScreenProps) {
  const support=useMemo(()=>supportClient??createCustomerSupport(userProfile.id??"guest"),[supportClient,userProfile.id]);
  const [subject,setSubject]=useState("");
  const [message,setMessage]=useState("");
  const [email,setEmail]=useState(userProfile?.email||"");
  const [submitting,setSubmitting]=useState(false);
  const [sent,setSent]=useState(false);
  const [errors,setErrors]=useState<ReturnType<typeof validateSupportDraft>>({});
  const [receipt,setReceipt]=useState("");
  const [key,setKey]=useState<string|null>(null);
  const [pending,setPending]=useState(false);
  const [recoveryNotice,setRecoveryNotice]=useState("");
  const [storageReady,setStorageReady]=useState(false);
  const emailRef=useRef<HTMLInputElement>(null),subjectRef=useRef<HTMLInputElement>(null),messageRef=useRef<HTMLTextAreaElement>(null);
  const inFlight=useRef(false),active=useRef(true);
  useEffect(()=>{
   active.current=true;
   try{const saved=support.journal.read();setKey(saved);setPending(!!saved);setStorageReady(true);
    if(saved)setRecoveryNotice(supportKeyExpired(saved)?"This support reference has expired. You can start a new inquiry.":"A previous submission may exist. Check its receipt before sending again.");
   }catch{setStorageReady(false);setRecoveryNotice("Browser storage is unavailable. Use Facebook support instead.");}
   return()=>{active.current=false;};
  },[support]);
  const confirm=(value:SupportReceipt)=>{
   setReceipt(value.receipt);setSent(true);setPending(false);setRecoveryNotice("");
   showAlert("Message submitted","Your support record was saved. Keep your reference. A reply is not yet confirmed.","success");
  };
  const checkReceipt=async()=>{
   if(!key||inFlight.current||!support.enabled)return;
   inFlight.current=true;setSubmitting(true);
   try{
    const result=await support.transport.lookup(key);
    if(!active.current)return;
    if(result.status==="received")confirm(result);
    else {setPending(false);setRecoveryNotice("No receipt is confirmed yet. Re-enter exactly the same details to retry using this reference.");}
   }catch{if(active.current)setRecoveryNotice("Could not confirm the receipt. Check again later; do not start a duplicate inquiry.");}
   finally{inFlight.current=false;if(active.current)setSubmitting(false);}
  };
  const reset=()=>{
   if(inFlight.current)return;
   try{if(key)support.journal.clear(key);setKey(null);setReceipt("");setSent(false);setPending(false);setMessage("");setSubject("");setRecoveryNotice("");}
   catch{setStorageReady(false);setRecoveryNotice("Could not safely clear the reference. Use Facebook support instead.");}
  };
  const handleSubmit=async(e:React.FormEvent)=>{
   e.preventDefault();
   if(inFlight.current||!support.enabled||!storageReady||pending)return;
   const draft={email,subject,message};
   const issues=validateSupportDraft(draft);
   setErrors(issues);
   if(issues.email||issues.subject||issues.message){(issues.email?emailRef:issues.subject?subjectRef:messageRef).current?.focus();return;}
   inFlight.current=true;setSubmitting(true);
   try{
    const reserved=await support.journal.reserve();
    if(!active.current)return;
    setKey(reserved);
    const result=await support.transport.submit(reserved,draft);
    if(active.current)confirm(result);
   }catch(err:any){
    if(!active.current)return;
    if(err?.message==="SUPPORT_STORAGE_UNAVAILABLE"){setStorageReady(false);showAlert("Message not sent","Browser storage is unavailable. Use Facebook support instead.","error");}
    else{
     try{const existing=support.journal.read();setKey(existing);setPending(!!existing);}catch{setStorageReady(false);}
     setRecoveryNotice(err?.message==="SUPPORT_REQUEST_CONFLICT"?"This reference belongs to an earlier inquiry. Check its receipt; no changed copy was saved.":"Submission not confirmed. Check the receipt or retry exactly the same details using this reference.");
    }
   }finally{inFlight.current=false;if(active.current)setSubmitting(false);}
  };


  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="min-h-11 min-w-11 grid place-items-center shrink-0 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="le-customer-page-title text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-orange-500" />
              Contact & Support
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose how to contact LocalEats
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Support channels card */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <a href="https://www.facebook.com/profile.php?id=61597127125744" target="_blank" rel="noopener noreferrer"
            className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-center hover:border-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center mx-auto mb-2">
              <svg aria-hidden="true" className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M14 22v-8h2.8l.5-3.3H14V8.6c0-1 .3-1.6 1.7-1.6h1.8V4a23 23 0 0 0-2.6-.2c-2.7 0-4.5 1.6-4.5 4.6v2.3H7.5V14h2.9v8z"/></svg>
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">LocalEats on Facebook</h4>
            <p className="text-xs text-blue-700 dark:text-blue-300 mt-1 flex items-center justify-center gap-1">Open Facebook page <ExternalLink className="size-3" aria-hidden="true"/></p>
          </a>

          <a href="#support-message" className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-center hover:border-orange-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-2">
              <Mail className="w-5 h-5" />
            </div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">In-app support</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{support.enabled?"Send a message below":"Currently unavailable"}</p>
          </a>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-center">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2">
              <MapPin className="w-5 h-5" />
            </div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Service area</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Ivory Park pickup pilot</p>
          </div>
        </div>

        <a href={LOCAL_EATS_VIDEO_URL} target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 min-h-12 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-orange-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600">
          <div><p className="text-sm font-bold">How LocalEats works</p><p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Watch the introduction video on Facebook</p></div>
          <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-orange-700 dark:text-orange-300"/>
        </a>
        {/* Contact form */}
        <div id="support-message" className="scroll-mt-24 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 rounded-3xl p-6 shadow-sm">
          {!support.enabled?<p role="status" className="text-sm text-slate-700 dark:text-slate-300">In-app support is not enabled yet. Use the LocalEats Facebook page above.</p>:sent ? (
            <div className="text-center py-8">
              <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Message submitted
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Your message was saved. A support reply is not yet confirmed.
              </p>
              {receipt&&<p className="mt-2 text-xs break-all">Reference: {receipt}</p>}
              <button
                onClick={() => {
                  reset();
                }}
                className="mt-6 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-600 transition"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
                Send Us a Message
              </h3>

              <p className="text-xs text-slate-500 dark:text-slate-400">Your email and message are available for support during the 30-day reference window. Do not include passwords, card details or ID numbers.</p>
              {recoveryNotice&&<p role="status" className="text-xs text-amber-800 dark:text-amber-300">{recoveryNotice}</p>}
              {key&&supportKeyExpired(key)?<button type="button" className="min-h-11 px-3 rounded-xl border font-semibold text-sm" onClick={reset}>Start a new inquiry</button>:key&&<button type="button" disabled={submitting} className="min-h-11 px-3 rounded-xl border font-semibold text-sm" onClick={()=>void checkReceipt()}>Check receipt</button>}
              <div>
                <label htmlFor="support-email" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  id="support-email"
                  ref={emailRef}
                  maxLength={SUPPORT_EMAIL_MAX}
                  disabled={submitting||pending||!storageReady}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email?"support-email-error":undefined}
                  value={email}
                  onChange={(e) => {setEmail(e.target.value);setErrors(prev=>({...prev,email:undefined}));}}
                  placeholder="your.email@example.com"
                  className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
                {errors.email&&<p id="support-email-error" role="alert" className="text-xs text-red-700 dark:text-red-300 mt-1">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="support-subject" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Subject
                </label>
                <input
                  type="text"
                  id="support-subject"
                  ref={subjectRef}
                  maxLength={SUPPORT_SUBJECT_MAX}
                  disabled={submitting||pending||!storageReady}
                  aria-invalid={!!errors.subject}
                  aria-describedby={errors.subject?"support-subject-error":undefined}
                  value={subject}
                  onChange={(e) => {setSubject(e.target.value);setErrors(prev=>({...prev,subject:undefined}));}}
                  placeholder="Order inquiry, feedback, merchant partnership..."
                  className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
                {errors.subject&&<p id="support-subject-error" role="alert" className="text-xs text-red-700 dark:text-red-300 mt-1">{errors.subject}</p>}
              </div>

              <div>
                <label htmlFor="support-message-body" className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Message Details
                </label>
                <textarea
                  rows={4}
                  id="support-message-body"
                  ref={messageRef}
                  maxLength={SUPPORT_MESSAGE_MAX}
                  disabled={submitting||pending||!storageReady}
                  aria-invalid={!!errors.message}
                  aria-describedby={errors.message?"support-message-error":undefined}
                  value={message}
                  onChange={(e) => {setMessage(e.target.value);setErrors(prev=>({...prev,message:undefined}));}}
                  placeholder="Describe your question or issue in detail..."
                  className="w-full text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-none"
                />
                {errors.message&&<p id="support-message-error" role="alert" className="text-xs text-red-700 dark:text-red-300 mt-1">{errors.message}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting||pending||!storageReady}
                className="w-full py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition shadow-lg shadow-orange-600/20 flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {submitting ? (
                  "Sending..."
                ) : pending ? "Check receipt first" : (
                  <>
                    <Send className="w-4 h-4" />
                    Submit Inquiry
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
