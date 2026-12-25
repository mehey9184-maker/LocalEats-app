import { useCallback, useEffect, useState } from "react";
import { explicitBoolean,persistCustomerPreference } from "../services/customerDefaults";

type DeviceSource = {saveData?: boolean; addEventListener?: (name:string, listener:()=>void)=>void; removeEventListener?: (name:string, listener:()=>void)=>void};
const deviceSource = (kind: "theme"|"data"):DeviceSource|undefined => kind === "theme"
  ? undefined
  : (navigator as Navigator & {connection?: DeviceSource}).connection;
const deviceValue = (kind:"theme"|"data", source?:DeviceSource) =>
  kind==="theme" ? false : source?.saveData===true;

export function useCustomerPreference(key:string, kind:"theme"|"data") {
  const [choice, setChoice] = useState<boolean|null>(() => {
    try { return explicitBoolean(localStorage.getItem(key)); } catch { return null; }
  });
  const [automatic, setAutomatic] = useState(() => deviceValue(kind,deviceSource(kind)));
  useEffect(() => {
    const source=deviceSource(kind);
    const update=()=>setAutomatic(deviceValue(kind,source));
    update();
    source?.addEventListener?.("change",update);
    return ()=>source?.removeEventListener?.("change",update);
  },[kind]);
  const choose=useCallback((value:boolean|null)=>{
    setChoice(value);
    return persistCustomerPreference(key,value); // session choice remains applied even when storage fails
  },[key]);
  return [choice??automatic,choose,choice===null] as const;
}
