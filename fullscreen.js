// Call the browser directly from the trusted key or click, even when a live demo has focus.
export function installFullscreen(menu) {
  const root=document.documentElement;
  const button=document.querySelector('#fullscreen');
  const prompt=document.querySelector('#fullscreen-help');
  const retry=prompt.querySelector('[data-retry]');
  const shortcut=prompt.querySelector('kbd');
  const mac=/Mac|iPhone|iPad/.test(navigator.platform);
  const firefox=navigator.userAgent.includes('Firefox/');
  shortcut.textContent=mac?(firefox?'⌘ Shift F':'⌃ ⌘ F'):'F11';
  let pending=false;
  const isFull=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
  function sync(){
    button.setAttribute('aria-pressed',String(isFull()));
    button.firstChild.textContent=isFull()?'Exit full screen ':'Full screen ';
    if(isFull()&&prompt.open)prompt.close();
  }
  async function toggle(){
    if(pending)return;
    pending=true;
    try{
      if(isFull()){
        const exit=document.exitFullscreen||document.webkitExitFullscreen;
        await exit.call(document);
      }else{
        const enter=root.requestFullscreen||root.webkitRequestFullscreen;
        await enter.call(root);
      }
      sync();
    }catch{
      if(!prompt.open)prompt.showModal();
      retry.focus();
    }finally{pending=false}
  }
  function onKey(e){
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(e.key.toLowerCase()!=='f'&&e.code!=='KeyF')return;
    if(e.target.closest?.('input:not([type=button]):not([type=radio]):not([type=checkbox]),textarea,select,[contenteditable="true"]'))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)toggle();
  }
  function bind(win){win.addEventListener('keydown',onKey,true)}
  button.onclick=toggle;
  retry.onclick=toggle;
  prompt.querySelector('[data-dismiss]').onclick=()=>prompt.close();
  prompt.addEventListener('close',()=>{if(menu.open)button.focus();else document.querySelector('#stage').focus({preventScroll:true})});
  document.addEventListener('fullscreenchange',sync);
  document.addEventListener('webkitfullscreenchange',sync);
  bind(window);sync();
  return bind;
}
