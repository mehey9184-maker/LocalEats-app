import { NEW_PASSWORD_MIN_LENGTH,validateNewPassword } from "../../services/newPasswordValidation";
import React, { useState, useRef } from "react";
import { Lock, Eye, EyeOff, Check, Loader2 } from "lucide-react";
import { LocalEatsLogo } from "../../components/LocalEatsLogo";
import { supabase } from "../../lib/supabase";
import { NotificationState } from "../../types";

export interface ResetPasswordScreenProps {
  onNext: () => void;
  setNotification: (n: NotificationState) => void;
}

export function ResetPasswordScreen({
  onNext,
  setNotification,
}: ResetPasswordScreenProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const passwordRef=useRef<HTMLInputElement>(null),confirmPasswordRef=useRef<HTMLInputElement>(null);
  const [fieldErrors,setFieldErrors]=useState<{password?:string;confirmation?:string}>({});

  const handleReset = async () => {
    const errors=validateNewPassword(password,confirmPassword);
    setFieldErrors(errors);
    if(errors.password){passwordRef.current?.focus();return;}
    if(errors.confirmation){confirmPasswordRef.current?.focus();return;}

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      // Report the successful provider change separately from sign-out.
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setNotification({ message: "Password updated, but sign out failed. Please sign out and sign in again.", type: "error" });
        return;
      }
      setNotification({
        message: "Your password has been successfully reset! Please login.",
        type: "success",
      });
      onNext();
    } catch (error: any) {
      setNotification({
        message:
          error.message || "Failed to update password. Please try again.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-100 min-h-screen">
      <div className="relative flex min-h-screen w-full flex-col max-w-screen-xl mx-auto overflow-x-hidden p-6 md:p-12">
        <div className="max-w-md mx-auto w-full flex-1 flex flex-col justify-center gap-6">
          <div className="flex flex-col items-center justify-center gap-5 mt-4 text-center">
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl transform scale-150 animate-pulse"></div>
              <div className="relative bg-orange-500/10 dark:bg-orange-500/15 p-5 rounded-full border-4 border-orange-500/20 shadow-lg shrink-0">
                <Lock className="w-10 h-10 text-primary" strokeWidth={1.5} />
              </div>
            </div>

            <div className="space-y-1">
              <LocalEatsLogo width={180} height={46} />
              <h1 className="text-slate-900 dark:text-slate-100 tracking-tight text-3xl font-extrabold leading-tight">
                Reset Password
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm font-semibold max-w-xs">
                Set your new secure password below to gain access to your account.
              </p>
            </div>
          </div>

          <form noValidate onSubmit={e=>{e.preventDefault();void handleReset();}} className="w-full flex flex-col gap-5">
            <label className="flex flex-col w-full">
              <p className="text-slate-700 dark:text-slate-300 text-sm font-semibold leading-normal pb-2">
                New Password
              </p>
              <div className="relative w-full max-w-[100vw] overflow-x-hidden">
                <Lock className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={passwordRef} value={password}
                  onChange={(e) => {setPassword(e.target.value);setFieldErrors(previous=>({...previous,password:undefined,confirmation:undefined}));}}
                  aria-required="true" aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password?"reset-password-error":undefined}
                  autoComplete="new-password" minLength={NEW_PASSWORD_MIN_LENGTH}
                  className="form-input flex w-full rounded-xl text-slate-900 dark:text-slate-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-14 placeholder:text-slate-400 pl-12 pr-12 text-base font-normal leading-normal transition-all"
                  placeholder={`At least ${NEW_PASSWORD_MIN_LENGTH} characters`}
                  type={showPassword ? "text" : "password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword?"Hide password":"Show password"} aria-pressed={showPassword}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {fieldErrors.password&&<p id="reset-password-error" role="alert" className="mt-1 text-xs text-red-700 dark:text-red-300">{fieldErrors.password}</p>}
            </label>

            <label className="flex flex-col w-full">
              <p className="text-slate-700 dark:text-slate-300 text-sm font-semibold leading-normal pb-2">
                Confirm New Password
              </p>
              <div className="relative w-full max-w-[100vw] overflow-x-hidden">
                <Lock className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={confirmPasswordRef} value={confirmPassword}
                  onChange={(e) => {setConfirmPassword(e.target.value);setFieldErrors(previous=>({...previous,confirmation:undefined}));}}
                  aria-required="true" aria-invalid={Boolean(fieldErrors.confirmation)} aria-describedby={fieldErrors.confirmation?"reset-confirm-password-error":undefined}
                  autoComplete="new-password"
                  className="form-input flex w-full rounded-xl text-slate-900 dark:text-slate-100 focus:outline-0 focus:ring-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-14 placeholder:text-slate-400 pl-12 pr-12 text-base font-normal leading-normal transition-all"
                  placeholder="Repeat new password"
                  type={showPassword ? "text" : "password"}
                />
              </div>
              {fieldErrors.confirmation&&<p id="reset-confirm-password-error" role="alert" className="mt-1 text-xs text-red-700 dark:text-red-300">{fieldErrors.confirmation}</p>}
            </label>

            <div className="py-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold h-14 rounded-xl shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{loading ? "Resetting Password..." : "Reset Password"}</span>
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Check className="w-5 h-5" />
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
