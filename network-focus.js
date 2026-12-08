// Overlay the two selected layers on the real canvas, in its own CSS-pixel coordinates.
export function focusConnections(frame, host, note){
  const source=frame.contentDocument?.querySelector('main canvas');
  if(!source)return ()=>{};
  const layer=document.createElement('canvas');
  layer.className='connection-focus';layer.setAttribute('aria-hidden','true');host.append(layer);
  let raf=0,w=0,h=0,dpr=1;const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:820;
  function place(){
    const canvasBox=source.getBoundingClientRect(),frameBox=frame.getBoundingClientRect(),hostBox=host.getBoundingClientRect();
    const hostScaleX=hostBox.width/host.clientWidth,hostScaleY=hostBox.height/host.clientHeight;
    const sx=frameBox.width/(frame.clientWidth*hostScaleX),sy=frameBox.height/(frame.clientHeight*hostScaleY);
    const x=(frameBox.x-hostBox.x)/hostScaleX+canvasBox.x*sx,y=(frameBox.y-hostBox.y)/hostScaleY+canvasBox.y*sy;
    w=source.clientWidth;h=source.clientHeight;dpr=Math.min(window.devicePixelRatio||1,2);
    if(layer.width!==Math.round(w*dpr)||layer.height!==Math.round(h*dpr)){layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr)}
    Object.assign(layer.style,{left:x+'px',top:y+'px',width:canvasBox.width*sx+'px',height:canvasBox.height*sy+'px'});
    Object.assign(note.style,{left:(x+canvasBox.width*sx/3)+'px',top:(y+canvasBox.height*sy*.07)+'px',bottom:'auto'});
  }
  function draw(now){
    raf=0;
    const ctx=layer.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    ctx.lineWidth=2.35;ctx.strokeStyle='#2e6086';ctx.lineCap='round';
    const progress=Math.min(1,(now-start)/duration);
    const a=w/6,b=w/2, nodeY=i=>h/2+(i-1.5)*36;
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const step=Math.max(0,Math.min(1,progress*2-(i*4+j)/16));
      if(!step)continue;const from=nodeY(i),to=nodeY(j);
      const dx=b-a,dy=to-from,dist=Math.hypot(dx,dy),mx=16*dx/dist,my=16*dy/dist;
      ctx.beginPath();ctx.moveTo(a+mx,from+my);ctx.lineTo(a+mx+(dx-2*mx)*step,from+my+(dy-2*my)*step);ctx.stroke();
    }
    if(progress<1)raf=requestAnimationFrame(draw);
  }
  function reposition(){place();if(!raf)raf=requestAnimationFrame(draw)}
  const win=frame.contentWindow;win.addEventListener('scroll',reposition,{passive:true});
  const resize=new ResizeObserver(reposition);resize.observe(source);resize.observe(frame);resize.observe(host);reposition();
  return ()=>{cancelAnimationFrame(raf);win.removeEventListener('scroll',reposition);resize.disconnect();layer.remove();note.style.removeProperty('left');note.style.removeProperty('top');note.style.removeProperty('bottom')};
}
