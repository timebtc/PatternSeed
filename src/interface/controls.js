$('form').addEventListener('submit',e=>{e.preventDefault();if(!verifyMapPassword())return;if(!mapping)ensureMap();});

$('password').addEventListener('change',()=>{verifyMapPassword();updatePasswordWarning();});
$('password').addEventListener('blur',verifyMapPassword);
window.addEventListener('focus',verifyMapPassword);
window.addEventListener('pageshow',verifyMapPassword);
// While a map exists, detect silent autofill even without an input/change event.
// A direct comparison precedes every sensitive operation regardless of timer throttling.
setInterval(verifyMapPassword,250);
$('password').addEventListener('input',()=>{$('notice').textContent='';invalidate();});
$('show').onclick=()=>{if(!verifyMapPassword())return;const shown=$('password').type==='password';$('password').type=shown?'text':'password';$('show').setAttribute('aria-label',shown?tr('Скрыть мастер-пароль'):tr('Показать мастер-пароль'));$('show').setAttribute('aria-pressed',String(shown));};
for(const n of [12,18,24])$('mode'+n).onclick=()=>{verifyMapPassword();if(count===n)return;cancelDerivation();if(!mapping)mapPassword=null;canvas.setAttribute('aria-busy','false');stroke=null;count=n;selected=[];for(const m of [12,18,24]){$('mode'+m).classList.toggle('active',m===n);$('mode'+m).setAttribute('aria-pressed',String(m===n));}$('modeHint').textContent=tr('{total} точек + 1 автоматическое слово',{total:n-1});$('notice').textContent='';render();};
$('clear').onclick=()=>{
 verifyMapPassword();cancelDerivation();if(!mapping)mapPassword=null;canvas.setAttribute('aria-busy','false');
 stroke=null;selected.fill(0);selected=[];$('notice').textContent='';render();
 setRandomOpen(false);
};
$('reveal').onclick=()=>{
 if(!verifyMapPassword()||$('reveal').disabled)return;
 hidden=!hidden;
 render({visibilityOnly:true});
};

