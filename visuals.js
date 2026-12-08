// Each entry follows one row of the presenters’ final script.
export const slides = [
  ['prediction', 'The first prediction', 3], ['homepage', 'Homepage', 1],
  ['neural', 'Neural networks', 1], ['transformers', 'Transformers', 1],
  ['network', 'Build a network', 6], ['attention', 'Follow a transformer', 4],
  ['next-pass', 'One more afternoon', 2], ['team', 'Two authors, one site', 2],
  ['review', 'Code review', 2], ['common', 'One stylesheet', 2],
  ['merge', 'The folder rename', 3], ['limits', 'What happens at the limit?', 2],
  ['next-term', 'Next semester', 1], ['keyboard', 'The last prediction', 3],
];
const photo = '<div class="photo-wall"></div>';
const credit = '<a class="credit" href="https://commons.wikimedia.org/wiki/File:Cat_on_laptop_-_Just_Browsing.jpg" target="_blank" rel="noreferrer">Wilson Afonso · CC BY 2.0</a>';
export const catScene = photo + credit;
const title = (text) => '<h1 class="headline">'+text+'</h1>';
const label = (text) => '<span class="mono label">'+text+'</span>';
const wrap = (left, right, tone='paper') => '<div class="exhibit '+tone+'"><div class="ex-copy">'+left+'</div><div class="object">'+right+'</div></div>';
const graphic = (footer, code) => '<div class="code-sheet"><div class="file-label">'+footer+'</div><pre>'+code+'</pre></div>';
const nav = '<div class="proto-nav"><b>Machine Learning</b><p>Home　Neural Networks　Transformers</p></div>';
const tagged = (s) => '<b class="syntax">'+s+'</b>';
const prints = '<div class="credit-prints"><figure><img src="site/static/assets/Steve_Jobs_presents_iPhone.jpg" alt="Steve Jobs introducing the iPhone"><figcaption><a href="https://commons.wikimedia.org/wiki/File:Steve_Jobs_presents_iPhone.jpg" target="_blank" rel="noreferrer">Blake Patterson · CC BY 2.0</a></figcaption></figure><figure><img src="site/static/assets/Motorola_Q_1.jpg" alt="Motorola Q with a physical keyboard"><figcaption><a href="https://commons.wikimedia.org/wiki/File:Motorola_Q_1.jpg" target="_blank" rel="noreferrer">Skinny Mike · CC BY 2.0</a></figcaption></figure></div>';
function networkMarkup(count=3) {
  return '<canvas class="illustrated-net" data-network="'+count+'" aria-label="Fully connected network diagram"></canvas>';
}
const screen = (src,alt) => '<img class="wire" src="assets/plans/'+src+'.svg" alt="'+alt+'">';
export function scene(i,b) {
  if (i===0) {
    if (b<2) return '<div class="cat-scene">'+catScene+'<div class="cat-copy">'+(b===0?'<h1>The cat<br><em>sat<span class="dots">…</span></em></h1>':'<h1 class="answer-word"><em>on</em><span class="insertion"></span></h1><p class="object-caption">my keyboard</p>')+'</div></div>';
    if (b===2) return wrap(title('Your turn,<br><em>autocorrect.</em>'),'<div class="phone"><div class="earpiece"></div><div class="phone-screen"><p>Meet me after<span class="text-caret"></span></p><div class="suggestions"><span>the</span><strong>class</strong><span>lunch</span></div><div class="keymat">'+['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(r=>'<div>'+[...r].map(k=>'<i>'+k+'</i>').join('')+'</div>').join('')+'</div></div></div>','ice');
    return '<div class="math-scene"><div class="math-paper"><span class="math-title">Backpropagation</span><div>∂ℒ / ∂w = ∂ℒ / ∂ŷ · ∂ŷ / ∂z · ∂z / ∂w</div><div>σ(z) = 1 / (1 + e<sup>−z</sup>)</div><div>θ ← θ − η ∇<sub>θ</sub> ℒ</div></div><span class="math-close">×</span></div>';
  }
  if(i===6){
    if(b===0) return wrap(title('Find the<br><em>demo.</em>'),'<div class="nav-proto">'+nav+'<div class="nav-expansion"><span>Build a Network</span><span>Transformer Visualizer</span></div></div>');
    if(b===1) return wrap(title('Give it<br><em>a little pop.</em>'),'<div class="node-study">'+networkMarkup(2)+'</div>','ice');
    return wrap(title('A different<br><em>sentence.</em>'),'<div class="sentence-study">'+label('INPUT')+'<div class="word-swap">The <em>train</em> left<span class="text-caret"></span></div><div class="old-input">The cat sat</div></div>');
  }
  if(i===7){
    if(b<2) return '<div class="plan-scene"><div class="plan-copy">'+label(b?'AMIR / TRANSFORMERS':'JACK / NEURAL NETWORKS')+title(b?'The other<br><em>half.</em>':'Draw it<br><em>first.</em>')+'</div><div class="plan-sheet desktop">'+screen(b?'transformer-desktop':'neural-desktop','Original desktop Excalidraw plan')+'</div><div class="plan-sheet mobile">'+screen(b?'transformer-mobile':'neural-mobile','Original mobile Excalidraw plan')+'</div></div>';
    return wrap(title('One shared<br><em>layout.</em>'),graphic('layout.html',tagged('&lt;header&gt;')+' … &lt;/header&gt;\n\n<span class="code-mark">{% block main %}</span>\n{% endblock %}\n\n'+tagged('&lt;footer&gt;')+' … &lt;/footer&gt;'),'ink');
  }
  if(i===8){
    if(b===0) return wrap(title('Before<br><em>merge.</em>'),'<div class="pipeline">'+['HTML','CSS','JavaScript','Python'].map((n,i)=>'<div style="--i:'+i+'"><b>✓</b><span>'+n+'</span><small>passed</small></div>').join('')+'</div>','ink');
    if(b===1) return wrap(title('Two loose<br><em>credits.</em>'),prints+graphic('templates/transformers.html','&lt;ul&gt;\n  <span class="removed">&lt;a&gt;Blake Patterson&lt;/a&gt;</span>\n  <span class="removed">&lt;a&gt;Skinny Mike&lt;/a&gt;</span>\n&lt;/ul&gt;'));
    return wrap(title('One small<br><em>fix.</em>'),prints+graphic('691f408 · reviewed change','&lt;ul&gt;\n  '+tagged('&lt;li&gt;')+'Blake Patterson'+tagged('&lt;/li&gt;')+'\n  '+tagged('&lt;li&gt;')+'Skinny Mike'+tagged('&lt;/li&gt;')+'\n&lt;/ul&gt;'),'ice');
  }
  if(i===9){
    const swatches=[['#0D1B2A','--navy'],['#415A77','--border-top'],['#778DA9','--border'],['#E0E1DD','--cream']];
    if(!b) return wrap(title('Same file.<br><em>Both of us.</em>'),'<div class="shared-file">'+label('static / styles')+'<div>common.css</div><i class="editor-name jack">Jack</i><i class="editor-name amir">Amir</i></div>','ink');
    if(b===2) return '<div class="paint-proof"><div class="paint-copy">'+label('COMMON.CSS')+title('In use<em>.</em>')+'</div><div class="swatch-proof">'+nav+'<div class="proof-section"><h2>What is Machine Learning?</h2><div class="sample-lines"><i></i><i></i></div></div></div><div class="paint-key">'+swatches.map(([hex,name])=>'<p><i style="background:'+hex+'"></i>'+name+'</p>').join('')+'</div></div>';
    return '<div class="palette-scene">'+swatches.map(([hex,name],i)=>'<div style="--paint:'+hex+';--order:'+i+'"><span>'+ (b===1?name:hex)+'</span><small>'+(b===1?hex:['Header','Section rules','Borders','Background'][i])+'</small></div>').join('')+'</div>';
  }
  if(i===10){
    if(b<2) return wrap(title(b?'Move the<br><em>script.</em>':'Same file.<br><em>New address.</em>'),'<div class="rename"><span class="file-label">static /</span><div class="'+(b?'struck':'')+'">JS<span>/</span></div><div class="file-track '+(b?'moved':'')+'">transformer-visualizer.js</div><div class="newdir">scripts<span>/</span></div></div>',b?'paper':'ink');
    if(b===2) return wrap(title('“Accept<br><em>mine.”</em>'),'<div class="dead-demo">'+label('MISSING SCRIPT')+'<div class="dead-stages">'+['Input','Embedding','Self-attention','Feed-forward','Prediction'].map((name,i)=>'<button type="button" data-dead><small>0'+(i+1)+'</small>'+name+'</button>').join('')+'</div><p class="click-counter">0 clicks</p></div>');
    return wrap(title('Did that<br><em>hit?</em>'),'<div class="hit-study"><canvas data-hit aria-label="Interactive distance-to-centre test"></canvas><span class="hit-reading">distance ≤ radius</span></div>','ice');
  }
  if(i===11){
    if(!b) return wrap(title('One more<br><em>press?</em>'),'<div class="boundary">'+label('FINAL STAGE')+'<div class="end-stage">Prediction</div><button type="button" disabled>Next →</button></div>');
    return wrap(title(b===1?'Try for<br><em>nine.</em>':'Still<br><em>eight.</em>'),'<div class="limit-study"><div class="counter"><span>'+ (b===1?'7':'8')+'</span><small> / 8</small></div><div class="ticks">'+Array.from({length:8},(_,i)=>'<i class="'+(i===7&&b===1?'off':'')+'"></i>').join('')+'</div><button type="button" data-limit '+(b===2?'disabled':'')+'>Add hidden (2)</button>'+(b===2?'<p class="attempts"><span>0</span> key presses</p>':'')+'</div>',b===1?'ice':'ink');
  }
  if(i===12) return '<div class="handoff"><div>'+label('NEXT SEMESTER')+title(b?'Try to<br><em>break it.</em>':'Build it<br><em>together.</em>')+'</div><div class="handoff-target"><button type="button" class="build-target" data-prototype>'+ (b?'Try it':'Prototype')+'</button><i class="editor-name jack">Jack</i><i class="editor-name amir">Amir</i></div></div>';
  return '';
}
// Diagrams model the actual adjacency and click-distance rules from the project.
export function installStudies(el, beatNext){
  const clean=[];
  function bindCanvas(canvas,paint) {
    if(!canvas)return; const draw=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const r=Math.min(devicePixelRatio,2);canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);const ctx=canvas.getContext('2d');ctx.scale(r,r);paint(ctx,w,h)};
    const ro=new ResizeObserver(draw);ro.observe(canvas);clean.push(()=>ro.disconnect());draw();return draw;
  }
  const net=el.querySelector('[data-network]');if(net){let k=0,raf;const start=performance.now();const draw=bindCanvas(net,(c,w,h)=>{const pos=[[.15,.5],[.5,.31],[.5,.69],[.85,.5]];c.strokeStyle='#415a77';c.lineWidth=2;for(const [i,j]of [[0,1],[0,2],[1,3],[2,3]]){c.beginPath();c.moveTo(pos[i][0]*w,pos[i][1]*h);c.lineTo(pos[j][0]*w,pos[j][1]*h);c.stroke()}for(const [i,[x,y]]of pos.entries()){c.fillStyle=['#778da9','#415a77','#415a77','#1b263b'][i];c.beginPath();c.arc(x*w,y*h,Math.max(1,Math.min(w,h)*.075*(i===2?k:1)),0,2*Math.PI);c.fill()}});const tick=t=>{const time=(t-start)/1000;k=Math.min(1,time*2.6)+Math.sin(time*15)*Math.exp(-time*3.8)*.7;draw();if(time<2)raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);clean.push(()=>cancelAnimationFrame(raf));}
  const hit=el.querySelector('[data-hit]');if(hit){let px=.66,py=.39;const draw=bindCanvas(hit,(c,w,h)=>{const cx=w*.48,cy=h*.53,r=Math.min(w,h)*.33,x=px*w,y=py*h,inside=Math.hypot(x-cx,y-cy)<=r;c.fillStyle=inside?'#a3b5c4':'#c5cdd0';c.strokeStyle='#415a77';c.lineWidth=2;c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill();c.stroke();c.setLineDash([5,5]);c.beginPath();c.moveTo(cx,cy);c.lineTo(x,y);c.stroke();c.setLineDash([]);for(const [a,b]of [[cx,cy],[x,y]]){c.fillStyle='#0d1b2a';c.beginPath();c.arc(a,b,5,0,Math.PI*2);c.fill()}el.querySelector('.hit-reading').textContent=inside?'distance ≤ radius · hit':'distance > radius · miss'});hit.onpointermove=e=>{let r=hit.getBoundingClientRect();px=(e.clientX-r.left)/r.width;py=(e.clientY-r.top)/r.height;draw()};}
  let clicks=0;
  for(const button of el.querySelectorAll('[data-dead]'))button.onclick=()=>{clicks++;el.querySelector('.click-counter').textContent=clicks+' click'+(clicks===1?'':'s')};
  const attempts=el.querySelector('.attempts span');
  if(attempts){let trials=0,nodes=8,raf;const begin=performance.now();const run=now=>{
    const target=Math.min(128,Math.floor((now-begin)/11));
    while(trials<target){trials++;if(nodes<8)nodes++}
    attempts.textContent=trials;el.querySelector('.counter>span').textContent=nodes;
    if(trials<128)raf=requestAnimationFrame(run);
  };raf=requestAnimationFrame(run);clean.push(()=>cancelAnimationFrame(raf))}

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
