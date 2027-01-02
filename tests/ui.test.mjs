import { setup, html, noop } from './support/app.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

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

test('warning appears on input, switches with the language and is reset', () => {
 const app=setup(), pwd=app.el('password'), alert=app.el('passwordWarning');
 assert.equal(alert.textContent,'');
 pwd.value='abc123';pwd.input();
 assert.match(alert.textContent,/Weak master password.*12/);
 assert.equal(alert.textContent.includes(pwd.value),false);
 app.el('langru').onclick();
 assert.match(alert.textContent,/Слабый мастер-пароль.*12.*исходный/);
 app.el('wipe').onclick();
 assert.equal(alert.textContent,'');
 assert.equal(pwd.value,'');
 assert.equal(app.jobs.length,0);
});

test('weak passwords, including long and non-Latin ones, trigger an advisory', () => {
 const {el}=setup();
 for (const text of ['12345',' '.repeat(24),'1234567890123456','9876543210987654','abcd'.repeat(8),'ABCabcABCabcABCabc','Password12345678!','PatternSeed2026!','P@ssw0rd12345678','пароль123456789012','йцукенгшщзхъфывапролджэ','asdfghjklzxcvbnm','🐨'.repeat(17),'ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴ','12345'+'\u200b'.repeat(15)]) {
  el('password').value=text;el('password').input();
  assert.match(el('passwordWarning').textContent,/Weak master password/);
  assert.equal(el('password').value,text);
 }
});

test('12 code points, empty field and nontrivial inputs do not show false assurance', () => {
 const {el}=setup();
 for(const [text,shows] of [['',false],['N7xfU6ySe52',true],['N7xfU6ySe52?',false],['N7xfU6ySe5🐱',true],['N7xfU6ySe52🐱',false],['зонтик карамель обложка вокзал мел',false],['mint meadow piano cider purple',false]]){
  el('password').value=text;el('password').input();
  assert.equal(!!el('passwordWarning').textContent,shows,text);
 }
});

test('warning never blocks recovery, edits whitespace or invalidates a finished pattern on language switch',async()=>{
 const app=setup(),pwd=app.el('password');
 pwd.value=' ñ ';pwd.input();
 assert.equal(pwd.value,' ñ ');
 app.draw(0,10); await app.ready();
 const before=app.run('phraseText()');
 assert.equal(before.split(' ').length,12);
 assert.equal(app.el('copy').disabled,false);
 app.el('langru').onclick();
 assert.equal(app.run('phraseText()'),before);
 assert.match(app.el('passwordWarning').textContent,/Слабый мастер-пароль/);
 app.el('clear').onclick();
 assert.notEqual(app.el('passwordWarning').textContent,'');
 pwd.value='';pwd.input();
 assert.equal(app.el('passwordWarning').textContent,'');
});

test('change and direct form submission refresh the advisory', async()=>{
 const app=setup(),pwd=app.el('password');
 pwd.value='password';pwd.change();
 assert.notEqual(app.el('passwordWarning').textContent,'');
 pwd.value='monarch saffron island daylight nickel';
 app.el('form').submit({preventDefault:noop});
 assert.equal(app.el('passwordWarning').textContent,'');
 await app.ready();
});

function wordLabels(app) {
  return app.el('words').children.map(row=>row.children[1]);
}
for(const size of [12,18,24]){
 test('masks partial and complete '+size+'-word lists until explicitly revealed',async()=>{
  const app=setup();
  app.el('mode'+size).onclick();
  const button=app.el('reveal');
  assert.equal(button.textContent,'Show words');
  assert.equal(button.disabled,true);
  app.draw(0);
  await app.ready();
  assert.equal(wordLabels(app)[0],'••••');
  app.draw(1,size-2);
  const masked=Array(size).fill('••••');
  assert.deepEqual(wordLabels(app),masked);
  assert.ok(app.el('words').children.every(item=>item.className==='word'));
  assert.equal(button.disabled,false);
  const phrase=app.run('phraseText()');
  app.el('langru').onclick();
  assert.equal(button.textContent,'Показать слова');
  button.onclick();
  assert.equal(wordLabels(app).join(' '),phrase);
  assert.ok(app.el('words').children.every(item=>item.className==='word'));
  assert.equal(button.textContent,'Скрыть слова');
  button.onclick();
  assert.deepEqual(wordLabels(app),masked);
  assert.equal(app.run('phraseText()'),phrase);
  assert.equal(app.el('copyText').value,'');
 });
}
test('reset, wipe and all changes to the phrase revoke a prior reveal',()=>{
 for(const action of ['wipe','clear','password','mode18','draw']){
  const app=setup();
  app.completePattern();
  app.el('reveal').onclick();
  assert.equal(app.run('hidden'),false);
  if(action==='password')app.el('password').input();
  else if(action==='draw')app.draw(5);
  else app.el(action).onclick();
  assert.equal(app.run('hidden'),true,action);
  assert.ok(wordLabels(app).every(word=>word==='••••'||word==='—'));
  assert.equal(app.el('reveal').textContent,'Show words');
 }
});

for (const size of [12,18,24]) {
  test('only a complete '+size+'-word pattern enables PNG, without confirmation', async()=>{
    const app=setup(),button=app.el('downloadMap'),prompts=[];
    app.window.confirm=msg=>{prompts.push(msg);return true;};
    app.el('mode'+size).onclick();
    function checkDisabled(){
      assert.equal(button.disabled,true);
      button.onclick();
      assert.equal(prompts.length,0);
    }
    checkDisabled();
    app.draw(0);checkDisabled();
    await app.ready();checkDisabled();
    for(let i=1;i<size-2;i++){
      app.draw(i);checkDisabled();
    }
    app.el('langru').onclick();checkDisabled();
    assert.equal(app.cells().length,size-2);
    assert.deepEqual(app.exports,[]);
    app.draw(size-2);
    assert.equal(button.disabled,false);
    button.onclick();
    assert.deepEqual(app.exports,['PatternSeed-map.png']);
    app.draw(0);checkDisabled();
    assert.equal(app.exports.length,1);
    app.draw(0);assert.equal(button.disabled,false);
    button.onclick();
    assert.equal(app.exports.length,2);
    assert.equal(prompts.length,0);
    app.el('clear').onclick();checkDisabled();
    assert.equal(app.exports.length,2);
    assert.deepEqual(app.exposures,[]);
  });
  test('direct call cannot export a partial '+size+'-word pattern',async()=>{
    const app=setup(),button=app.el('downloadMap');
    app.window.confirm=()=>assert.fail('Unnecessary confirmation');
    app.el('mode'+size).onclick();
    app.draw(0,size-3);await app.ready();
    button.disabled=false;
    button.onclick();
    assert.deepEqual(app.exports,[]);
  });
  test('random '+size+'-word pattern waits for map and disables on deletion',async()=>{
    const app=setup(),button=app.el('downloadMap');
    app.window.confirm=()=>assert.fail('Unnecessary confirmation');
    app.el('mode'+size).onclick();app.el('generateRandom').onclick();
    assert.equal(button.disabled,true);
    button.onclick();assert.deepEqual(app.exports,[]);
    await app.ready();assert.equal(button.disabled,false);
    button.onclick();assert.equal(app.exports.length,1);
    app.draw(app.cells()[0]);assert.equal(button.disabled,true);
    button.onclick();assert.equal(app.exports.length,1);
    app.el('generateRandom').onclick();assert.equal(button.disabled,false);
    app.el('mode'+(size===12?18:12)).onclick();assert.equal(button.disabled,true);
    button.onclick();assert.equal(app.exports.length,1);
  });
}

test('repeated copy attempts during permission prompt trigger just one write and no text exposure',async()=>{
  const app=setup();
  app.completePattern();
  let reject,requests=0;
  app.navigator.clipboard={writeText:()=>new Promise((_,no)=>{reject=no;requests++;})};
  const first=app.el('copy').onclick();
  await app.el('copy').onclick();
  assert.equal(requests,1);
  reject(new Error('permission denied'));
  await first;
  assert.ok(app.el('copyPanel').hidden);
  assert.equal(app.el('copyText').value,'');
  assert.deepEqual(app.exposures,[]);
  assert.equal(app.run('hidden'),true);
});

test('repeated taps toggle consistently on either side of worker completion',async()=>{
  const app=setup();
  app.draw(11);
  await app.ready();
  app.draw(11);
  assert.deepEqual(app.cells(),[]);
  app.draw(9);app.draw(9);app.draw(9);
  assert.deepEqual(app.cells(),[9]);
  app.el('password').input();
  app.draw(9);app.draw(9);app.draw(9);
  await app.ready();
  assert.deepEqual(app.cells(),[9]);
});

test('PatternSeed is the only supported format and has no format selector',()=>{
 assert.doesNotMatch(html,/pixelwallet|pixel64|pixel128|mapFormat|formatHint/i);
});
