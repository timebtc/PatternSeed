import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assemble, root, output } from '../scripts/assemble.mjs';

function cleanProject(t) {
  const dir = mkdtempSync(join(tmpdir(), 'PatternSeed clean '));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  for (const name of ['src', 'scripts', 'LICENSE']) {
    cpSync(join(root, name), join(dir, name), {recursive: true});
  }
  return dir;
}

function checkPolicy(page) {
  const matches = Array.from(page.matchAll(/<script>([\s\S]*?)<\/script>/gi));
  assert.equal(matches.length, 1);
  const csp = page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i)?.[1];
  assert.ok(csp);
  const hash = createHash('sha256').update(matches[0][1], 'utf8').digest('base64');
  assert.ok(csp.split(';').map(x => x.trim()).includes("script-src 'wasm-unsafe-eval' 'sha256-" + hash + "'"));
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /connect-src 'none'/);
  return hash;
}

test('rebuilds the same HTML with only sources, scripts and license, in a different directory', t => {
  const dir = cleanProject(t);
  const expected = readFileSync(join(root, output));
  assert.equal(existsSync(join(dir, 'dist')), false);
  assert.equal(existsSync(join(dir, 'PatternSeed.html')), false);
  for (const TZ of ['UTC', 'Europe/Moscow']) {
    execFileSync(process.execPath, [join(dir, 'scripts/build.mjs')], {
      cwd: join(dir, 'src'), env: {...process.env, TZ}
    });
    const data = readFileSync(join(dir, output));
    assert.ok(data.equals(expected));
    assert.ok(data.equals(readFileSync(join(dir, 'PatternSeed.html'))));
    checkPolicy(data.toString('utf8'));
  }
});

test('edits in a temporary source change the page and update its script hash', t => {
  const dir = cleanProject(t);
  const baseline = checkPolicy(assemble(dir).toString('utf8'));
  const note = '/* Temporary test of the inline script. */';
  appendFileSync(join(dir, 'src/interface/startup.js'), '\n' + note + '\n');
  const edited = assemble(dir).toString('utf8');
  assert.ok(edited.includes(note));
  assert.notEqual(checkPolicy(edited), baseline);
});

test('a modified WebAssembly module and a changed dictionary both stop the build', t => {
  const dir = cleanProject(t);
  for (const resource of ['vendor/argon2.wasm', 'english.txt']) {
    const path = join(dir, 'src/crypto', resource);
    const original = readFileSync(path);
    appendFileSync(path, 'x');
    assert.throws(() => assemble(dir), /Vendor SHA-256 mismatch/);
    writeFileSync(path, original);
  }
  assert.equal(existsSync(join(dir, 'dist')), false);
});

test('offline page has only inline assets and no automatic network requests in the application code', () => {
  const page = assemble().toString('utf8');
  checkPolicy(page);
  assert.ok(!/<(?:script|img|link|audio|video|iframe|embed|source)\b[^>]*\b(?:src|href)\s*=/i.test(page));
  assert.ok(!/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts)\s*\(/.test(page));
  assert.ok(!/@import\s|url\(\s*['"]?https?:/i.test(page));
});

test('checking is read-only and refuses stale HTML, outdated checksums and added sources', t => {
  const dir = cleanProject(t);
  for (const name of ['.gitattributes', '.gitignore', '.nvmrc', 'README.md', 'SECURITY.md',
    'CHANGELOG.md', 'package.json', 'package-lock.json', 'tests', 'docs', 'dist',
    'README.ru.md', 'assets', '.github', 'PatternSeed.html']) {
    cpSync(join(root, name), join(dir, name), {recursive: true});
  }
  const verify = (...args) => spawnSync(process.execPath, [join(dir, 'scripts/verify.mjs'), ...args],
    {cwd: dir, encoding: 'utf8'});
  const sums = join(dir, 'SHA256SUMS');
  const write = verify('--write');
  assert.equal(write.status, 0, write.stderr);
  const saved = readFileSync(sums, 'utf8');
  assert.equal(verify().status, 0);
  appendFileSync(join(dir, 'README.md'), '\nTest edit\n');
  assert.match(verify().stderr, /SHA256SUMS mismatch: README\.md/);
  writeFileSync(join(dir, 'src/interface/extra.js'), '// test');
  assert.match(verify().stderr, /src\/interface\/extra\.js/);
  const publicFile = join(dir, 'PatternSeed.html');
  appendFileSync(publicFile, '\n');
  for (const check of [verify(), verify('--write')]) {
    assert.equal(check.status, 1);
    assert.ok(check.stderr.startsWith('PatternSeed.html differs from the sources'));
  }
  cpSync(join(root, 'PatternSeed.html'), publicFile);
  appendFileSync(join(dir, output), '\n');
  for (const check of [verify(), verify('--write')]) {
    assert.equal(check.status, 1);
    assert.match(check.stderr, /differs from the sources/);
  }
  assert.equal(readFileSync(sums, 'utf8'), saved);
});
