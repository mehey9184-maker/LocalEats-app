/** Accept the two ordinary SA forms; reject invalid characters and overlong inputs
 * rather than truncating a number into a different person's number. */
export function pickupRecipientErrors(name:string,phone:string):{name?:string;phone?:string}{
 const errors:{name?:string;phone?:string}={};
 if(!name.trim()||name.trim().length>100)errors.name="Enter a pickup name (up to 100 characters).";
 const trimmed=phone.trim();
 const digits=trimmed.replace(/[\s()-]/g,"");
 if(trimmed.length>24||!(/^(?:0[0-9]{9}|\+?27[0-9]{9})$/.test(digits)))errors.phone="Enter a valid South African mobile number.";
 return errors;
}
export function canonicalPickupPhone(phone:string):string {
 const digits=phone.trim().replace(/[\s()-]/g,"");
 return digits.startsWith("0")?"+27"+digits.slice(1):digits.startsWith("+")?digits:"+"+digits;
}
