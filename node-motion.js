// A daughter node borrows its parent's position and edges, then separates as the
// two new positions settle. Distances are in CSS pixels, including on Retina screens.
const colors=['#778da9','#415a77','#1b263b'];
const clamp=t=>Math.max(0,Math.min(t,1));
const smooth=t=>(t=clamp(t))*t*(3-2*t);
function renderSplit(canvas,counts,column,t){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const scale=Math.min(window.devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  }
  const ctx=canvas.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
  const radius=Math.min(w,h)*.087;
  const gap=Math.min(h*.49,radius*5.6);
  const progress=smooth(t);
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
    ctx.strokeStyle='#415a77';ctx.globalAlpha=alpha;
    ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  ctx.globalAlpha=1;
  positions.forEach((nodes,c)=>nodes.forEach(p=>{
    ctx.fillStyle=colors[c];
    ctx.beginPath();
    ctx.arc(p.x,p.y,radius,0,Math.PI*2);
    ctx.fill();
  }));
}
function animate(canvas,counts,column,duration,onFinish){
  let raf=0,closed=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start=performance.now();
  function draw(now){
    if(closed)return;
    const t=reduced?1:clamp((now-start)/duration);
    renderSplit(canvas,counts,column,t);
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
    cancel=animate(canvas,counts,1,1120,()=>{settled=true});
  }
  const resize=new ResizeObserver(()=>{
    if(settled)renderSplit(canvas,counts,1,1);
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
