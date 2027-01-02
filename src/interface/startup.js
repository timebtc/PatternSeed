// Best-effort cleanup; browser/OS memory erasure cannot be guaranteed.
window.addEventListener('pagehide',()=>{$('wipe').onclick();});
window.addEventListener('pageshow',event=>{if(event.persisted)$('wipe').onclick();});
$('langru').onclick=()=>setLanguage('ru');
$('langen').onclick=()=>setLanguage('en');
setLanguage('en');
$('startupStatus').hidden=true;

