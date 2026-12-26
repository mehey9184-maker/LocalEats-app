import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import * as Sentry from '@sentry/react';
import { MotionConfig } from 'motion/react';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import { LanguageProvider } from './contexts/LanguageContext';
import './index.css';
import {readEntryChoices} from './services/entryConsent';
import {customerDiagnosticEvent, createLocalDiagnostic, clearLegacyDiagnosticStorage, customerRootErrorHandlers, type GlobalErrorLog} from './services/customerDiagnostics';
export type { GlobalErrorLog } from './services/customerDiagnostics';
const allowOptionalDiagnostics=()=>{try{return readEntryChoices(localStorage).cookies?.analytics===true;}catch{return false;}};

if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    defaultIntegrations:false,
    integrations: [],
    sendDefaultPii:false,
    sendClientReports:false,
    beforeBreadcrumb: () => null,
    tracesSampleRate:0,
    replaysSessionSampleRate:0,
    replaysOnErrorSampleRate:0,
    beforeSend: () => customerDiagnosticEvent(allowOptionalDiagnostics()),
    beforeSendTransaction: () => null,

  });
}

const MAX_ERROR_LOGS = 50;

export const isIgnorableErrorLog = (msg?: string) => {
  if (!msg) return true;
  const trimmed = msg.trim();
  if (
    !trimmed ||
    trimmed === '{}' ||
    trimmed === 'undefined' ||
    trimmed === 'null' ||
    trimmed === '[object Object]' ||
    trimmed === 'Unhandled Promise Rejection, Reason:' ||
    trimmed.startsWith('Unhandled Promise Rejection, Reason:') ||
    trimmed.toLowerCase().startsWith('unhandled promise rejection') ||
    trimmed.toLowerCase().includes('failed to request notification permission') ||
    trimmed.toLowerCase().includes('[push] subscription failed') ||
    trimmed.toLowerCase().includes('push service not available') ||
    trimmed.toLowerCase().includes('permission denied') ||
    trimmed.toLowerCase().includes('push_subscriptions')
  ) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes('lock broken by another request') ||
    lower.includes('lock broken') ||
    lower.includes('lock acquired') ||
    lower.includes('navigator.locks') ||
    lower.includes('failed to fetch') ||
    lower.includes('fetch failed') ||
    lower.includes('load failed') ||
    lower.includes('network error') ||
    lower.includes('networkerror') ||
    lower.includes('upstream connect error') ||
    lower.includes('connection timeout') ||
    lower.includes('disconnect/reset') ||
    lower.includes('websocket') ||
    lower.includes('aborted') ||
    lower.includes('abort error') ||
    lower.includes('aborterror') ||
    lower.includes('circuit breaker') ||
    lower.includes('schema cache') ||
    lower.includes('error fetching shops') ||
    lower.includes('jwt expired') ||
    lower.includes('invalid jwt')
  );
};

// Retire the old raw diagnostic cache without touching account or pickup state.
try { clearLegacyDiagnosticStorage(localStorage); } catch {}
const globalErrorLogs: GlobalErrorLog[] = [];
if (typeof window !== "undefined") {
  (window as any).__GLOBAL_ERROR_LOGS__ = globalErrorLogs;
}

export function pushGlobalErrorLog(
  type: GlobalErrorLog["type"],
  message: string,
  _stack?: string,
  _details?: string
) {
  // Raw inputs are used only to suppress known harmless failures.
  // Diagnostics expose neither request details nor arbitrary exception text.
  if (isIgnorableErrorLog(message)) return;
  const logEntry = createLocalDiagnostic(type);
  if (globalErrorLogs[0]?.type === logEntry.type &&
      globalErrorLogs[0]?.timestamp === logEntry.timestamp) return;
  globalErrorLogs.unshift(logEntry);
  if (globalErrorLogs.length > MAX_ERROR_LOGS) globalErrorLogs.length = MAX_ERROR_LOGS;
  // Opt-in diagnostic only: the SDK never receives raw exception text.
  if (import.meta.env.VITE_SENTRY_DSN && allowOptionalDiagnostics()) {
    try { Sentry.captureMessage("Customer application diagnostic", "error"); } catch {}
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("global-error-log-updated", { detail: [...globalErrorLogs] }));
  }
}

function errorText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "message" in value && typeof value.message === "string") return value.message;
  return "Application error";
}

if (typeof window !== "undefined") {
  (window as any).pushGlobalErrorLog = pushGlobalErrorLog;
  const originalConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const msg = args.map(errorText).join(" ");
    if (isIgnorableErrorLog(msg)) return;
    pushGlobalErrorLog("console_error", msg);
    originalConsoleError("LocalEats application error");
  };

  const handleRejection = (event: PromiseRejectionEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const message = errorText(event.reason);
    if (!isIgnorableErrorLog(message)) pushGlobalErrorLog("unhandledrejection", message);
    return true;
  };
  window.onunhandledrejection = handleRejection;
  window.addEventListener("unhandledrejection", handleRejection, true);
  window.addEventListener("error", event => {
    const message = errorText(event.error || event.message);
    if (isIgnorableErrorLog(message)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    pushGlobalErrorLog("uncaught_error", message);
  }, true);
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  if (
    window.location.hostname.includes('run.app') ||
    window.location.hostname.includes('localhost') ||
    window.location.hostname === '127.0.0.1'
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { type: 'module' }).then(
        (registration) => {
          console.log('ServiceWorker registration successful');
        },
        (err) => {
          console.log('ServiceWorker registration failed');
        }
      );
    });
  }
}

createRoot(document.getElementById('root')!, customerRootErrorHandlers(pushGlobalErrorLog)).render(
  <StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <MotionConfig reducedMotion="user">
          <App />
        </MotionConfig>
      </LanguageProvider>
    </ErrorBoundary>
  </StrictMode>,
);
