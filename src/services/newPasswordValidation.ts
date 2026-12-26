/** LocalEats app minimum; Firebase remains the authority for provider policy. */
export const NEW_PASSWORD_MIN_LENGTH=8;
export function validateNewPassword(password:string,confirmation:string):{password?:string;confirmation?:string}{
 const errors:{password?:string;confirmation?:string}={};
 if(!password)errors.password="Enter a password.";
 else if(password.length<NEW_PASSWORD_MIN_LENGTH)errors.password="Use at least "+NEW_PASSWORD_MIN_LENGTH+" characters.";
 if(!confirmation)errors.confirmation="Confirm your password.";
 else if(password!==confirmation)errors.confirmation="Passwords do not match.";
 return errors;
}
