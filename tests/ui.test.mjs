// Run with node --test tests/ui.test.mjs. No packages, network, real clipboard
// or wallet data. Use a manually resolved worker to test timing deterministically.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const html = readFileSync(new URL('../PatternSeed.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const noop = () => {};

function setup() {
  const elements = new Map(), jobs = [], exposures = [];
  const paint = new Proxy({}, {get: () => noop});
  function element() {
    return {
      value: '', textContent: '', innerHTML: '', style: {}, type: 'password',
      classList: {toggle: noop, contains: () => false},
      addEventListener(name, fn) { this[name] = fn; },
      setAttribute(name, val) { this[name] = val; },
      getAttribute: noop, append: noop, replaceChildren: noop, focus: noop,
      select: noop, setSelectionRange: noop, getContext: () => paint,
      setPointerCapture: noop, hasPointerCapture: () => false,
      clientWidth: 1280, clientHeight: 640,
      getBoundingClientRect: () => ({left: 0, top: 0, width: 1280, height: 640})
    };
  }
  function el(id) {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  }
  const grid = el('grid');
  grid.parentElement = el('map');
  grid.parentElement.parentElement = el('viewport');
  const document = {body: element(), documentElement: element(), createElement: element,
    getElementById: el, querySelector: el, createTextNode: () => '', execCommand: () => false};
  const window = {addEventListener: noop, matchMedia: () => ({matches: false, addEventListener: noop}),
    confirm: () => true};
  const navigator = {};
  const ctx = createContext({document, window, navigator, TextEncoder, TextDecoder, jobs});
  const run = text => runInContext(text, ctx);
  run(script);
  run('deriveMapKey = () => new Promise((resolve,reject) => jobs.push({resolve,reject}))');
  el('password').value = 'public-test';
  // Record even transient writes, including ones cleared before an await.
  let value = '';
  Object.defineProperty(el('copyText'), 'value', {
    get: () => value, set(v) { if (v) exposures.push('text'); value = v; }
  });
  const point = i => ({isPrimary: true, pointerId: 1, pointerType: 'touch',
    clientX: 10 + (i % 64) * 20, clientY: 10 + Math.floor(i / 64) * 20, preventDefault: noop});
  function draw(from, to = from) {
    const done = grid.onpointerdown({...point(from), type:'pointerdown'});
    if (to !== from) grid.onpointermove({...point(to), type:'pointermove'});
    grid.onpointerup({...point(to), type:'pointerup'});
    grid.onclick({...point(to), type:'click'});
    return done;
  }
  async function ready() {
    const job = run('mapJob');
    jobs.at(-1).resolve(new Uint8Array(32));
    await job;
  }
  function completePattern() {
    run('mapping=shuffle(new Uint8Array(32)); selected=Array.from({length:11}, (_,i)=>i); render()');
    if (!run('hidden')) el('reveal').onclick();
    return run('phraseText()');
  }
  return {el, grid, draw, ready, jobs, run, completePattern, document, navigator, window, exposures,
          cells: () => Array.from(run('orderedSelected()'))};
}

test('two quick taps toggle the same cell off before and after the map is ready', async () => {
  const app = setup();
  const taps = [app.draw(15), app.draw(15)];
  assert.equal(app.jobs.length, 1);
  await app.ready();
  await Promise.all(taps);
  assert.deepEqual(app.cells(), []);
  app.draw(15); app.draw(15);
  assert.deepEqual(app.cells(), []);
});

test('overlapping strokes, keyboard and limits share the pending selection', async () => {
  const app = setup();
  app.draw(0, 5); app.draw(2, 4);
  assert.deepEqual(app.cells(), [0, 1, 5]);
  app.grid.onkeydown({key:'Enter', preventDefault:noop});
  assert.deepEqual(app.cells(), [0, 1, 4, 5]);
  app.draw(6, 25);
  assert.equal(app.el('copy').disabled, true);
  assert.equal(app.run('phraseText()'), null);
  await app.ready();
  assert.deepEqual(app.cells(), [0,1,4,5,6,7,8,9,10,11,12]);
  assert.equal(app.el('copy').disabled, false);
  assert.equal(app.jobs.length, 1);
});

for (const action of ['clear','wipe','mode18','password']) {
  test(action + ' invalidates pending strokes and late results', async () => {
    const app = setup();
    app.draw(10, 14);
    const pending = app.run('mapJob');
    if (action === 'password') app.el('password').input();
    else app.el(action).onclick();
    app.jobs[0].resolve(new Uint8Array(32));
    await pending;
    assert.equal(app.grid['aria-busy'], 'false');
    assert.deepEqual(app.cells(), []);
    assert.equal(app.run('mapping'), null);
    assert.equal(app.el('copy').disabled, true);
  });
}

test('worker failure clears pending cells and allows a new stroke', async () => {
  const app = setup();
  app.draw(2);
  app.jobs[0].reject(new Error('worker failed'));
  await app.run('mapJob');
  assert.deepEqual(app.cells(), []);
  assert.equal(app.grid['aria-busy'], 'false');
  app.draw(7);
  await app.ready();
  assert.deepEqual(app.cells(), [7]);
});

test('successful synchronous copy never reveals text or invokes a second writer', async () => {
  const app = setup(), expected = app.completePattern();
  const writes = [];
  app.document.oncopy = noop;
  app.document.execCommand = cmd => {
    if (cmd !== 'copy') return false;
    app.document.oncopy({preventDefault:noop,
      clipboardData:{setData:(type, text) => writes.push([type,text])}});
    return true;
  };
  app.navigator.clipboard = {writeText: async () => {writes.push('unexpected'); throw Error();}};
  await app.el('copy').onclick();
  assert.deepEqual(writes, [['text/plain', expected]]);
  assert.equal(app.document.oncopy, noop);
  assert.equal(app.el('copy').textContent, 'Phrase copied');
  assert.deepEqual(app.exposures, []);
});

test('async copy succeeds without filling the manual field', async () => {
  const app = setup(), expected = app.completePattern();
  const writes = [];
  app.navigator.clipboard = {writeText: async value => writes.push(value)};
  await app.el('copy').onclick();
  assert.deepEqual(writes, [expected]);
  assert.deepEqual(app.exposures, []);
  assert.equal(app.el('copyPanel').hidden, true);
});

test('denial requires explicit reveal AND selection, hiding clears manual text', async () => {
  const app = setup(), expected = app.completePattern();
  app.navigator.clipboard = {writeText: async () => {throw Error('denied');}};
  await app.el('copy').onclick();
  assert.equal(app.el('manualCopy').hidden, true);
  app.el('manualCopy').onclick();
  assert.deepEqual(app.exposures, []);
  assert.equal(app.el('copyPanel').hidden, true);
  app.el('langru').onclick();
  assert.match(app.el('copyStatus').textContent, /Показать слова/);
  app.el('reveal').onclick();
  assert.equal(app.el('manualCopy').hidden, false);
  assert.deepEqual(app.exposures, []);
  app.el('manualCopy').onclick();
  assert.equal(app.el('copyText').value, expected);
  app.el('reveal').onclick();
  assert.equal(app.el('copyPanel').hidden, true);
  assert.equal(app.el('copyText').value, '');
});

test('late clipboard errors cannot reopen a cleared session or a hidden phrase', async () => {
  for (const action of ['wipe','reveal','clear']) {
    const app = setup();
    app.completePattern();
    app.el('reveal').onclick();
    let fail;
    app.navigator.clipboard = {writeText: () => new Promise((_,reject) => {fail=reject;})};
    const pending = app.el('copy').onclick();
    app.el(action).onclick();
    fail(Error('denied'));
    await pending;
    assert.deepEqual(app.exposures, []);
    assert.equal(app.el('copyStatus').textContent, '');
    assert.equal(app.el('copyPanel').hidden, true);
  }
});
