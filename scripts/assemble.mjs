// The only application inputs are checked-in files. This module never reads dist/.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const output = 'dist/PatternSeed.html';
export const outputs = [output, 'PatternSeed.html'];
export const sha256 = (data, encoding = 'hex') => createHash('sha256').update(data).digest(encoding);

function insert(template, marker, value) {
  const offset = template.indexOf(marker);
  if (offset < 0 || template.indexOf(marker, offset + marker.length) !== -1) {
    throw new Error('Expected exactly one placeholder: ' + marker);
  }
  return template.slice(0, offset) + value + template.slice(offset + marker.length);
}

// Classic scripts share one scope. Their order is explicit and independent of the OS.
const application = [
  'interface/grid',
  'generator/random-pattern',
  'interface/random-controls',
  'recovery/ordered-cells',
  'interface/render',
  'interface/export-png',
  'interface/drawing',
  'interface/password-advice',
  'recovery/session',
  'interface/controls',
  'recovery/phrase',
  'interface/clipboard',
  'interface/reset',
  'interface/viewport',
  'interface/startup'
];

export function assemble(project = root) {
  const bytes = file => readFileSync(join(project, file));
  const read = file => bytes(file).toString('utf8').replace(/\r\n?/g, '\n');
  const js = name => read('src/' + name + '.js');
  const ui = name => read('src/interface/' + name);
  const local = name => ui('locales/' + name);
  const withoutFinalLF = text => text.replace(/\n$/, '');
  // Wrapped HTML/CSS lines use a leading tab to preserve the original compact layout.
  const layout = name => ui(name).replace(/\n\t+/g, '');

  const lock = JSON.parse(read('src/crypto/vendor.lock.json')).sha256;
  function vendor(name) {
    const file = 'src/crypto/' + name;
    const data = name.endsWith('.wasm') ? bytes(file) : read(file);
    if (sha256(data) !== lock[file]) throw new Error('Vendor SHA-256 mismatch: ' + file);
    return data;
  }
  function wasm(name) {
    const data = vendor('vendor/' + name + '.wasm');
    if (!WebAssembly.validate(data)) throw new Error('Invalid WebAssembly: ' + name);
    return data.toString('base64');
  }

  const words = withoutFinalLF(vendor('english.txt'));
  const list = words.split('\n');
  if (list.length !== 2048 || new Set(list).size !== 2048 || list.some(w => !/^[a-z]+$/.test(w))) {
    throw new Error('Invalid English BIP39 word list');
  }
  const bip39 = insert(vendor('vendor/bip39.bundle.js'), '@@WORDS@@', words);

  let worker = vendor('vendor/hash-wasm.bundle.js');
  worker = insert(worker, '@@ARGON2@@', wasm('argon2'));
  worker = insert(worker, '@@BLAKE2B@@', wasm('blake2b'));
  // This small message handler is a fragment of the prebundled hash-wasm closure.
  const handler = js('crypto/worker').split('\n').map(line => line.trim()).join('');
  worker = insert(worker, '/*@@HANDLER@@*/', handler);
  new Script(worker, { filename: 'argon2-worker.js' }); // Parse only. No evaluation.

  const labels = local('labels.en.json');
  JSON.parse(labels);
  let i18n = insert(js('interface/i18n'), '__LABELS_EN__', labels.replaceAll('\n', ''));
  i18n = insert(i18n, '__GUIDE_EN__', JSON.stringify(withoutFinalLF(local('guide.en.html'))));
  i18n = insert(i18n, '__SPEC_EN__', JSON.stringify(withoutFinalLF(local('spec.en.html'))));

  // The initial and final newlines are part of the browser's CSP digest.
  const script = [
    '\n/* ', read('LICENSE'), "\n*/\n'use strict';\n",
    bip39, '\n\n', js('interface/errors'), js('crypto/primitives'),
    'const ARGON_WORKER_SOURCE=', JSON.stringify(worker), ';\n',
    js('crypto/derive-map-key'), js('generator/shuffle'), js('recovery/mnemonic'),
    i18n, ...application.map(js), vendor('vendor/NOTICES.txt')
  ].join('');
  if (/<\/script\b/i.test(script)) throw new Error('Unexpected closing script tag');
  new Script(script, { filename: 'patternseed.js' });

  let page = withoutFinalLF(ui('index.html'));
  const parts = {
    CSP: sha256(script, 'base64'),
    CSS: layout('styles.css'),
    WORKSPACE: withoutFinalLF(layout('workspace.html')),
    GUIDE_RU: local('guide.ru.html'),
    SPEC_RU: local('spec.ru.html'),
    SCRIPT: script
  };
  for (const [name, value] of Object.entries(parts)) {
    page = insert(page, '@@' + name + '@@', value);
  }
  if (/@@[A-Z_]+@@/.test(page)) throw new Error('Unresolved placeholder');
  if ((page.match(/<script\b/gi) || []).length !== 1 ||
      !page.includes('<script>' + script + '</script>') ||
      !page.includes("'sha256-" + sha256(script, 'base64') + "'") ||
      !page.includes("connect-src 'none'")) {
    throw new Error('Inline script or policy mismatch');
  }
  return Buffer.from(page, 'utf8');
}
