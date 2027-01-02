// Responsive viewport controls. Cell indices and crypto are shared across layouts.
const mobileMedia=window.matchMedia('(max-width:760px)');
const mapViewport=canvas.parentElement.parentElement,mapSurface=canvas.parentElement;
const zoomSteps=[1,2,3,4,6,8];let viewZoom=1,moveMode=true,pan=null,ignorePanClick=false;
function updateView(zoom,reset=false){
 const r=canvas.getBoundingClientRect(),v=mapViewport.getBoundingClientRect();
 const cx=r.width?Math.max(0,Math.min(1,(v.left+mapViewport.clientWidth/2-r.left)/r.width)):0.5;
 const cy=r.height?Math.max(0,Math.min(1,(v.top+mapViewport.clientHeight/2-r.top)/r.height)):0.5;
 viewZoom=zoom;mapViewport.classList.toggle('is-zoomed',zoom>1);
 const width=mapViewport.clientWidth*zoom;mapSurface.style.width=width+'px';mapSurface.style.flexShrink='0';
 if(zoom>1){mapViewport.scrollLeft=reset?0:cx*width-mapViewport.clientWidth/2;mapViewport.scrollTop=reset?0:cy*width/2-mapViewport.clientHeight/2;}else{mapViewport.scrollLeft=0;mapViewport.scrollTop=0;}
 $('zoomLevel').textContent='×'+zoom;$('zoomOut').disabled=zoom===1;$('zoomIn').disabled=zoom===8;draw();
}
function setViewMode(move){stroke=null;moveMode=move;canvas.style.cursor=move?'grab':'crosshair';$('drawMode').setAttribute('aria-pressed',String(!move));$('moveMode').setAttribute('aria-pressed',String(move));$('mobileHint').textContent=move?tr('Перетаскивайте карту. Выбранные ячейки не меняются.'):tr('Ведите пальцем для рисования. Начните на синей ячейке, чтобы стирать.');}
function changeZoom(zoom){updateView(zoom);setViewMode(moveMode);}
$('zoomIn').onclick=()=>changeZoom(zoomSteps[Math.min(zoomSteps.length-1,zoomSteps.indexOf(viewZoom)+1)]);
$('zoomOut').onclick=()=>changeZoom(zoomSteps[Math.max(0,zoomSteps.indexOf(viewZoom)-1)]);
$('fitMap').onclick=()=>{updateView(1,true);setViewMode(true);};
$('drawMode').onclick=()=>setViewMode(false);
$('moveMode').onclick=()=>setViewMode(true);
const drawPointerDown=canvas.onpointerdown,drawPointerMove=canvas.onpointermove,drawPointerUp=canvas.onpointerup,drawPointerCancel=canvas.onpointercancel,drawLostCapture=canvas.onlostpointercapture,drawClick=canvas.onclick,drawKeydown=canvas.onkeydown;
canvas.onpointerdown=e=>{if(!moveMode)return drawPointerDown(e);if(e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);pan={id:e.pointerId,x:e.clientX,y:e.clientY,left:mapViewport.scrollLeft,top:mapViewport.scrollTop};ignorePanClick=true;canvas.style.cursor='grabbing';};
canvas.onpointermove=e=>{if(pan){if(e.pointerId!==pan.id)return;e.preventDefault();mapViewport.scrollLeft=pan.left-(e.clientX-pan.x);mapViewport.scrollTop=pan.top-(e.clientY-pan.y);return;}if(!moveMode)drawPointerMove(e);};
function finishPan(e){if(!pan||e.pointerId!==pan.id)return false;const id=pan.id;pan=null;canvas.style.cursor='grab';if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);return true;}
canvas.onpointerup=e=>{if(!finishPan(e)&&!moveMode)drawPointerUp(e);};
canvas.onpointercancel=e=>{if(!finishPan(e))drawPointerCancel(e);};
canvas.onlostpointercapture=e=>{if(pan&&pan.id===e.pointerId){pan=null;canvas.style.cursor='grab';}drawLostCapture(e);};
canvas.onclick=e=>{if(ignorePanClick){ignorePanClick=false;return;}if(moveMode)return;drawClick(e);};
canvas.onkeydown=e=>{if(!moveMode){drawKeydown(e);if(viewZoom>1){const unit=mapSurface.getBoundingClientRect().width/64,x=(focusIndex%64)*unit,y=Math.floor(focusIndex/64)*unit;if(x<mapViewport.scrollLeft)mapViewport.scrollLeft=x;else if(x+unit>mapViewport.scrollLeft+mapViewport.clientWidth)mapViewport.scrollLeft=x+unit-mapViewport.clientWidth;if(y<mapViewport.scrollTop)mapViewport.scrollTop=y;else if(y+unit>mapViewport.scrollTop+mapViewport.clientHeight)mapViewport.scrollTop=y+unit-mapViewport.clientHeight;}return;}const delta={ArrowLeft:[-40,0],ArrowRight:[40,0],ArrowUp:[0,-40],ArrowDown:[0,40]}[e.key];if(delta){e.preventDefault();mapViewport.scrollLeft+=delta[0];mapViewport.scrollTop+=delta[1];}};
const originalWipe=$('wipe').onclick;$('wipe').onclick=()=>{pan=null;ignorePanClick=false;originalWipe();updateView(1,true);setViewMode(mobileMedia.matches);};
function applyResponsiveLayout(){
 const pointerId=pan?pan.id:stroke?stroke.id:null;pan=null;stroke=null;ignorePanClick=false;
 if(pointerId!==null&&canvas.hasPointerCapture(pointerId))canvas.releasePointerCapture(pointerId);
 document.body.classList.toggle('mobile-layout',mobileMedia.matches);
 updateView(1,true);setViewMode(mobileMedia.matches);
}
if(mobileMedia.addEventListener)mobileMedia.addEventListener('change',applyResponsiveLayout);else mobileMedia.addListener(applyResponsiveLayout);
window.addEventListener('resize',()=>updateView(viewZoom));
applyResponsiveLayout();
