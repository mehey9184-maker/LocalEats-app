import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('buttons shrink once, and not under reduced motion', () => {
  const css = read('src/index.css');
  assert.doesNotMatch(css, /transform: scale\(0\.98\);\s*transition: transform/);
  assert.match(css, /a:active \{ scale: 1; \}/);
  assert.doesNotMatch(read('src/App.tsx'), /active:scale-(90|95)\b/);
});
test('lazy screens use a skeleton and scroll position is remembered', () => {
  const app = read('src/App.tsx');
  assert.doesNotMatch(app, />Loading…<\/div>/);
  assert.match(app, /useScreenScrollMemory\(checkoutBackground\)/);
});
test('the bottom sheet can be dragged closed from its handle only', () => {
  const sheet = read('src/components/BottomSheet.tsx');
  assert.match(sheet, /dragListener=\{false\}/);
  assert.match(sheet, /dragControls\.start\(event\)/);
});
