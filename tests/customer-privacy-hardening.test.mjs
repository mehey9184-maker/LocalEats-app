import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const text = name => readFileSync(name, 'utf8');

test('static output contains browser assets only; server bundle is separate and map generation disabled', () => {
  const pkg = JSON.parse(text('package.json'));
  assert.match(pkg.scripts.build, /--outfile=build\/server\.cjs/);
  assert.doesNotMatch(pkg.scripts.build, /--sourcemap|--outfile=dist\//);
  assert.equal(pkg.scripts.start, 'node build/server.cjs');
  assert.equal(JSON.parse(text('vercel.json')).outputDirectory, 'dist');
  assert.match(text('vite.config.ts'), /sourcemap:\s*false/);
  assert.match(text('vite.config.ts'), /drop:\s*\['console'\]/);
});
test('optional Sentry emits fixed metadata only, no tracing, replay, default integrations or breadcrumbs', () => {
  const main = text('src/main.tsx');
  assert.match(main, /defaultIntegrations:\s*false/);
  assert.match(main, /replaysSessionSampleRate:\s*0/);
  assert.match(main, /replaysOnErrorSampleRate:\s*0/);
  assert.match(main, /sendDefaultPii:\s*false/);
  assert.match(main, /beforeBreadcrumb:\s*\(\)\s*=>\s*null/);
  assert.match(main, /beforeSend:\s*\(\)\s*=>\s*customerDiagnosticEvent\(allowOptionalDiagnostics\(\)\)/);
});
test('diagnostics are fixed categories and never forward synthetic private input', async () => {
  const {customerDiagnosticEvent, createLocalDiagnostic, clearLegacyDiagnosticStorage, customerRootErrorHandlers} =
    await import('../src/services/customerDiagnostics.ts');
  const secret = 'fixture-private-value';
  assert.equal(customerDiagnosticEvent(false), null);
  assert.deepEqual(customerDiagnosticEvent(true), {type:undefined,message:'Customer application diagnostic',level:'error',platform:'javascript'});
  const log = createLocalDiagnostic('console_error',new Date('2026-12-18T11:00:00Z'),secret,secret,secret);
  assert.deepEqual(Object.keys(log).sort(), ['id','message','timestamp','type'].sort());
  assert.ok(!JSON.stringify(log).includes(secret));
  const record = new Map([['global_error_logs',secret], ['localeats_popia_consent','kept'], ['pickup-create-pending:fixture','kept']]);
  clearLegacyDiagnosticStorage({removeItem: key => record.delete(key)});
  assert.equal(record.has('global_error_logs'),false);
  assert.equal(record.get('localeats_popia_consent'),'kept');
  assert.equal(record.get('pickup-create-pending:fixture'),'kept');
  const events=[];
  const handlers=customerRootErrorHandlers((...args)=>events.push(args));
  handlers.onCaughtError(new Error(secret),{componentStack:secret});
  handlers.onUncaughtError(new Error(secret),{componentStack:secret});
  handlers.onRecoverableError(new Error(secret),{componentStack:secret});
  assert.equal(events.length,3);
  assert.ok(!JSON.stringify(events).includes(secret));

});
test('global capture does not persist or print arbitrary exception details', () => {
  const main = text('src/main.tsx');
  assert.doesNotMatch(main, /localStorage\.(getItem|setItem)\("global_error_logs"/);
  assert.doesNotMatch(main, /originalConsoleError\(\.\.\.args\)|JSON\.stringify\(rawReason\)|console\.log\('\[UncaughtError\]',/);
  assert.match(main, /clearLegacyDiagnosticStorage\(localStorage\)/);
  assert.match(main, /customerRootErrorHandlers\(pushGlobalErrorLog\)/);
});
test('server logs contain only fixed strings, never provider, payment or request objects', () => {
  const file = ts.createSourceFile('server.ts',text('server.ts'),ts.ScriptTarget.Latest,true);
  let count = 0;
  function visit(node) {
    if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&node.expression.expression.getText(file)==='console'){
      count++;
      assert.equal(node.arguments.length,1, 'server log has non-constant metadata');
      assert.ok(ts.isStringLiteral(node.arguments[0]),'server log must be a fixed literal');
    }
    ts.forEachChild(node,visit);
  }
  visit(file);
  assert.ok(count>0);
});
