import {setup,noop} from './support/app.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const key=(a,key)=>a.grid.onkeydown({key,preventDefault:noop});
async function withExport(n=12,selected=n-1){
 const a=setup(),pending=[],make=a.document.createElement;
 a.el('mode'+n).onclick();
 a.draw(0,selected-1);
 await a.ready();
 a.document.createElement=tag=>{
  const e=make(tag);
  if(tag==='canvas')e.toBlob=(fn,type)=>{assert.equal(type,'image/png');pending.push(fn);};
  return e;
 };
 const save=()=>a.el('downloadMap').onclick();
 save();assert.equal(pending.length,1);
 return {a,save,pending};
}
for(const size of [12,18,24]){
 test('cancel old and preserve new export after manual replacement '+size,async()=>{
  const {a,pending,save}=await withExport(size);
  a.draw(2);a.draw(57);
  save();
  assert.equal(pending.length,2);
  pending[1]({});pending[0]({});
  assert.equal(a.exports.length,1);
 });
 test('removing cells while encoding cancels the completed export '+size,async()=>{
  const {a,pending}=await withExport(size);
  a.draw(3,6);assert.equal(a.el('downloadMap').disabled,true);pending[0]({});
  assert.deepEqual(a.exports,[]);
 });
}
for(const [name,edit] of [
 ['erase with touch',a=>a.draw(0,5)],
 ['mouse drag',a=>{const e={pointerId:8,button:0,pointerType:'mouse',isPrimary:true,clientX:10,clientY:10,preventDefault:noop};a.grid.onpointerdown({...e,type:'pointerdown'});a.grid.onpointerup({...e,type:'pointerup',clientX:90});}],
 ['click without pointer',a=>a.grid.onclick({clientX:10,clientY:10})],
 ['keyboard Enter',a=>key(a,'Enter')],
 ['keyboard space',a=>key(a,' ')],
 ['undo by retapping',a=>{a.draw(5);a.draw(5)}],
 ['reset',a=>a.el('clear').onclick()],
 ['session wipe',a=>a.el('wipe').onclick()],
 ['regenerate',a=>a.el('generateRandom').onclick()],
 ['password edit',a=>a.el('password').input()],
 ['word count',a=>a.el('mode24').onclick()]
])test('pending PNG canceled on '+name,async()=>{
 const {a,pending}=await withExport();
 edit(a);pending[0]({});
 assert.deepEqual(a.exports,[]);
});
test('ignore errors from an obsolete export',async()=>{
 const {a,pending}=await withExport();a.draw(1);a.el('notice').textContent='keep';pending[0](null);
 assert.equal(a.el('notice').textContent,'keep');
});
test('non-edit operations preserve downloads',async()=>{
 const {a,pending}=await withExport();
 key(a,'ArrowRight');a.el('reveal').onclick();a.el('reveal').onclick();
 a.el('langru').onclick();a.el('zoomIn').onclick();a.el('fitMap').onclick();
 a.el('randomToggle').onclick();a.fire('resize');
 pending[0]({});assert.deepEqual(a.exports,['PatternSeed-map.png']);
});
test('rejected edit over the selection limit keeps a pending PNG',async()=>{
 const {a,pending}=await withExport();a.draw(48);pending[0]({});
 assert.equal(a.exports.length,1);
});
for(const reset of ['wipe','pagehide','pageshow']){
 test('new session starts at the top left after '+reset,async()=>{
  const a=setup();a.draw(31);await a.ready();key(a,'ArrowDown');
  assert.equal(a.run('focusIndex'),95);
  if(reset==='wipe')a.el('wipe').onclick();else a.fire(reset,{persisted:true});
  assert.equal(a.run('focusIndex'),0);
  assert.deepEqual(a.cells(),[]);
  a.el('password').value='public-test-new';a.el('password').input();
  key(a,'Enter');await a.ready();
  assert.deepEqual(a.cells(),[0]);
 });
}
test('reset between gestures on mobile starts at first cell',async()=>{
 const a=setup();a.run('mobileMedia.matches=true;applyResponsiveLayout()');
 a.el('drawMode').onclick();a.draw(100);await a.ready();
 a.el('wipe').onclick();a.el('drawMode').onclick();
 a.el('password').value='test-only';a.el('password').input();key(a,' ');await a.ready();
 assert.deepEqual(a.cells(),[0]);
});

test('same 11 cells downloadable for 12 words but blocked for 18 and 24',async()=>{
  const a=setup();
  a.window.confirm=()=>assert.fail('Unnecessary confirmation');
  a.draw(0,10);await a.ready();
  a.el('downloadMap').onclick();
  for(const size of [18,24]){
    a.el('mode'+size).onclick();
    a.draw(0,10);
    assert.equal(a.el('downloadMap').disabled,true);
    a.el('downloadMap').onclick();
  }
  assert.deepEqual(a.exports,['PatternSeed-map.png']);
});
