// Fixed public vectors from the original application. Do not refresh them from
// the build output. No user passwords, phrases or network services are involved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { argon2Sync, createHash } from 'node:crypto';
import { setup, html, digest } from './support/app.mjs';

const wordFile = readFileSync(new URL('../src/crypto/english.txt', import.meta.url), 'utf8');
const words = wordFile.trimEnd().split('\n');
const index = new Map(words.map((word, i) => [word, i]));
const publicInput = 'test-password';
const vectors = [
  [12, '403e220d6ce9062ca45420ad8b17303a6916c5774033935fa50e40b223b5272d'],
  [18, 'a463cf649abd7dd778fc1700799d5d4ffedb6f191c844e48a1354e2aa2d7f43d'],
  [24, '51cc49f18aa8ccda42a8550798ca81099112adece86a50dd5f69b4defb1841ba']
];

function verifyPhrase(phrase, n, prefix) {
  const tokens = phrase.split(' ');
  assert.equal(tokens.length, n);
  assert.ok(tokens.every(word => index.has(word)));
  assert.deepEqual(tokens.slice(0, -1).map(word => index.get(word)), prefix);

  // Independent BIP39 checksum verification using Node's SHA-256.
  const bits = tokens.map(w => index.get(w).toString(2).padStart(11, '0')).join('');
  const total = n * 32 / 3;
  const data = Buffer.from(bits.slice(0, total).match(/.{8}/g).map(b => parseInt(b, 2)));
  const first = createHash('sha256').update(data).digest()[0];
  data.fill(0);
  assert.equal(bits.slice(total), first.toString(2).padStart(8, '0').slice(0, n / 3));
}

function checkNativeKey(input, actual) {
  const reference = argon2Sync('argon2id', {
    message: Buffer.from(input.normalize('NFKD')),
    nonce: Buffer.from('175313be2569ec3570bcca06592fe6503575d6cb40887733fb26c21f95a4e364', 'hex'),
    parallelism: 1, passes: 15, memory: 131072, tagLength: 32
  });
  try {
    assert.equal(Buffer.compare(reference, actual), 0);
  } finally {
    reference.fill(0);
    actual.fill(0);
  }
}

function enterPassword(app) {
  app.el('password').value = publicInput;
  app.el('password').input();
}

test('English list matches the 2048 pinned BIP39 entries in order', () => {
  assert.equal(digest(wordFile), '2f5eed53a4727b4bf8880d8f3f199efc90e58503646d9ff8eff3a2ed3b24dbda');
  assert.equal(index.size, 2048);
  assert.deepEqual(Array.from(setup().run('WORDS')), words);
});

test('embedded worker, manual vectors, 90 random patterns and fresh recovery', async t => {
  const app = setup(true);
  // Observe only the public vector before the application clears the key.
  app.run(`
    const originalDerive = deriveMapKey;
    let observedKey;
    deriveMapKey = async p => {
      const key = await originalDerive(p);
      if (key) observedKey = key.slice();
      return key;
    };
  `);
  enterPassword(app);
  app.el('randomToggle').onclick();
  app.el('generateRandom').onclick();
  const job = app.run('mapJob');
  for (let i = 0; i < 5; i++) app.el('generateRandom').onclick();
  assert.equal(app.run('mapJob'), job);
  const last = app.cells();
  assert.equal(app.run('phraseText()'), null);
  await job;
  assert.ok(app.run('mapping'), app.el('notice').textContent);
  assert.deepEqual(app.cells(), last);
  checkNativeKey(publicInput, app.run('observedKey'));
  const map = Array.from(app.run('mapping'));
  assert.equal(new Set(map).size, 2048);
  assert.equal(digest(JSON.stringify(map)), 'b1beeaaf9676238d2e36d722be31ecf33ff1ca883fa98cc5c8c8e9316eb8083d');

  const backups = [];
  for (const [n, expected] of vectors) {
    await t.test(n + ' words, reference vector and 30 auto-patterns', () => {
      app.el('mode' + n).onclick();
      app.el('clear').onclick();
      const cells = Array.from({length: n - 1}, (_, i) => n === 12 ? i : 2047 - i * 83);
      for (const i of cells) app.draw(i);
      const phrase = app.run('phraseText()');
      assert.equal(digest(phrase), expected);
      if (n === 12) assert.ok(html.includes('<code>' + phrase + '</code>'));
      verifyPhrase(phrase, n, app.cells().map(i => map[i]));

      app.el('clear').onclick();
      for (const i of cells.reverse()) app.draw(i);
      assert.equal(app.run('phraseText()'), phrase);
      app.draw(app.cells()[0]);
      assert.equal(app.run('phraseText()'), null);
      app.draw(999);
      const changed = app.run('phraseText()');
      assert.notEqual(changed, phrase);
      verifyPhrase(changed, n, app.cells().map(i => map[i]));

      app.el('randomToggle').onclick();
      for (const [w, h] of [[8,8], [64,32], [17,9], [8,7], [1,n-1], [n-1,1]]) {
        app.el('randomWidth').value = String(w);
        app.el('randomWidth').input();
        app.el('randomHeight').value = String(h);
        app.el('randomHeight').input();
        assert.equal(app.el('generateRandom').disabled, false);
        for (let i = 0; i < 5; i++) {
          app.el('generateRandom').onclick();
          assert.equal(app.run('hidden'), true);
          const chosen = app.cells();
          const result = app.run('phraseText()');
          assert.equal(chosen.length, n - 1);
          assert.equal(new Set(chosen).size, n - 1);
          const xs = chosen.map(c => c % 64), ys = chosen.map(c => Math.floor(c / 64));
          assert.ok(chosen.every(c => c >= 0 && c <= 2047));
          assert.ok(Math.max(...xs) - Math.min(...xs) < w);
          assert.ok(Math.max(...ys) - Math.min(...ys) < h);
          verifyPhrase(result, n, chosen.map(j => map[j]));
          if (w === 8 && h === 8 && i === 4) backups.push({n, chosen, hash: digest(result)});
        }
      }
    });
  }
  app.el('wipe').onclick();
  assert.equal(app.run('mapping'), null);
  assert.equal(backups.length, 3);
  const restored = setup(true);
  enterPassword(restored);
  for (const {n, chosen, hash} of backups) {
    restored.el('mode' + n).onclick();
    for (const cell of chosen.reverse()) restored.draw(cell);
    await restored.run('mapJob');
    assert.equal(digest(restored.run('phraseText()')), hash);
  }
  restored.el('wipe').onclick();
});

test('NFKD, mixed Unicode scripts and a trailing space match the native implementation', async () => {
  const app = setup(true);
  const sample = 'Пример-Ё-é-① ';
  app.ctx.sample = sample;
  const key = await app.run('deriveMapKey(sample)');
  assert.equal(Buffer.from(key).toString('hex'), 'edbe212c5093711a8cefb7dca5691a505f6cfc70a1a605f1532caeb7fbc69528');
  checkNativeKey(sample, key);
});
