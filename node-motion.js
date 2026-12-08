// A daughter node borrows its parent's position and edges, then separates as the
// two new positions settle. Distances are in CSS pixels, including on Retina screens.
const colors=['#778da9','#415a77','#1b263b'];
const clamp=t=>Math.max(0,Math.min(t,1));
const smooth=t=>(t=clamp(t))*t*(3-2*t);
function circle(ctx,p,radius,rise,color){
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(1/rise,rise);
  ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();ctx.restore();
}
function neck(ctx,mother,child,r,amount,color){
  const dy=child.y-mother.y;
  if(dy<r*.3||amount<=0)return;
  const halfWidth=r*.72*amount,mid=(mother.y+child.y)/2;
  ctx.beginPath();ctx.moveTo(mother.x-r*.83,mother.y);
  ctx.bezierCurveTo(mother.x-r*.83,mid,mother.x-halfWidth,mid,mother.x-halfWidth,mid);
  ctx.bezierCurveTo(child.x-halfWidth,mid,child.x-r*.83,mid,child.x-r*.83,child.y);
  ctx.lineTo(child.x+r*.83,child.y);
  ctx.bezierCurveTo(child.x+r*.83,mid,child.x+halfWidth,mid,child.x+halfWidth,mid);
  ctx.bezierCurveTo(mother.x+halfWidth,mid,mother.x+r*.83,mid,mother.x+r*.83,mother.y);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function renderSplit(canvas,counts,column,t,study){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const scale=Math.min(window.devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  }
  const ctx=canvas.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
  const radius=study?Math.min(w,h)*.087:16;
  const gap=study?Math.min(h*.49,radius*5.6):36;
  const ease=smooth((t-.13)/.55);
  const tail=clamp((t-.64)/.36);
  const settle=Math.sin(tail*Math.PI*2)*Math.sin(tail*Math.PI)*(1-tail)*.12;
  const progress=ease+settle;
  const moving=counts[column]-2;
  const positions=counts.map((count,c)=>Array.from({length:count},(_,i)=>{
    const x=w*[1/6,.5,5/6][c];
    const final=h/2+(i-(count-1)/2)*gap;
    if(c!==column)return {x,y:final};
    const start=h/2+(Math.min(i,count-2)-(count-2)/2)*gap;
    return {x,y:start+(final-start)*progress};
  }));
  const newIndex=counts[column]-1;
  for(let c=0;c<2;c++)for(const [i,a]of positions[c].entries())for(const [j,b]of positions[c+1].entries()){
    const born=(c===column&&i===newIndex)||(c+1===column&&j===newIndex);
    const alpha=born?smooth((t-.12)/.46):1;
    ctx.strokeStyle=study?'#415a77':'#0d1b2a';ctx.globalAlpha=alpha;
    ctx.lineWidth=study?2.4:1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  ctx.globalAlpha=1;
  const mother=positions[column][moving],daughter=positions[column][newIndex];
  const stretch=Math.sin(clamp((t-.035)/.55)*Math.PI);
  const childSize=.74+.26*smooth((t-.2)/.48);
  const neckSize=1-smooth((t-.39)/.18);
  neck(ctx,mother,daughter,radius*childSize,neckSize,colors[column]);
  positions.forEach((nodes,c)=>nodes.forEach((p,i)=>{
    const morph=c===column&&i>=moving;
    circle(ctx,p,radius*(c===column&&i===newIndex?childSize:1),morph?1+stretch*.15:1,colors[c]);
  }));
}
function animate(canvas,counts,column,duration,study,onFinish){
  let raf=0,closed=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start=performance.now();
  function draw(now){
    if(closed)return;
    const t=reduced?1:clamp((now-start)/duration);
    renderSplit(canvas,counts,column,t,study);
    if(t<1)raf=requestAnimationFrame(draw);else onFinish?.();
  }
  draw(start);
  return ()=>{closed=true;cancelAnimationFrame(raf)};
}
export function mountSplitStudy(container){
  const canvas=container.querySelector('canvas');
  const counts=[1,2,1];
  const button=container.querySelector('button');
  let cancel=()=>{},settled=false;
  function replay(){
    cancel();
    settled=false;
    cancel=animate(canvas,counts,1,2050,true,()=>{settled=true});
  }
  const resize=new ResizeObserver(()=>{
    if(settled)renderSplit(canvas,counts,1,1,true);
  });
  resize.observe(container);
  button.addEventListener('click',replay);
  canvas.addEventListener('click',replay);
  replay();
  return ()=>{
    cancel();resize.disconnect();
    button.removeEventListener('click',replay);
    canvas.removeEventListener('click',replay);
  };
}
export function mountBuilderMotion(frame){
  const doc=frame.contentDocument,win=frame.contentWindow,api=win.presentationDemo;
  if(!api?.counts)return ()=>{};
  const original=doc.querySelector('main canvas');
  let previous=api.counts(),stop=()=>{};
  function change(e){
    stop();
    const counts=e.detail.counts;
    if(!counts)return;
    const changes=counts.map((n,c)=>n-previous[c]);previous=counts.slice();
    const column=changes.indexOf(1);
    if(column<0||counts[column]<2||changes.some((d,c)=>c!==column&&d!==0)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const overlay=doc.createElement('canvas');
    // Mount outside <main> so the original CSS grid and the original canvas hit-testing stay intact.
    const box=original.getBoundingClientRect();
    const background=win.getComputedStyle(original).backgroundColor;
    overlay.setAttribute('aria-hidden','true');
    Object.assign(overlay.style,{position:'fixed',left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',maxWidth:'none',pointerEvents:'none',zIndex:'3',outline:'none',background});
    doc.body.append(overlay);
    const cancel=animate(overlay,counts,column,620,false,()=>overlay.remove());
    stop=()=>{cancel();overlay.remove()};
  }
  win.addEventListener('demochange',change);
  win.addEventListener('resize',clear);
  function clear(){stop()}
  return ()=>{stop();win.removeEventListener('demochange',change);win.removeEventListener('resize',clear)};
}
