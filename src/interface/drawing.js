// The selection only needs coordinates. Apply every edit in event order,
// even before the worker can supply the words for the selected cells.
function choose(i){
 if(!ensureMap())return;
 const at=selected.indexOf(i);
 if(at>=0)selected.splice(at,1);
 else if(selected.length<count-1)selected.push(i);
 else{$('notice').textContent=tr('Паттерн завершён. Уберите точку, чтобы выбрать другую.');return;}
 patternChanged();
}
function cellAt(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return -1;const x=Math.floor((e.clientX-r.left)/r.width*64),y=Math.floor((e.clientY-r.top)/r.height*32);return x>=0&&x<64&&y>=0&&y<32?y*64+x:-1;}
let stroke=null,suppressClick=false;
// Integer line traversal fills cells skipped between pointer events.
function lineCells(from,to){let x=from%64,y=Math.floor(from/64);const tx=to%64,ty=Math.floor(to/64),dx=Math.abs(tx-x),dy=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1;let error=dx+dy;const out=[];for(;;){out.push(y*64+x);if(x===tx&&y===ty)break;const e=2*error;if(e>=dy){error+=dy;x+=sx;}if(e<=dx){error+=dx;y+=sy;}}return out;}
function paintTo(i){
 if(!verifyMapPassword()||!stroke||i<0)return;
 const path=stroke.last===null?[i]:lineCells(stroke.last,i);
 let changed=false;
 for(const cell of path){
  if(stroke.visited.has(cell))continue;
  stroke.visited.add(cell);
  const at=selected.indexOf(cell);
  if(stroke.erase){
   if(at>=0){selected.splice(at,1);changed=true;}
  }else if(at<0){
   if(selected.length<count-1){selected.push(cell);changed=true;}
   else $('notice').textContent=tr('Достигнут лимит {total} ячеек. Начните движение с синей ячейки, чтобы стирать.',{total:count-1});
  }
 }
 stroke.last=i;focusIndex=i;
 if(changed)patternChanged();
}
canvas.onpointerdown=e=>{
 if(e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;
 const i=cellAt(e);if(i<0)return;
 e.preventDefault();suppressClick=true;
 if(!ensureMap())return;
 canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
 stroke={id:e.pointerId,last:null,erase:selected.includes(i),visited:new Set()};
 paintTo(i);
};
canvas.onpointermove=e=>{const i=cellAt(e);if(stroke){if(e.pointerId!==stroke.id)return;e.preventDefault();if(i<0){stroke.last=null;return;}paintTo(i);}};
function endStroke(e){if(!stroke||e.pointerId!==stroke.id)return;if(e.type==='pointerup'){const i=cellAt(e);if(i>=0)paintTo(i);}const id=stroke.id;stroke=null;if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}
canvas.onpointerup=endStroke;canvas.onpointercancel=endStroke;canvas.onlostpointercapture=e=>{if(stroke&&e.pointerId===stroke.id)stroke=null;};
canvas.onclick=e=>{if(suppressClick){suppressClick=false;return;}const i=cellAt(e);if(i>=0){focusIndex=i;choose(i);}};
canvas.onfocus=draw;canvas.onblur=draw;
canvas.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(focusIndex);return;}const delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:64,ArrowUp:-64}[e.key];if(delta!==undefined){e.preventDefault();focusIndex=Math.max(0,Math.min(2047,focusIndex+delta));draw();}};
