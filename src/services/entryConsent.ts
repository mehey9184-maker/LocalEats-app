export type EntryCookieChoice = {essential:true; analytics:boolean; persistence:boolean; personalization:boolean; version:1};
type StorageAccess = Pick<Storage,"getItem"|"setItem">;
export const ENTRY_PRIVACY = "localeats_popia_consent";
export const ENTRY_COOKIES = "localeats_cookie_preferences";
export const ENTRY_CHANGED = "localeats_entry_choices_changed";
const privacyKey=(uid?:string)=>uid?ENTRY_PRIVACY+":"+uid:ENTRY_PRIVACY;
export function readEntryChoices(storage:StorageAccess, uid?:string, newAccount=false) {
 let privacy=false, cookies:EntryCookieChoice|null=null;
 try {
  const saved=storage.getItem(ENTRY_PRIVACY);
  privacy=newAccount&&uid?storage.getItem(privacyKey(uid))==="acknowledged:v1":saved==="acknowledged"||saved==="acknowledged:v1";
  const parsed=JSON.parse(storage.getItem(ENTRY_COOKIES)??"null");
  if(parsed?.essential===true&&(parsed.version===1||parsed.version===undefined)&&["analytics","persistence","personalization"].every(k=>typeof parsed[k]==="boolean")) cookies={essential:true,analytics:parsed.analytics,persistence:parsed.persistence,personalization:parsed.personalization,version:1};
 } catch {}
 return {privacy,cookies};
}
export function saveEntryChoices(storage:StorageAccess,uid:string|undefined,choices:EntryCookieChoice){
 storage.setItem(ENTRY_COOKIES,JSON.stringify(choices));
 storage.setItem(ENTRY_PRIVACY,"acknowledged:v1");
 if(uid)storage.setItem(privacyKey(uid),"acknowledged:v1");
}
export function cookieChoice(all:boolean):EntryCookieChoice {return {essential:true,analytics:all,persistence:all,personalization:all,version:1};}

/** Returning customers must not be interrupted during order hydration. */
export function needsGuidedEntry({enabled,uid,newAccount,privacy,cookies}:{enabled:boolean;uid?:string;newAccount:boolean;privacy:boolean;cookies:EntryCookieChoice|null}){
 return Boolean(enabled&&uid&&newAccount&&(!privacy||!cookies));
}
