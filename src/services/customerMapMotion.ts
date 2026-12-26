import type {Map as LeafletMap,LatLngLiteral} from "leaflet";
// Maintain the existing target and zoom. Reduced motion skips the animated
// flight entirely, including its long pan, rather than speeding it up.
export function moveCustomerMap(map:Pick<LeafletMap,"setView"|"flyTo"|"stop">,point:LatLngLiteral,zoom:number,duration:number,reducedMotion:boolean):void{
 if(reducedMotion){map.stop();map.setView(point,zoom,{animate:false});}
 else map.flyTo(point,zoom,{animate:true,duration});
}
