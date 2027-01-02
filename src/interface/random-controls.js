function randomDimensions(){
 const w=Number($('randomWidth').value),h=Number($('randomHeight').value);
 return Number.isInteger(w)&&w>=1&&w<=64&&Number.isInteger(h)&&h>=1&&h<=32?{w,h}:null;
}
function updateRandomControls(){
 const region=$('randomStrength'),size=randomDimensions(),k=count-1;
 const valid=size!==null&&size.w*size.h>=k;
 $('generateRandom').disabled=!valid;
 if(!valid){
  region.hidden=false;
  region.classList.toggle('warning',true);
  region.textContent=tr(size?'В области недостаточно ячеек для выбранной длины фразы.':'Укажите целые размеры от 1 до 64 по ширине и от 1 до 32 по высоте.');
  return;
 }
 const compact=size.w*size.h<64;
 region.classList.toggle('warning',compact);
 region.textContent=compact?tr("Область меньше 8 × 8 (64 ячеек). Это снижает случайность рисунка. Используйте независимый криптографически случайный мастер-пароль."):'';
 region.hidden=!compact;
}
// Only changes to the pattern invalidate an export within the same map.
let patternRevision=0;
function patternChanged(){
 patternRevision++;
 render();
}
function setRandomOpen(open){
 $('randomDetails').hidden=!open;
 $('randomToggle').setAttribute('aria-expanded',String(open));
}
$('randomToggle').onclick=()=>setRandomOpen($('randomDetails').hidden);
$('randomWidth').addEventListener('input',updateRandomControls);
$('randomHeight').addEventListener('input',updateRandomControls);
$('randomWidth').addEventListener('change',updateRandomControls);
$('randomHeight').addEventListener('change',updateRandomControls);
$('generateRandom').onclick=()=>{
 if(!verifyMapPassword())return;
 const size=randomDimensions(),k=count-1;
 if(!size||size.w*size.h<k){updateRandomControls();return;}
 if(!$('password').value){ensureMap();return;}
 if(!verifyMapPassword())return;
 let next;
 try{next=randomPattern(size.w,size.h,k);}
 catch{$('notice').textContent=tr('Не удалось получить криптографическую случайность. Рисунок не изменён.');return;}
 if(!ensureMap()){next.fill(0);return;}
 stroke=null;suppressClick=false;
 selected.fill(0);selected=next;
 patternChanged();
};
