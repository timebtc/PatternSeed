function draw(){ctx.drawImage(base,0,0);orderedSelected().forEach(i=>{const x=i%64*SIZE,y=Math.floor(i/64)*SIZE;ctx.fillStyle='#245bd8';ctx.fillRect(x+1,y+1,SIZE-1,SIZE-1);});ctx.strokeStyle='#c04b4b';ctx.lineWidth=Math.max(3,1536/(canvas.clientWidth||1536));for(const [x,y,w,h] of frameRects())ctx.strokeRect(x,y,w,h);if(document.activeElement===canvas){ctx.strokeStyle='#17291c';ctx.lineWidth=2;ctx.strokeRect(focusIndex%64*SIZE+2,Math.floor(focusIndex/64)*SIZE+2,20,20);}}
let copyRevision=0,manualAvailable=false;
function render({visibilityOnly=false}={}){
 if(!verifyMapPassword())return;
 // A reveal applies only to the current selection, never to a new phrase.
 if(!visibilityOnly)hidden=true;
 resetCopy({keepManual:visibilityOnly});
 draw();
 const indices=mapping?orderedSelected().map(i=>mapping[i]):[];
 let result=indices,valid=false;
 if(indices.length===count-1){result=complete(indices,count);valid=validate(result);}
 $('words').replaceChildren();
 for(let i=0;i<count;i++){
  const item=document.createElement('div');
  item.className='word'+(i===count-1?' auto':'');
  const number=document.createElement('em');
  number.setAttribute('data-number',String(i+1).padStart(2,'0'));
  number.setAttribute('aria-hidden','true');
  item.append(number,document.createTextNode(result[i]===undefined?'—':hidden?'••••':WORDS[result[i]]));
  $('words').append(item);
 }
 $('progress').textContent=tr('{selected} из {total} ячеек',{selected:selected.length,total:count-1});
 $('progress').classList.toggle('complete',valid);
 updateRandomControls();
 $('clear').disabled=!selected.length;
 $('downloadMap').disabled=!valid;
 $('copy').disabled=!valid;
 $('reveal').disabled=!indices.length;
 $('reveal').textContent=hidden?tr('Показать слова'):tr('Скрыть слова');
}
