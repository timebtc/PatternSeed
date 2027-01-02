$('wipe').onclick=()=>{focusIndex=0;setRandomOpen(false);$('randomWidth').value='8';$('randomHeight').value='8';count=12;for(const n of [12,18,24]){$('mode'+n).classList.toggle('active',n===12);$('mode'+n).setAttribute('aria-pressed',String(n===12));}$('modeHint').textContent=tr('11 точек + 1 автоматическое слово');$('password').value='';$('password').type='password';$('show').setAttribute('aria-label',tr('Показать мастер-пароль'));$('show').setAttribute('aria-pressed','false');invalidate();$('notice').textContent='';};render();
function repaint(){if(window.requestAnimationFrame)window.requestAnimationFrame(draw);else draw();}
window.addEventListener('resize',repaint);
window.addEventListener('pageshow',repaint);
repaint();


