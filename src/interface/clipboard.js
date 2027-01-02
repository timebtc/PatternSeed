function selectCopyText(text){
 if(hidden||!manualAvailable)return;
 $('copyText').value=text;$('copyPanel').hidden=false;
 $('copyText').focus({preventScroll:true});$('copyText').select();$('copyText').setSelectionRange(0,text.length);
}
function resetCopy({keepManual=false}={}){
 copyRevision++;
 $('copy').textContent=tr('Скопировать фразу');$('copyStatus').textContent='';
 $('copyPanel').hidden=true;$('copyText').value='';$('manualCopy').hidden=true;
 if(!keepManual)manualAvailable=false;
 if(manualAvailable)offerManualCopy();
}
function offerManualCopy(){
 manualAvailable=true;
 $('manualCopy').hidden=hidden;
 $('copyStatus').textContent=tr(hidden
  ?'Не удалось скопировать. Для ручного копирования нажмите «Показать слова».'
  :'Не удалось скопировать. Нажмите «Выделить фразу» для ручного копирования.');
}
function legacyCopy(text){
 // Keep the synchronous user gesture, without putting words in a visible
 // text field. A successful command alone does not confirm the event ran.
 if(typeof document.execCommand!=='function')return false;
 const previous=document.oncopy;
 let written=false;
 try{
  document.oncopy=event=>{
   event.preventDefault();
   if(!event.clipboardData)return;
   try{event.clipboardData.setData('text/plain',text);written=true;}
   catch{ /* The browser blocked this write. */ }
  };
  return document.execCommand('copy')&&written;
 }catch{return false;}
 finally{document.oncopy=previous;}
}
$('manualCopy').onclick=()=>{
 if(!verifyMapPassword()||hidden||!manualAvailable)return;
 const phrase=phraseText();if(!phrase)return;
 selectCopyText(phrase);
 $('copyStatus').textContent=tr('Фраза выделена. Скопируйте её сочетанием клавиш или через меню телефона.');
};
$('copy').onclick=async()=>{
 if(!verifyMapPassword()||$('copy').disabled)return;
 const phrase=phraseText();if(!phrase)return;
 if(!window.confirm(tr('Сид-фраза будет записана в системный буфер обмена. ОС и менеджеры буфера могут сохранить её историю или синхронизировать её с другими устройствами. PatternSeed не может удалить эти копии. Продолжить?')))return;
 if(!verifyMapPassword())return;
 resetCopy();
 const revision=copyRevision;
 $('copy').disabled=true;$('copy').textContent=tr('Копирование…');
 let copied=legacyCopy(phrase);
 if(!copied){
  try{
   if(typeof navigator.clipboard?.writeText==='function'){
    await navigator.clipboard.writeText(phrase);copied=true;
   }
  }catch{ /* Offer manual copying only after an explicit reveal. */ }
 }
 // The user may have hidden the words, changed the pattern or cleared
 // the session while waiting for permission. Leave that newer UI alone.
 if(!verifyMapPassword()||revision!==copyRevision)return;
 $('copy').disabled=false;
 $('copy').textContent=tr(copied?'Фраза скопирована':'Скопировать фразу');
 if(!copied)offerManualCopy();
};

