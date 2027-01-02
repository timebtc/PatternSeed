function invalidate(){updatePasswordWarning();mapPassword=null;cancelDerivation();canvas.setAttribute('aria-busy','false');stroke=null;suppressClick=false;if(mapping)mapping.fill(0);selected.fill(0);mapping=null;selected=[];render();}
// Autofill or a programmatic edit may not emit input. Reject an outdated map
// before displaying or using it, and cancel any stale in-flight computation.
function verifyMapPassword(){
 if(mapPassword===null?(!mapping&&!mapJob):mapPassword===$('password').value)return true;
 invalidate();
 $('notice').textContent=tr('Мастер-пароль изменился. Карта и рисунок сброшены.');
 return false;
}
function ensureMap(){
 if(!verifyMapPassword())return false;
 if(mapping){$('notice').textContent='';return true;}
 if(mapJob){$('notice').textContent=tr('Расчёт карты…');return true;}
 updatePasswordWarning();
 if(!$('password').value){$('notice').textContent=tr('Введите мастер-пароль над картой.');$('password').focus();return false;}
 mapPassword=$('password').value;
 const epoch=mapEpoch;$('notice').textContent=tr('Расчёт карты…');canvas.setAttribute('aria-busy','true');
 mapJob=(async()=>{
  let key;
  try{
   key=await deriveMapKey(mapPassword);
   if(!key||epoch!==mapEpoch||!verifyMapPassword())return;
   mapping=shuffle(key);
   $('notice').textContent='';
   render();
  }catch{
   if(epoch!==mapEpoch||!verifyMapPassword())return;
   invalidate();
   $('notice').textContent=tr('Не удалось рассчитать Argon2id. Нужны WebAssembly и 128 МиБ рабочей памяти Argon2id и дополнительная память для браузера. Попробуйте другой браузер.');
  }finally{
   if(key)key.fill(0);
   if(epoch===mapEpoch){mapJob=null;canvas.setAttribute('aria-busy','false');}
  }
 })();
 return true;
}
