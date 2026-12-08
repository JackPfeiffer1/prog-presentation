const pages = ['','home','neural','transformers','builder','walkthrough'];

/* The projector borrows the real page's elements and event handlers. The
   presentation stylesheet is attached only to the iframe's current document. */
export function mountSiteFraming(frame, slideIndex) {
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  const page = pages[slideIndex];
  if (!page || !doc?.body || !win) return {setBeat(){}, dispose(){}};
  const root = doc.documentElement;
  const style = doc.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('site/static/styles/projector.css', import.meta.url).href;
  root.dataset.projector = page;

  let redraw = 0;
  function scheduleDraw() {
    if (!redraw && active) redraw = requestAnimationFrame(() => { redraw = 0; refreshCanvases(); });
  }
  const observer = new ResizeObserver(scheduleDraw);
  const canvases = [...doc.querySelectorAll('canvas')];
  const paint = [win.drawInput, win.drawEmbedding, win.drawAttention, win.drawFeedForward, win.drawPrediction];
  const sizes = new WeakMap();
  let active = true;
  function refreshCanvases() {
    if (!active) return;
    if (page === 'builder') {
      const canvas = canvases[0];
      const key = canvas && canvas.clientWidth + '/' + canvas.clientHeight;
      if (canvas && key !== sizes.get(canvas)) {
        sizes.set(canvas,key);
        win.drawNetwork?.();
      }
      return;
    }
    if (page !== 'walkthrough') return;
    canvases.forEach((canvas, i) => {
      const width = canvas.clientWidth;
      if (!width || !paint[i]) return;
      const key = Math.round(width * Math.min(win.devicePixelRatio || 1, 3));
      if (sizes.get(canvas) === key) return;
      sizes.set(canvas, key);
      // Render the authored 200 × 100 scene at projector density with the same
      // original draw function and coordinate system.
      canvas.width = key;
      canvas.height = Math.round(key / 2);
      const ctx = canvas.getContext('2d');
      ctx.scale(canvas.width / 200, canvas.height / 100);
      ctx.font = '12px Arial';
      const logicalContext = new Proxy(ctx, {
        get(target, name) {
          if (name === 'canvas') return {width:200,height:100};
          const value = Reflect.get(target,name,target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
        set(target,name,value) { return Reflect.set(target,name,value,target); },
      });
      paint[i](logicalContext);
    });
  }
  for (const canvas of canvases) observer.observe(canvas);
  function setBeat(beat) {
    root.dataset.focus = String(beat);
    if (win.scrollX || win.scrollY) win.scrollTo({top:0,left:0,behavior:'instant'});
    scheduleDraw();
  }
  style.addEventListener('load', scheduleDraw, {once:true});
  doc.head.append(style);
  setBeat(0);
  return {
    setBeat,
    dispose({discard=false} = {}) {
      active=false;
      observer.disconnect();
      cancelAnimationFrame(redraw);
      if (discard) return;
      style.remove();
      delete root.dataset.projector;
      delete root.dataset.focus;
      if (page === 'builder') win.drawNetwork?.();
      if (page === 'walkthrough') {
        canvases.forEach((canvas,i) => {
          canvas.width=200;canvas.height=100;
          const ctx=canvas.getContext('2d');
          ctx.font='12px Arial';
          paint[i]?.(ctx);
        });
      }
    },
  };
}
