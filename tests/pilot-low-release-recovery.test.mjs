import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const update=readFileSync('src/components/AppUpdateExperience.tsx','utf8');
const boundary=readFileSync('src/components/WidgetErrorBoundary.tsx','utf8');
test('release notes are informational, not a per-feature verification checklist',()=>{
 const notes=update.slice(update.indexOf('aria-label="Release notes"'),update.indexOf('aria-label="App file verification"'));
 assert.match(notes,/noteIndex\+1\} of \{release\.changes\.length\} notes/);
 assert.doesNotMatch(notes,/<Check\s/);
 assert.match(update,/role="progressbar" aria-label="App file verification"/);
 assert.match(update,/Static app files verified/);
});
test('widget recovery retry has a full touch target, keyboard focus and no form submission',()=>{
 assert.match(boundary,/<button\s+type="button"/);
 assert.match(boundary,/min-h-\[44px\] min-w-\[44px\]/);
 assert.match(boundary,/focus-visible:outline-2/);
 assert.match(boundary,/requiresRefresh \? window\.location\.reload\(\) : this\.setState/);
});
