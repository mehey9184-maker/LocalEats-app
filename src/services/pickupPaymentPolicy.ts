export type PickupPaymentMethod="cash"|"card_machine";
export function verifiedPickupPaymentMethods(value:unknown):PickupPaymentMethod[] {
 if(!Array.isArray(value)||value.length<1||value.length>2||new Set(value).size!==value.length||
   value.some(method=>method!=="cash"&&method!=="card_machine"))return [];
 return (["cash","card_machine"] as const).filter(method=>value.includes(method));
}
