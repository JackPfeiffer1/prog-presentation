import {mountRunaway} from './runaway-network.js';
import {mountSplitStudy} from './node-motion.js';
// Each entry follows one row of the presenters’ final script.
export const slides = [
  ['prediction', 'The first prediction', 3], ['homepage', 'Homepage', 1],
  ['neural', 'Neural networks', 1], ['transformers', 'Transformers', 0],
  ['network', 'Build a network', 6], ['attention', 'Follow a transformer', 4],
  ['next-pass', 'One more afternoon', 2], ['team', 'Two authors, one site', 2],
  ['review', 'Code review', 2], ['common', 'One stylesheet', 2],
  ['merge', 'The folder rename', 3], ['limits', 'What happens at the limit?', 3],
  ['next-term', 'Next semester', 1], ['keyboard', 'The last prediction', 3],
];
const photo = document.querySelector('#stage .photo-wall').outerHTML;
const credit = document.querySelector('#stage .credit').outerHTML;
export const catScene = photo + credit;
const firstLine = document.querySelector('#stage .cat-copy').innerHTML;
export function openingLine(beat) {
  return beat===0 ? firstLine : '<h1 class="answer-word"><em>on</em><span class="insertion"></span></h1><p class="object-caption">my keyboard</p>';
}
const title = (text) => '<h1 class="headline">'+text+'</h1>';
const label = (text) => '<span class="mono label">'+text+'</span>';
const wrap = (left, right, tone='paper') => '<div class="exhibit '+tone+'"><div class="ex-copy">'+left+'</div><div class="object">'+right+'</div></div>';
const graphic = (footer, code) => '<div class="code-sheet"><div class="file-label">'+footer+'</div><pre>'+code+'</pre></div>';
const nav = '<div class="proto-nav"><b>Machine Learning</b><p>Home　Neural Networks　Transformers</p></div>';
const tagged = (s) => '<b class="syntax">'+s+'</b>';
const prints = '<div class="credit-prints"><figure><img src="site/static/assets/Steve_Jobs_presents_iPhone.jpg" alt="Steve Jobs introducing the iPhone"><figcaption><a href="https://commons.wikimedia.org/wiki/File:Steve_Jobs_presents_iPhone.jpg" target="_blank" rel="noreferrer">Blake Patterson · CC BY 2.0</a></figcaption></figure><figure><img src="site/static/assets/Motorola_Q_1.jpg" alt="Motorola Q with a physical keyboard"><figcaption><a href="https://commons.wikimedia.org/wiki/File:Motorola_Q_1.jpg" target="_blank" rel="noreferrer">Skinny Mike · CC BY 2.0</a></figcaption></figure></div>';
const splitStudy='<div class="node-study"><canvas aria-label="One hidden node splitting into two, with connections following both nodes"></canvas><button type="button" class="replay-split">Replay split</button></div>';
function reviewCredits(){
  const lines=['Blake Patterson','Skinny Mike'].map(name=>'<div class="credit-line"><span class="wrap-tag open-tag">&lt;li&gt;</span><span class="original-anchor">&lt;a&gt;'+name+'&lt;/a&gt;</span><span class="wrap-tag close-tag">&lt;/li&gt;</span></div>').join('');
  return '<div class="credit-change"><div class="review-evidence">'+label('CODE REVIEW')+title('Photo credits')+prints+'</div><div class="review-fragment"><div class="file-label">templates/transformers.html</div><div class="credit-source">'+lines+'</div></div></div>';
}
export function setCreditBeat(element,beat){
  element.dataset.wrapped=String(beat===2);
  for(const tag of element.querySelectorAll('.wrap-tag'))tag.setAttribute('aria-hidden',String(beat!==2));
}
const screen = (src,alt) => '<img class="wire" src="assets/plans/'+src+'.svg" alt="'+alt+'">';
export function scene(i,b) {
  if (i===0) {
    if (b<2) return '<div class="cat-scene">'+catScene+'<div class="cat-copy">'+openingLine(b)+'</div></div>';
    if (b===2) return wrap(title('Your turn,<br><em>autocorrect.</em>'),'<div class="phone"><div class="earpiece"></div><div class="phone-screen"><p>Meet me after<span class="text-caret"></span></p><div class="suggestions"><span>the</span><strong>class</strong><span>lunch</span></div><div class="keymat">'+['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(r=>'<div>'+[...r].map(k=>'<i>'+k+'</i>').join('')+'</div>').join('')+'</div></div></div>','ice');
    return '<div class="math-scene"><div class="math-paper"><span class="math-title">Backpropagation</span><div>∂ℒ / ∂w = ∂ℒ / ∂ŷ · ∂ŷ / ∂z · ∂z / ∂w</div><div>σ(z) = 1 / (1 + e<sup>−z</sup>)</div><div>θ ← θ − η ∇<sub>θ</sub> ℒ</div></div><span class="math-close">×</span></div>';
  }
  if(i===6){
    if(b===0) return wrap(title('Find the demos.'),'<div class="nav-proto">'+nav+'<div class="nav-expansion"><span>Build a Network</span><span>Transformer Visualizer</span></div></div>');
    if(b===1) return wrap(title('One becomes two.'),splitStudy,'ice');
    return wrap(title('Change the input.'),'<div class="sentence-study">'+label('INPUT')+'<div class="word-swap">The <em>train</em> left<span class="text-caret"></span></div><div class="old-input">The cat sat</div></div>');
  }
  if(i===7){
    if(b<2) return '<div class="plan-scene"><div class="plan-copy">'+label(b?'AMIR / TRANSFORMERS':'JACK / NEURAL NETWORKS')+title(b?'Transformers page sketch':'Draw it<br><em>first.</em>')+'</div><div class="plan-art"><div class="plan-sheet desktop">'+screen(b?'transformer-desktop':'neural-desktop','Original desktop Excalidraw plan')+'</div><div class="plan-sheet mobile">'+screen(b?'transformer-mobile':'neural-mobile','Original mobile Excalidraw plan')+'</div></div></div>';
    return wrap(title('One template.'),graphic('layout.html',tagged('&lt;header&gt;')+' … &lt;/header&gt;\n\n<span class="code-mark">{% block main %}</span>\n{% endblock %}\n\n'+tagged('&lt;footer&gt;')+' … &lt;/footer&gt;'),'ink');
  }
  if(i===8){
    if(b===0) return wrap(title('Before the merge'),'<div class="pipeline">'+['HTML','CSS','JavaScript','Python'].map((n,i)=>'<div style="--i:'+i+'"><b>✓</b><span>'+n+'</span><small>passed</small></div>').join('')+'</div>','ink');
    return reviewCredits();
  }
  if(i===9){
    const swatches=[['#0D1B2A','--navy'],['#415A77','--border-top'],['#778DA9','--border'],['#E0E1DD','--cream']];
    if(!b) return wrap(title('Shared styles'),'<div class="shared-file">'+label('static / styles')+'<div>common.css</div><i class="editor-name jack">Jack</i><i class="editor-name amir">Amir</i></div>','ink');
    if(b===2) return '<div class="paint-proof"><div class="paint-copy">'+label('COMMON.CSS')+title('In use.')+'</div><div class="swatch-proof">'+nav+'<div class="proof-section"><h2>What is Machine Learning?</h2><div class="sample-lines"><i></i><i></i></div></div></div><div class="paint-key">'+swatches.map(([hex,name])=>'<p><i style="background:'+hex+'"></i>'+name+'</p>').join('')+'</div></div>';
    return '<div class="palette-scene">'+swatches.map(([hex,name],i)=>'<div style="--paint:'+hex+';--order:'+i+'"><span>'+ (b===1?name:hex)+'</span><small>'+(b===1?hex:['Header','Section rules','Borders','Background'][i])+'</small></div>').join('')+'</div>';
  }
  if(i===10){
    if(b<2) return wrap(title(b?'Keep both changes.':'A folder rename'),'<div class="rename"><span class="file-label">static /</span><div class="folder old-folder"><div class="folder-name">JS<span>/</span></div><div class="file-slot"><div class="file-track">transformer-visualizer.js</div></div></div><div class="folder"><div class="folder-name">scripts<span>/</span></div><div class="file-slot"></div></div></div>',b?'paper':'ink');
    if(b===2) return wrap(title('“Accept mine.”'),'<div class="dead-demo">'+label('MISSING SCRIPT')+'<div class="dead-stages">'+['Input','Embedding','Self-attention','Feed-forward','Prediction'].map((name,i)=>'<button type="button" data-dead><small>0'+(i+1)+'</small>'+name+'</button>').join('')+'</div><p class="click-counter">0 clicks</p></div>');
    return wrap(title('Hit test'),'<div class="hit-study"><canvas data-hit aria-label="Interactive distance-to-centre test"></canvas><span class="hit-reading">distance ≤ radius</span></div>','ice');
  }
  if(i===11){
    if(!b) return wrap(title('One more press?'),'<div class="boundary">'+label('FINAL STAGE')+'<div class="end-stage">Prediction</div><button type="button" disabled>Next →</button></div>');
    if(b===2)return '<div class="overload"><div><h1 class="headline">Still eight.</h1><div class="counter"><span>8</span><small> / 8</small></div><p class="attempts"><span>0</span> key presses</p></div><figure class="runaway"><figcaption>Without the limit</figcaption><canvas aria-label="Three fully connected layers growing automatically"></canvas><p><b data-nodes>3</b> nodes <span>·</span> <b data-links>2</b> connections</p></figure></div>';
    if(b===3)return '<div class="xp-stop"><div>A problem has been detected and Windows has been shut down to prevent damage to your computer.<br><br>MEMORY_MANAGEMENT<br><br>If this is the first time you’ve seen this Stop error screen, restart your computer. If this screen appears again, follow these steps:<br><br>Check to make sure any new hardware or software is properly installed. If this is a new installation, ask your hardware or software manufacturer for any Windows updates you might need.<br><br>Technical information:<br><br>*** STOP: 0x0000001A (0x00041287, 0x035D8000, 0x00000000, 0x00000000)<br><br>Beginning dump of physical memory<br>Physical memory dump complete.</div></div>';
    return wrap(title('Try for nine.'),'<div class="limit-study"><div class="counter"><span>7</span><small> / 8</small></div><div class="ticks">'+Array.from({length:8},(_,i)=>'<i class="'+(i===7?'off':'')+'"></i>').join('')+'</div><button type="button" data-limit>Add hidden (2)</button></div>','ice');
  }
  if(i===12) return '<div class="handoff"><div>'+label('NEXT SEMESTER')+title(b?'Try to<br><em>break it.</em>':'Build together.')+'</div><div class="handoff-target"><button type="button" class="build-target" data-prototype>'+ (b?'Try it':'Prototype')+'</button><i class="editor-name jack">Jack</i><i class="editor-name amir">Amir</i></div></div>';
  return '';
}
// Reserve a row under each directory. The filename always ends in normal flow
// beneath its actual folder, even if the viewport changes during the move.
export function setFolderBeat(tree, beat, animate) {
  const slots=tree.querySelectorAll('.file-slot');
  const file=tree.querySelector('.file-track');
  const exhibit=tree.closest('.exhibit');
  tree.classList.toggle('renamed',beat===1);
  exhibit.classList.toggle('paper',beat===1);
  exhibit.classList.toggle('ink',beat===0);
  exhibit.querySelector('.headline').textContent=beat?'Keep both changes.':'A folder rename';
  if(file.parentNode===slots[beat])return;
  const start=file.getBoundingClientRect().top;
  for(const motion of file.getAnimations())motion.cancel();
  slots[beat].append(file);
  if(animate)file.animate(
    [{transform:'translateY('+(start-file.getBoundingClientRect().top)+'px)'},{transform:'none'}],
    {duration:680,easing:'cubic-bezier(.35,0,.2,1)'}
  );
}
// Diagrams model the actual adjacency and click-distance rules from the project.
export function installStudies(el, beatNext){
  const clean=[];
  function bindCanvas(canvas,paint) {
    if(!canvas)return;
    const ctx=canvas.getContext('2d');let frame=0;
    const draw=()=>{
      frame=0;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
      const r=Math.min(devicePixelRatio,2);
      if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)}
      ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);paint(ctx,w,h);
    };
    const queue=()=>{if(!frame)frame=requestAnimationFrame(draw)};
    const ro=new ResizeObserver(queue);ro.observe(canvas);
    clean.push(()=>{ro.disconnect();cancelAnimationFrame(frame)});draw();return queue;
  }
  const split=el.querySelector('.node-study');
  if(split)clean.push(mountSplitStudy(split));
  const hit=el.querySelector('[data-hit]');if(hit){let px=.66,py=.39;const draw=bindCanvas(hit,(c,w,h)=>{const cx=w*.48,cy=h*.53,r=Math.min(w,h)*.33,x=px*w,y=py*h,inside=Math.hypot(x-cx,y-cy)<=r;c.fillStyle=inside?'#a3b5c4':'#c5cdd0';c.strokeStyle='#415a77';c.lineWidth=2;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill();c.stroke();c.setLineDash([5,5]);c.beginPath();c.moveTo(cx,cy);c.lineTo(x,y);c.stroke();c.setLineDash([]);for(const [a,b]of [[cx,cy],[x,y]]){c.fillStyle='#0d1b2a';c.beginPath();c.arc(a,b,5,0,Math.PI*2);c.fill()}el.querySelector('.hit-reading').textContent=inside?'distance ≤ radius · hit':'distance > radius · miss'});hit.onpointermove=e=>{let r=hit.getBoundingClientRect();px=(e.clientX-r.left)/r.width;py=(e.clientY-r.top)/r.height;draw()};}
  let clicks=0;
  for(const button of el.querySelectorAll('[data-dead]'))button.onclick=()=>{clicks++;el.querySelector('.click-counter').textContent=clicks+' click'+(clicks===1?'':'s')};
  const runaway=el.querySelector('.runaway');
  if(runaway)clean.push(mountRunaway(runaway));
  const attempts=el.querySelector('.attempts span');
  if(attempts){
    const start=performance.now();
    const timer=setInterval(()=>{
      attempts.textContent=Math.floor((performance.now()-start)/11);
    },50);
    clean.push(()=>clearInterval(timer));
  }

  const prototype=el.querySelector('[data-prototype]');
  if(prototype){
    const holder=prototype.parentElement;
    let count=0;
    const move=()=>{count++;prototype.textContent=['Still works','Again?','Still works'][Math.min(count-1,2)];prototype.style.setProperty('--offset-x',((count%3)-1)*12+'%');prototype.style.setProperty('--offset-y',(count%2?16:-12)+'%');holder.classList.add('tested')};
    prototype.onclick=move;
  }
  const limit=el.querySelector('[data-limit]');if(limit&&!limit.disabled)limit.onclick=beatNext;
  return ()=>clean.forEach(f=>f());
}
