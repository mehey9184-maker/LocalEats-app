import { useEffect, useLayoutEffect, useRef } from "react";

// Screens that reopen where the person left them. Everything else starts at the top.
const REMEMBERED = new Set(["home", "discover", "explore", "order-history", "notifications", "profile"]);

export function useScreenScrollMemory(screen: string) {
  const positions = useRef(new Map<string, number>());
  const current = useRef(screen);

  useEffect(() => {
    const save = () => { positions.current.set(current.current, window.scrollY); };
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, []);

  useLayoutEffect(() => {
    if (current.current === screen) return;
    current.current = screen;
    window.scrollTo(0, REMEMBERED.has(screen) ? positions.current.get(screen) ?? 0 : 0);
  }, [screen]);
}

/** Internal viewports need their own positions; window.scrollY does not
 * change when Profile or Explore list scroll independently. Positions are
 * session-local, not persisted; a short resize observer permits lazy content. */
const internalPositions=new Map<string,number>();
export function useRememberedElementScroll(key:string){
 const cleanup=useRef<()=>void>(()=>{});
 const ref=useRef<(element:HTMLElement|null)=>void>(element=>{
   const previousCleanup=cleanup.current;cleanup.current=()=>{};previousCleanup();
   if(!element)return;
   const wanted=internalPositions.get(key)??0;
   let restoring=wanted>0,observer:ResizeObserver|undefined,timer:ReturnType<typeof setTimeout>|undefined;
   const stop=()=>{restoring=false;observer?.disconnect();clearTimeout(timer);};
   const restore=()=>{
     if(!restoring)return;
     const max=Math.max(0,element.scrollHeight-element.clientHeight);
     if(max>=wanted){element.scrollTop=wanted;stop();}
   };
   const save=()=>{if(!restoring)internalPositions.set(key,element.scrollTop);};
   // An actual user gesture takes precedence over delayed restoration.
   const takeOver=()=>{stop();save();};
   element.addEventListener("scroll",save,{passive:true});
   element.addEventListener("pointerdown",takeOver,{passive:true});
   element.addEventListener("wheel",takeOver,{passive:true});
   if(restoring){
     restore();
     if(restoring&&typeof ResizeObserver!=="undefined"){
       observer=new ResizeObserver(restore);observer.observe(element);
       for(const child of Array.from(element.children))observer.observe(child);
     }
     if(restoring)timer=setTimeout(()=>{element.scrollTop=Math.min(wanted,Math.max(0,element.scrollHeight-element.clientHeight));stop();save();},1800);
   }
   cleanup.current=()=>{if(!restoring&&element.isConnected)save();stop();element.removeEventListener("scroll",save);element.removeEventListener("pointerdown",takeOver);element.removeEventListener("wheel",takeOver);};
 });
 return ref.current;
}
