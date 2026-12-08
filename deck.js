import {slides, scene, catScene, installStudies, setCreditBeat} from './visuals.js?v=projection-2';
import {focusConnections} from './network-focus.js';
import {installFullscreen} from './fullscreen.js';
import {mountSiteFraming} from './site-framing.js';
import {mountBuilderMotion} from './node-motion.js';
import {makePiano} from './piano.js';

const stage = document.querySelector('#stage');
const menu = document.querySelector('#index');
const bindFullscreen=installFullscreen(menu);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const siteFiles = ['index','neural','transformers','neural-visualizer','transformer-visualizer'];
const photoCredits = {
  1: ['mikemacmarketing · CC BY 2.0','https://commons.wikimedia.org/wiki/File:Artificial_Neural_Network_with_Chip.jpg'],
  2: ['Glosser.ca · CC BY-SA 3.0','https://commons.wikimedia.org/wiki/File:Colored_neural_network.svg'],
  3: ['Blake Patterson & Skinny Mike · CC BY 2.0','site/transformers.html#photo-sources'],
};
let slide=-1, beat=0, view, surface, frame, world, portal, framing, stopStudy=()=>{}, stopFocus=()=>{}, stopBuilderMotion=()=>{};
const piano=makePiano();
const unlock=piano.unlock;
function animate(el,keys,duration=650){
  if(reduced.matches||!el)return;
  return el.animate(keys,{duration,easing:'cubic-bezier(.2,.72,.18,1)'});
}
function setPosition(i,b){
  slide=i;beat=b;view.dataset.slide=slides[i][0];view.dataset.beat=b;
  history.replaceState(null,'','#/'+slides[i][0]+(b?'/'+b:''));
  document.querySelector('#announce').textContent=slides[i][1]+', cue '+(b+1);
}
function paintExhibit(){
  const persistent=surface.querySelector('.credit-change');
  if(slide===8&&beat>0&&persistent){setCreditBeat(persistent,beat);return}
  stopStudy();surface.innerHTML=scene(slide,beat);
  const credits=surface.querySelector('.credit-change');
  if(credits)setCreditBeat(credits,beat);
  stopStudy=installStudies(surface,forward);
  const pieces=surface.querySelectorAll('.ex-copy,.object,.plan-copy,.plan-sheet,.handoff-target,.cat-copy,.math-paper');
  for(const [i,el]of pieces.entries()){
    const anim=animate(el,[{opacity:0,translate:'0 '+(i?22:12)+'px'},{opacity:1,translate:'0 0'}],550+i*100);
    if(anim)anim.playbackRate=1.05;
  }
}
function mountEnd(){
  surface.innerHTML='<div class="ending"><div class="world"></div><div class="cat-scene">'+catScene+'<div class="cat-copy"><h1>git push<br>origin <span class="insertion"></span></h1></div></div></div>';
  const owner=view,node=surface.querySelector('.world');
  import('./keyboard-world.js?v=cat-2').then(({mountKeyboard})=>{
    if(view!==owner)return;
    world=mountKeyboard(node); world.setBeat(beat);
  }).catch(()=>{if(owner===view){node.classList.add('flat-keys');node.textContent=beat===3?'production':'main'}});
}
function endCue(){
  surface.querySelector('.ending').classList.toggle('dived',beat>0);world?.setBeat(beat);
  const flat=surface.querySelector('.flat-keys');if(flat)flat.textContent=['','git','main','production'][beat];
}
function nearestFrameDoc(){try{return frame?.contentDocument}catch{return null}}
const neuralStates=[[1,1,1],[1,2,1],[1,2,1],[4,4,1],[4,4,1],[4,3,1],[8,8,8]];
const cueNotes=['','','for each node → connect to the next layer','','4 × 4 = 16','',''];
function siteCue({native=false}={}){
  const el=surface.querySelector('.frame-scene');
  el.classList.toggle('mobile',slide===1&&beat===1);
  if(slide===1&&beat===1)portal?.finish();
  stopFocus();stopFocus=()=>{};
  const note=surface.querySelector('.demo-note');
  note.textContent=slide===4?cueNotes[beat]:'';
  const doc=nearestFrameDoc();if(!doc?.body||!frame?.contentWindow)return;
  const api=frame.contentWindow.presentationDemo;
  if(slide===4&&api&&!native)api.setCounts(neuralStates[beat]);
  if(slide===5&&api&&!native)api.setStage(beat);
  framing?.setBeat(beat);
  if(slide===2&&beat===1)emphasize(doc.querySelector('.network-link'));
  if(slide===4&&beat===4&&api)stopFocus=focusConnections(frame,el,note);
  if(slide===5&&beat===2)emphasize(doc.querySelector('.highlight'));
}
function emphasize(el){
  if(!el||reduced.matches)return;
  el.animate([{outline:'0px solid #778da900',outlineOffset:'2px'},{outline:'4px solid #778da9',outlineOffset:'6px',offset:.3},{outline:'2px solid #778da9',outlineOffset:'4px'}],{duration:1150,fill:'forwards'});
}
function nativeChange(e){
  const d=e.detail;if(d.source==='presenter')return;
  if(slide===5&&Number.isInteger(d.stage)){go(slide,d.stage,{native:true});return}
  if(slide!==4||!d.counts)return;
  const [a,h,o]=d.counts;
  if(beat===0&&h>=2)go(4,1,{native:true});
  else if((beat===1||beat===2)&&a===4&&h===4)go(4,3,{native:true});
  else if(beat===4&&(a<4||h<4||o<1))go(4,5,{native:true});
  else if(beat===5&&a===8&&h===8&&o===8)go(4,6,{native:true});
}
function onFrameLoad(f){
  if(frame!==f)return;
  const doc=nearestFrameDoc();if(!doc)return;
  bindFullscreen(f.contentWindow);
  framing?.dispose();framing=mountSiteFraming(f,slide);
  stopBuilderMotion();stopBuilderMotion=slide===4?mountBuilderMotion(f):()=>{};
  doc.addEventListener('keydown',handleKey,true);
  doc.addEventListener('pointerdown',unlock,true);
  f.contentWindow.addEventListener('demochange',nativeChange);
  doc.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');if(!a)return;
    const url=new URL(a.href);
    if(url.origin!==location.origin){a.target='_blank';a.rel='noreferrer';return}
    const idx=siteFiles.indexOf(url.pathname.split('/').pop().replace('.html',''));
    if(idx!==-1&&idx+1!==slide){e.preventDefault();go(idx+1,0)}
  });
  const apply=()=>{if(frame===f)siteCue({instant:true})};
  apply();doc.fonts?.ready.then(apply);
  if(slide===1&&beat===0){
    import('./laptop-portal.js').then(({mountLaptopPortal})=>{
      if(frame!==f||slide!==1||beat!==0)return;
      const stageEl=surface.querySelector('.frame-scene');
      portal=mountLaptopPortal(stageEl,stageEl.querySelector('.site-viewport'));
      portal.play();
    });
  }
}
function mountSite(){
  const media=photoCredits[slide];
  surface.innerHTML='<div class="frame-scene site-'+slide+'"><span class="mobile-caption" aria-hidden="true">Mobile.</span><div class="site-viewport"><iframe allow="fullscreen" allowfullscreen title="'+slides[slide][1]+' — original website"></iframe></div><div class="demo-note"></div>'+(media?'<a class="frame-credit" href="'+media[1]+'" target="_blank" rel="noreferrer">'+media[0]+'</a>':'')+'</div>';
  frame=surface.querySelector('iframe');const f=frame;
  f.addEventListener('load',()=>onFrameLoad(f));f.src='site/'+siteFiles[slide-1]+'.html';
}
function go(i,b=0,options={}){
  if(i<0||i>=slides.length)return;
  b=Math.max(0,Math.min(b,slides[i][2]));
  if(i===slide&&!options.restart){
    if(b===beat)return;
    setPosition(i,b);
    if(frame)siteCue(options);else if(i===13)endCue();else paintExhibit();
    if(options.silent)piano.hush();else piano.cue(i,b);
    return;
  }
  const old=view,oldWorld=world,oldIndex=slide;
  stopBuilderMotion();stopBuilderMotion=()=>{};
  framing?.dispose();framing=null;
  portal?.dispose();portal=null;stopFocus();stopFocus=()=>{};
  stopStudy();stopStudy=()=>{};world=null;frame=null;
  view=document.createElement('section');view.className='slide';view.setAttribute('aria-label',slides[i][1]);
  surface=document.createElement('div');surface.className='surface';view.append(surface);stage.append(view);setPosition(i,b);
  if(i>=1&&i<=5){mountSite();siteCue(options)}
  else if(i===13){mountEnd();endCue()}
  else paintExhibit();
  if(old){
    old.inert=true;old.setAttribute('aria-hidden','true');
    const cleanup=()=>{old.remove();oldWorld?.dispose()};
    if(reduced.matches||options.restart){cleanup()}
    else {
      let keyframes;const backwards=i<oldIndex;
      if(i===1||i===4)keyframes=[{clipPath:'inset(11% 16% round 12px)',transform:'scale(.87)',opacity:.14},{clipPath:'inset(0% 0% round 0px)',transform:'scale(1)',opacity:1}];
      else if(i===2||i===5)keyframes=[{clipPath:'inset(0 0 0 100%)',transform:'translateX(2%)'},{clipPath:'inset(0 0 0 0%)',transform:'none'}];
      else if(i===3)keyframes=[{clipPath:'circle(0% at 54% 53%)'},{clipPath:'circle(115% at 54% 53%)'}];
      else keyframes=[{opacity:0,transform:'translateY('+(backwards?'-':'')+'2%) scale(1.018)'},{opacity:1,transform:'none'}];
      const motion=animate(view,keyframes,i<=5?800:620);
      if(motion)motion.finished.then(cleanup,cleanup);else cleanup();
    }
  }
  if(options.silent)piano.hush();else piano.cue(i,b);
}
function forward(){if(beat<slides[slide][2])go(slide,beat+1);else if(slide<slides.length-1)go(slide+1)}
function back(){if(beat>0)go(slide,beat-1);else if(slide>0)go(slide-1,slides[slide-1][2])}
const list=document.querySelector('#slide-links');
slides.forEach((s,i)=>{const btn=document.createElement('button');btn.className='slide-link';btn.textContent=s[1];btn.onclick=()=>{menu.close();go(i,0,{restart:true})};list.append(btn)});
function openMenu(){if(menu.open){menu.close();return}for(const [i,btn]of [...list.children].entries()){if(i===slide)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current')}menu.showModal();list.children[slide].focus()}
function syncMute(){const button=document.querySelector('#sound');button.textContent=piano.muted?'Piano off':'Piano on';button.setAttribute('aria-pressed',String(!piano.muted))}
function toggleSound(){piano.toggle();syncMute()}
function handleKey(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  const key=e.key.toLowerCase();
  if(document.querySelector('#fullscreen-help').open)return;
  if(menu.open){
    if(key==='g'||key==='escape'){e.preventDefault();e.stopPropagation();menu.close()}
    return;
  }
  if(e.target.closest?.('textarea,input,select,[contenteditable="true"]'))return;
  if(!['g','r',' ','arrowright','arrowleft','arrowdown','arrowup','m','2','1','3'].includes(key))return;
  unlock();
  if(['1','2','3'].includes(key)){
    if(slide===11&&beat===1&&key==='2'){e.preventDefault();forward();return}
    if(slide!==4||e.currentTarget!==document)return;
    const w=frame?.contentWindow;if(w){w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true}))}return;
  }
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(key==='g')openMenu();else if(key==='r')go(slide,0,{restart:true,silent:true});
  else if(key==='m')toggleSound();else if(key==='arrowleft'||key==='arrowup')back();else forward();
}
document.addEventListener('keydown',handleKey,true);
stage.addEventListener('pointerdown',unlock,true);
stage.addEventListener('click',e=>{if(menu.open||e.target.closest('a,button,iframe,.world,canvas,[inert]'))return;forward()});
document.querySelector('#close-index').onclick=()=>menu.close();
document.querySelector('#sound').onclick=toggleSound;
menu.addEventListener('click',e=>{if(e.target===menu){const r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()}});
syncMute();
function fromHash(){const [id,n]=location.hash.replace(/^#\/?/,'').split('/');let i=slides.findIndex(s=>s[0]===id);if(i<0)i=0;go(i,Number.isInteger(Number(n))?Number(n):0,{silent:true})}
fromHash();stage.focus({preventScroll:true});window.addEventListener('hashchange',fromHash);
