import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../src/App.tsx",import.meta.url),"utf8");
const pickup = readFileSync(new URL("../src/services/customerPickup.ts",import.meta.url),"utf8");

test("QR scanner is loaded only while optional scanner modal is open",()=>{
  assert.match(app,/import type \{ Html5Qrcode \} from "html5-qrcode"/);
  assert.doesNotMatch(app,/^import \{ Html5Qrcode \} from "html5-qrcode"/m);
  const start = app.indexOf("function QRScannerModal(");
  const end = app.indexOf("function ",start+30);
  assert.ok(start>0 && end>start);
  const modal=app.slice(start,end);
  assert.match(modal,/if \(!isOpen\) return;/);
  assert.match(modal,/const \{ Html5Qrcode \} = await import\("html5-qrcode"\)/);
  assert.match(modal,/if \(!isMounted\) return;/);
  assert.match(modal,/currentScanner=html5QrCode/);
  assert.match(modal,/!isMounted && html5QrCode\.isScanning/);
  assert.match(modal,/currentScanner\.stop\(\)/);
  assert.match(modal,/let stopping=false/);
  assert.match(modal,/manualCode\.trim\(\)/);
});

test("pickup profile no longer loads image cropper, camera or upload code",()=>{
  assert.doesNotMatch(app,/react-easy-crop|<DeferredProfileCropper|showCropper && imageToCrop/);
  const block=app.slice(app.indexOf("function ProfileScreen("),app.indexOf("const QuantityModal"));
  assert.match(block,/<LocalAvatarPicker/);
  assert.doesNotMatch(block,/type="file"|getUserMedia|uploadAvatar/);
});
test("shop UI and safety gates remain untouched by optional module delivery",()=>{
  assert.match(app,/readPickupCatalog\(userLocation/);
  assert.match(app,/const sameLocation=!!key && key===displayedCatalogKeyRef\.current/);
  assert.match(app,/<ShopCard\b/);
  assert.match(app,/<MenuItemCard\b/);
  assert.match(pickup,/VITE_PICKUP_ORDERING_ENABLED === "true"/);
  assert.match(pickup,/blockPickupSubmission\(\)/);
});
