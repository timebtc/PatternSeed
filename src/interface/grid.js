const $=id=>document.getElementById(id);let mapping=null,selected=[],count=12,hidden=true,focusIndex=0;
// The current map or pending derivation belongs to one exact password value.
// Session-only, never persisted; discarded with the map.
let mapPassword=null;
const canvas=$('grid'),ctx=canvas.getContext('2d'),SIZE=24;
const base=document.createElement('canvas');base.width=1536;base.height=768;const bg=base.getContext('2d');
// Coordinate grid: visual guides only, without changing any cell indices.
bg.fillStyle='#ffffff';bg.fillRect(0,0,1536,768);
bg.strokeStyle='#e0e5ed';bg.lineWidth=2;bg.beginPath();
for(let x=0;x<=1536;x+=SIZE){bg.moveTo(x,0);bg.lineTo(x,768);}
for(let y=0;y<=768;y+=SIZE){bg.moveTo(0,y);bg.lineTo(1536,y);}
bg.stroke();
bg.strokeStyle='#a5b3c5';bg.lineWidth=2;bg.beginPath();
for(let x=0;x<=1536;x+=8*SIZE){bg.moveTo(x,0);bg.lineTo(x,768);}
for(let y=0;y<=768;y+=4*SIZE){bg.moveTo(0,y);bg.lineTo(1536,y);}
bg.stroke();
function frameRects(){return [0,12,24].map(inset=>inset===0?[1,1,1534,766]:[inset*SIZE,inset/2*SIZE,(64-inset*2)*SIZE,(32-inset)*SIZE]);}

