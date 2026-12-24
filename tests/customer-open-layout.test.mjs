import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=p=>readFileSync(p,"utf8");
test("release notes use a text feed, not a decorative card",()=>{
 const update=source("src/components/AppUpdateExperience.tsx");
 const tag=update.match(/<section aria-label="Release notes"[^>]*>/)?.[0];
 assert.ok(tag);
 assert.doesNotMatch(tag,/rounded-|border-|bg-/);
 assert.match(update,/verifiedWorkerStillCurrent/);
 assert.match(update,/le-release-note/);
});
test("customer loading never invents order cards or quantities",()=>{
 for(const p of ["src/screens/PickupTrackingScreen.tsx","src/screens/OrderHistoryScreen.tsx"]){
  const s=source(p);assert.match(s,/<ScreenSkeleton label="Loading (pickup orders|order history)…"/);
  assert.doesNotMatch(s,/history-skeleton-|\[1,2\]\.map\(n=>/);
 }
 const catalog=source("src/components/AppSkeletonLoader.tsx").split("function CatalogLoadingCard")[1];
 assert.doesNotMatch(catalog,/border-slate|rounded-\[20px\]/);
});
test("Discover intro is a text hierarchy, meal cards remain intact",()=>{
 const discover=source("src/screens/DiscoverMealsScreen.tsx");
 assert.match(discover,/<section aria-label="Discover introduction" className="space-y-1[^"]*"/);
 assert.match(discover,/le-product-card flex flex-col border/);
 assert.match(discover,/aria-label="Meal results pages"/);
 assert.match(discover,/aria-label={\`View menu at/);
});
