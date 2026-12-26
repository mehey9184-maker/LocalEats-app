import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const src=readFileSync(new URL("../src/screens/auth/LoginScreen.tsx",import.meta.url),"utf8");
test("customer login cannot treat remembered localStorage or unverified WebAuthn assertion as authentication",()=>{
 assert.doesNotMatch(src,/handleBiometricAuth|navigator\.credentials\.get|assertionSucceeded|Biometric authentication successful!/);
 assert.doesNotMatch(src,/generateSecureToken|registerBiometrics|setHasRememberedToken|setIsScanningBiometrics/);
 assert.doesNotMatch(src,/localStorage\.setItem\(\s*["']remember_me_secure_token/);
 assert.doesNotMatch(src,/localStorage\.setItem\(\s*["']biometric_credential_id/);
 assert.doesNotMatch(src,/fallback_mock_credential_id/);
 assert.doesNotMatch(src,/Fingerprint \/ Face ID sign-in is coming soon/);
 assert.doesNotMatch(src,/id=["']biometric-login-btn["']/);
});
test("customer password login, ordinary remember-email and recovery are retained",()=>{
 assert.match(src,/supabase\.auth\.signInWithPassword\(/);
 assert.match(src,/localStorage\.setItem\(["']remembered_identifier["'], identifier\.trim\(\)\)/);
 assert.match(src,/(?:localStorage\.removeItem|removeStartupStorage)\(["']remember_me_secure_token["']\)/);
 assert.match(src,/localStorage\.removeItem\(["']biometric_credential_id["']\)/);
 assert.match(src,/supabase\.auth\.resetPasswordForEmail\(/);
 assert.match(src,/const handleLogin = async \(\) =>/);
});
test("customer app never derives authorization role from editable identity metadata",()=>{
 assert.doesNotMatch(src,/userMeta\.role|user_metadata\.role|is_admin:\s*userMeta|is_vendor:\s*userMeta/);
 const block=src.slice(src.indexOf("const handleLogin ="),src.indexOf("const handleForgotPassword ="));
 // Sign-in no longer creates/replaces profile data, including any role.
 // Account-scoped App hydration supplies the ordinary display role.
 assert.doesNotMatch(block,/role:\s*|upsertProfileWithRPC|setUserProfile/);
 const app=readFileSync(new URL("../src/App.tsx",import.meta.url),"utf8");
 assert.doesNotMatch(app,/userMeta\.role|user_metadata\.role|uMeta\.role/);
 assert.match(app,/role:\s*["']user["']/);
 assert.match(block,/supabase\.auth\.signInWithPassword/);
});
