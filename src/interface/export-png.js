function canExportMap(){
 return verifyMapPassword() && !!mapping && selected.length===count-1 && !$('downloadMap').disabled;
}
$('downloadMap').onclick=()=>{
 if(!canExportMap())return;
 const exportEpoch=mapEpoch,exportRevision=patternRevision;
 const output=document.createElement('canvas');output.width=1536;output.height=768;
 const pen=output.getContext('2d');pen.drawImage(base,0,0);
 orderedSelected().forEach(i=>{pen.fillStyle='#245bd8';pen.fillRect(i%64*SIZE+1,Math.floor(i/64)*SIZE+1,SIZE-1,SIZE-1);});
 pen.strokeStyle='#c04b4b';pen.lineWidth=3;
 for(const [x,y,w,h] of frameRects())pen.strokeRect(x,y,w,h);
 output.toBlob(blob=>{
  if(exportEpoch!==mapEpoch||exportRevision!==patternRevision||!canExportMap())return;
  if(!blob){$('notice').textContent=tr('Не удалось сохранить карту. Попробуйте ещё раз.');return;}
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download='PatternSeed-map.png';document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 },'image/png');
};
