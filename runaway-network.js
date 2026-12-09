// Keep existing connections on the canvas. Each new neuron only draws the
// edges it introduces, even when the graph reaches 131,072 connections.
export function mountRunaway(host) {
  const canvas=host.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const total=host.querySelector('[data-nodes]');
  const links=host.querySelector('[data-links]');
  const started=performance.now();
  const y=[];
  let drawn=0, width=0, height=0;

  function paint() {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w||!h)return;
    if(width!==w||height!==h){
      width=w;height=h;drawn=0;y.length=0;
      const density=Math.min(devicePixelRatio,2);
      canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    }
    const count=Math.min(256,Math.floor(2**Math.min(8,(performance.now()-started)/1250)));
    if(count===drawn)return;
    const x=[.09*w,.5*w,.91*w];
    for(let i=drawn;i<count;i++){
      const row=2**Math.floor(Math.log2(i+1));
      y[i]=12+(h-24)*(2*(i+1-row)+1)/(2*row);
      ctx.beginPath();
      for(let j=0;j<=i;j++){
        for(let c=0;c<2;c++){
          ctx.moveTo(x[c],y[i]);ctx.lineTo(x[c+1],y[j]);
          if(j!==i){ctx.moveTo(x[c],y[j]);ctx.lineTo(x[c+1],y[i]);}
        }
      }
      ctx.strokeStyle='rgba(119,159,190,'+Math.max(.018,.68/Math.sqrt(i+1))+')';
      ctx.lineWidth=.85;ctx.stroke();
    }
    for(let c=0;c<3;c++){
      ctx.fillStyle=['#b3c7da','#8daaca','#d4e5e9'][c];
      for(let i=drawn;i<count;i++){
        ctx.beginPath();ctx.arc(x[c],y[i],Math.max(1.4,7/Math.sqrt(1+i*.06)),0,2*Math.PI);ctx.fill();
      }
    }
    drawn=count;total.textContent=3*count;links.textContent=(2*count*count).toLocaleString('en-US');
    if(count===256)clearInterval(timer);
  }
  const timer=setInterval(paint,90);
  const resize=new ResizeObserver(paint);
  resize.observe(canvas);paint();
  return ()=>{clearInterval(timer);resize.disconnect()};
}
