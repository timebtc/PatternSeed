let language='ru';
const UI_EN=__LABELS_EN__;
UI_EN['Не удалось скопировать. Для ручного копирования нажмите «Показать слова».']='Copy failed. Choose “Show words” to copy manually.';
UI_EN['Не удалось скопировать. Нажмите «Выделить фразу» для ручного копирования.']='Copy failed. Choose “Select phrase” to copy manually.';
UI_EN['Слабый мастер-пароль. Для нового кошелька используйте не менее 12 символов.']='Weak master password. For a new wallet, use at least 12 characters.';
UI_EN['Слабый мастер-пароль. Для нового кошелька избегайте повторов и простых последовательностей.']='Weak master password. For a new wallet, avoid repetition and simple sequences.';
UI_EN['Слабый мастер-пароль. Для нового кошелька выберите менее предсказуемый мастер-пароль.']='Weak master password. For a new wallet, choose a less predictable master password.';
UI_EN['При восстановлении введите исходный мастер-пароль.']='For recovery, enter the original master password.';
UI_EN['Мастер-пароль изменился. Карта и рисунок сброшены.']='Master password changed. The map and pattern were reset.';
const UI_RU=Object.fromEntries(Object.entries(UI_EN).map(([ru,en])=>[en,ru]));
function tr(text,values={}){let result=language==='en'?(UI_EN[text]||text):text;for(const [key,value] of Object.entries(values))result=result.replaceAll('{'+key+'}',String(value));return result;}
const localizedText=[],localizedAttributes=[];
function captureTranslations(node){
 if(node.nodeType===3){const raw=node.nodeValue,key=raw.trim();if(UI_EN[key])localizedText.push({node,ru:raw,en:raw.replace(key,UI_EN[key])});return;}
 if(node.nodeType!==1||['SCRIPT','STYLE','TEMPLATE'].includes(node.tagName)||node.classList.contains('guide-content')||node.classList.contains('spec-body'))return;
 for(const name of ['aria-label','title','placeholder']){const ru=node.getAttribute(name);if(UI_EN[ru])localizedAttributes.push({node,name,ru,en:UI_EN[ru]});}
 for(const child of node.childNodes)captureTranslations(child);
}
captureTranslations(document.body);
const descriptionTranslations=[['.guide-content',__GUIDE_EN__],['.spec-body',__SPEC_EN__]].map(([selector,en])=>{const node=document.querySelector(selector);return {node,ru:node.innerHTML,en};});
function translateStatus(text,next){
 const key=next==='en'?text:(UI_RU[text]||text);
 if(next==='en'){
  if(UI_EN[text])return UI_EN[text];
  const limit=text.match(/^Достигнут лимит (\d+) ячеек\. Начните движение с синей ячейки, чтобы стирать\.$/);
  if(limit)return tr('Достигнут лимит {total} ячеек. Начните движение с синей ячейки, чтобы стирать.',{total:limit[1]});
 }else{
  const limit=text.match(/^Limit of (\d+) cells reached\. Start on a blue cell to erase\.$/);
  if(limit)return 'Достигнут лимит '+limit[1]+' ячеек. Начните движение с синей ячейки, чтобы стирать.';
 }
 return key;
}
function setLanguage(next){
 if(!['ru','en'].includes(next)||next===language)return;
 language=next;document.documentElement.lang=next;
 updatePasswordWarning();
 for(const item of localizedText)if(item.node.isConnected)item.node.nodeValue=item[next];
 for(const item of localizedAttributes)item.node.setAttribute(item.name,item[next]);
 for(const item of descriptionTranslations)item.node.innerHTML=item[next];
 for(const id of ['notice','copyStatus','copy']){const node=document.getElementById(id);node.textContent=translateStatus(node.textContent,next);}
 document.getElementById('progress').textContent=tr('{selected} из {total} ячеек',{selected:selected.length,total:count-1});
 document.getElementById('modeHint').textContent=tr('{total} точек + 1 автоматическое слово',{total:count-1});
 updateRandomControls();
 document.getElementById('reveal').textContent=tr(hidden?'Показать слова':'Скрыть слова');
 document.getElementById('show').setAttribute('aria-label',tr(document.getElementById('password').type==='password'?'Показать мастер-пароль':'Скрыть мастер-пароль'));
 document.getElementById('mobileHint').textContent=tr(moveMode?'Перетаскивайте карту. Выбранные ячейки не меняются.':'Ведите пальцем для рисования. Начните на синей ячейке, чтобы стирать.');
 for(const code of ['ru','en'])document.getElementById('lang'+code).setAttribute('aria-pressed',String(code===next));
}
