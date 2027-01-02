import {setup,html} from './support/app.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
test('Russian source and English dictionary have matching names and input controls',()=>{
 const a=setup();
 for (const [ru,en] of [['Мастер-пароль','Master password'],['Введите мастер-пароль','Enter a master password'],['Показать мастер-пароль','Show master password'],['Скрыть мастер-пароль','Hide master password']]){
  assert.ok(html.includes(ru));
  assert.equal(a.run('tr('+JSON.stringify(ru)+')'),en);
 }
 assert.match(html,/<label for="password">Мастер-пароль<\/label>/);
 assert.match(html,/placeholder="Введите мастер-пароль"/);
 assert.match(html,/aria-label="Показать мастер-пароль"/);
 const en=a.run("descriptionTranslations.map(entry=>entry.en).join(' ')");
 assert.ok(en.includes('Master password: <code>test-password</code>'));
 assert.ok(en.includes('Enter a master password'));
 assert.ok(en.includes('password managers'));
 assert.ok(!/(?<!master )(?<!-)\bpasswords?\b(?! managers?\b| = UTF-8)/i.test(en));
});
test('both languages, master password visibility, warnings, empty field and reset',()=>{
 const a=setup(),pwd=a.el('password'),show=a.el('show');
 assert.equal(show['aria-label'],'Show master password');
 show.onclick();assert.equal(show['aria-label'],'Hide master password');
 a.el('langru').onclick();assert.equal(show['aria-label'],'Скрыть мастер-пароль');
 show.onclick();assert.equal(show['aria-label'],'Показать мастер-пароль');
 pwd.value='abc';pwd.input();
 assert.match(a.el('passwordWarning').textContent,/Слабый мастер-пароль.*исходный мастер-пароль/);
 pwd.value='';pwd.input();a.draw(0);
 assert.equal(a.el('notice').textContent,'Введите мастер-пароль над картой.');
 a.el('langen').onclick();
 assert.equal(a.el('notice').textContent,'Enter a master password above the grid.');
 a.el('randomWidth').value='7';a.el('randomWidth').input();
 assert.match(a.el('randomStrength').textContent,/random master password/);
 a.el('langru').onclick();assert.match(a.el('randomStrength').textContent,/случайный мастер-пароль/);
 a.el('wipe').onclick();assert.equal(show['aria-label'],'Показать мастер-пароль');
});
test('password change notice switches languages both ways',async()=>{
 const a=setup();a.draw(1);await a.ready();
 a.el('langru').onclick();
 a.el('password').value='another-public-test';a.el('password').change();
 assert.equal(a.el('notice').textContent,'Мастер-пароль изменился. Карта и рисунок сброшены.');
 a.el('langen').onclick();
 assert.equal(a.el('notice').textContent,'Master password changed. The map and pattern were reset.');
 a.el('langru').onclick();assert.match(a.el('notice').textContent,/^Мастер-пароль изменился/);
});
