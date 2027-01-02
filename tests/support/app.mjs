// Test just this checkout with public inputs. node:vm is not a security sandbox.
// The mock DOM never reads browser storage or touches the real clipboard.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { webcrypto, createHash } from 'node:crypto';
import { Worker as Thread } from 'node:worker_threads';
import { assemble } from '../../scripts/assemble.mjs';

const file = readFileSync(new URL('../../dist/PatternSeed.html', import.meta.url));
assert.ok(assemble().equals(file), 'Stale or changed dist. Inspect the sources and run npm run build.');
const html = file.toString('utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const noop = () => {};
const digest = (bytes,fmt='hex') => createHash('sha256').update(bytes).digest(fmt);
assert.ok(html.includes("'sha256-"+digest(script,'base64')+"'"));

// Real worker_threads for Wasm tests. UI tests resolve their own promises
// so delays, cancellations and permission failures are deterministic.
class EmbeddedWorker {
  constructor(blob){ this.blob=blob; }
  async postMessage(payload, transfer){
    const data=structuredClone(payload,{transfer});
    const js=await this.blob.text();
    if(this.closed)return;
    const prefix="const {parentPort}=require('node:worker_threads'); globalThis.self={close(){},postMessage:(data,transfer=[])=>parentPort.postMessage(data,transfer)};\n";
    this.thread=new Thread(prefix+js+"\nparentPort.once('message', data=>self.onmessage({data}));",{eval:true});
    this.thread.on('message',data=>this.onmessage({data}));
    this.thread.on('error',err=>this.onerror(err));
    this.thread.postMessage(data,[data]);
  }
  terminate(){this.closed=true;if(this.thread)this.thread.terminate();}
}
function setup(live=false, canvasContext=null) {
  const elements = new Map(), jobs = [], exposures = [];
  const paint = new Proxy({}, {get: () => noop});
  function element() {
    return {
      value: '', textContent: '', innerHTML: '', style: {}, type: 'password',
      classList: {toggle: noop, contains: () => false},
      addEventListener(name, fn) { this[name] = fn; },
      setAttribute(name, val) { this[name] = val; },
      getAttribute: noop, children: [], append(...items) {this.children.push(...items);}, replaceChildren(...items) {this.children=items;}, focus: noop,
      select: noop, setSelectionRange: noop,
      getContext() { return canvasContext ? canvasContext(this) : paint; },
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
  const listeners = {};
  const addEventListener=(name,fn)=>(listeners[name]??=[]).push(fn);
  const fire=(name,event={})=>{for(const fn of listeners[name]||[]) fn(event);};
  const document = {addEventListener,body: element(), documentElement: element(), createElement: element,
    getElementById: el, querySelector: el, createTextNode: text => text, execCommand: () => false};
  const window = {addEventListener, matchMedia: () => ({matches: false, addEventListener: noop}),
    confirm: () => true};
  const navigator = {};
  const exports = [];
  el('randomDetails').hidden=true;
  el('randomWidth').value='8';el('randomHeight').value='8';
  const ticks=[];
  const ctx = createContext({document, window, navigator, TextEncoder, TextDecoder, jobs,
    setInterval:(fn,ms)=>ticks.push({fn,ms}), crypto:webcrypto, ArrayBuffer, Blob, Worker:EmbeddedWorker,
    URL: {createObjectURL: value => value instanceof Blob ? value : 'blob:local-test', revokeObjectURL: noop}, setTimeout: noop});
  const run = text => runInContext(text, ctx);
  run(script);
  if(!live)run('deriveMapKey = () => new Promise((resolve,reject) => jobs.push({resolve,reject}))');
  document.createElement = tag => {
    const node=element();
    if(tag==='canvas') node.toBlob = (callback,type) => {
      assert.equal(type,'image/png');
      callback({});
    };
    if(tag==='a') {
      node.click = () => exports.push(node.download);
      node.remove = noop;
    }
    return node;
  };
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
    run("mapPassword=$('password').value;mapping=shuffle(new Uint8Array(32)); selected=Array.from({length:11}, (_,i)=>i); render()");
    if (!run('hidden')) el('reveal').onclick();
    return run('phraseText()');
  }
  return {fire,listeners,ticks,ctx,el, grid, draw, ready, jobs, exports, run, completePattern, document, navigator, window, exposures,
          cells: () => Array.from(run('orderedSelected()'))};
}


export {setup,html,script,digest,noop};
