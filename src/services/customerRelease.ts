import ledger from "../releases/customer.json" with {type:"json"};

export type CustomerReleaseInfo={version:string;changes:string[]};
export const CUSTOMER_RELEASE_HISTORY=ledger.releases;
export const CUSTOMER_RELEASE:CustomerReleaseInfo=CUSTOMER_RELEASE_HISTORY[0];

/** Worker metadata is text only, bounded, and deliberately optional for older releases. */
export function readCustomerReleaseInfo(value:unknown):CustomerReleaseInfo|null{
 if(!value||typeof value!=="object")return null;
 const {version,changes}=value as Partial<CustomerReleaseInfo>;
 if(typeof version!=="string"||!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(version)||
  !Array.isArray(changes)||changes.length<1||changes.length>5||
  changes.some(change=>typeof change!=="string"||!change.trim()||change.length>120))return null;
 return {version,changes:[...changes]};
}
