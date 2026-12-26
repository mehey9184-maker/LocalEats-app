const messages = {
  unhandledrejection: "An application request could not complete.",
  uncaught_error: "An unexpected display error occurred.",
  console_error: "An application operation failed.",
  network_timeout: "A connection check did not complete.",
} as const;

export interface GlobalErrorLog {
  id: string;
  timestamp: string;
  type: keyof typeof messages;
  message: string;
}

// Fixed event content only. Never reuse the SDK event, as it can contain
// account, URL, breadcrumb, request, stack or DOM data.
export function customerDiagnosticEvent(allowed: boolean) {
  return allowed ? {type:undefined, message:"Customer application diagnostic", level:"error", platform:"javascript"} as const : null;
}

export function createLocalDiagnostic(type: GlobalErrorLog["type"], now = new Date()): GlobalErrorLog {
  const safeType = Object.prototype.hasOwnProperty.call(messages, type) ? type : "console_error";
  return {
    id: "err_" + now.getTime() + "_" + Math.random().toString(36).slice(2, 8),
    timestamp: now.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false}),
    type: safeType,
    message: messages[safeType],
  };
}

export function clearLegacyDiagnosticStorage(storage: Pick<Storage,"removeItem">) {
  try { storage.removeItem("global_error_logs"); } catch {}
}

/** React's production root reports a fixed category rather than defaulting to
 * raw caught/uncaught exception objects in the developer console. */
export function customerRootErrorHandlers(record: (type: GlobalErrorLog["type"], message: string) => void) {
  return {
    onCaughtError: () => record("console_error","Display error"),
    onUncaughtError: () => record("uncaught_error","Application error"),
    onRecoverableError: () => record("console_error","Display recovered"),
  };
}
