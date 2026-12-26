export const SUPPORT_EMAIL_MAX=254;
export const SUPPORT_SUBJECT_MAX=120;
export const SUPPORT_MESSAGE_MAX=2000;
export type SupportDraft={email:string;subject:string;message:string};
export function validateSupportDraft(draft:SupportDraft){
 const errors:Partial<Record<keyof SupportDraft,string>>={};
 if(draft.email.trim().length>SUPPORT_EMAIL_MAX||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim()))errors.email="Enter a valid email address for a reply.";
 if(draft.subject.length>SUPPORT_SUBJECT_MAX)errors.subject="Use no more than 120 characters.";
 if(!draft.message.trim())errors.message="Write your message before sending.";
 else if(draft.message.length>SUPPORT_MESSAGE_MAX)errors.message="Use no more than 2,000 characters.";
 return errors;
}
