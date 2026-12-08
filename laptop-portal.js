/* The desk, chassis and the unchanged live iframe share one perspective camera.
   Each flat surface is projected from its real origin and in-plane axes. */
const DISPLAY_WIDTH = 13.4;
const DISPLAY_HEIGHT = 8.375;
const tilt = 13 * Math.PI / 180;
const upLid = [0, Math.cos(tilt), -Math.sin(tilt)];
const lidNormal = [0, Math.sin(tilt), Math.cos(tilt)];
const hinge = [0, 0.54, -4.08];
const scale = (v, k) => v.map(n => n * k);
const add = (a, b) => a.map((n, i) => n + b[i]);
const sub = (a, b) => a.map((n, i) => n - b[i]);
const dot = (a, b) => a.reduce((s, n, i) => s + n * b[i], 0);
const norm = v => scale(v, 1 / Math.hypot(...v));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, p) => a + (b-a) * p;
const lerp = (a, b, p) => a.map((n, i) => mix(n, b[i], p));
const xAxis = [1,0,0];
const zAxis = [0,0,1];
const down = [0,-1,0];
const downLid = scale(upLid, -1);
const screenCenter = add(add(hinge, scale(upLid, DISPLAY_HEIGHT/2 + 0.38)), scale(lidNormal, 0.055));

function lidPoint(x, height, front = 0) {
  return add(add(add(hinge, [x,0,0]), scale(upLid, height)), scale(lidNormal, front));
}

function projectPlane(origin, du, dv, camera) {
  const relative = sub(origin, camera.eye);
  const div = dot(relative, camera.forward);
  function column(v) {
    const depth = dot(v, camera.forward);
    return [(camera.cx*depth + camera.fx*dot(v,camera.right))/div,
      (camera.cy*depth - camera.fy*dot(v,camera.up))/div, 0, depth/div];
  }
  const m = [...column(du), ...column(dv), 0,0,1,0, ...column(relative)];
  return 'matrix3d(' + m.map(n => Number(n.toFixed(9))).join(',') + ')';
}

const keyboardRows = [
  [['esc',1.4], 'F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12',['◉',1.2]],
  ['~','1','2','3','4','5','6','7','8','9','0','–','=','delete'],
  [['tab',1.42],'Q','W','E','R','T','Y','U','I','O','P','[',']',['\\',1.3]],
  [['caps lock',1.79],'A','S','D','F','G','H','J','K','L',';','\'',['return',2.05]],
  [['shift',2.26],'Z','X','C','V','B','N','M',',','.','/',['shift',2.5]],
  [['fn',1],['control',1.12],['option',1.13],['command',1.44],['',5.62],['command',1.44],['option',1.12],['◀',.84],['▲\n▼',.8],['▶',.84]],
];

function element(className, parent) {
  const el = document.createElement('div');
  el.className = className;
  if (parent) parent.append(el);
  return el;
}

function addKeyboard(deck) {
  const board = element('lp-keywell',deck);
  for (const [r,row] of keyboardRows.entries()) {
    const line = element('lp-keyrow',board);
    if (!r) line.classList.add('lp-function-row');
    for (const item of row) {
      const [label,weight] = Array.isArray(item) ? item : [item, item==='delete'?1.66:1];
      const key = element('lp-key',line);
      key.style.flexGrow = weight;
      if (label.length>2 || r===0) key.classList.add('lp-modifier');
      if (label==='caps lock') key.classList.add('lp-caps');
      if (label==='◉') key.classList.add('lp-power');
      if (label.startsWith('▲')) key.classList.add('lp-arrows');
      const legend = element('lp-legend',key); legend.textContent = label;
    }
  }
  element('lp-speaker lp-speaker-l',deck);
  element('lp-speaker lp-speaker-r',deck);
  element('lp-trackpad',deck);
  element('lp-hinge',deck);
  element('lp-thumb',deck);
}

let weaveImage;
function deskWeave() {
  if (weaveImage) return weaveImage;
  const tile = document.createElement('canvas');
  const size = 160;
  tile.width = tile.height = size;
  const ctx = tile.getContext('2d');
  const pixels = ctx.createImageData(size, size);
  let state = 18531;
  for (let y=0;y<size;y++) {
    for (let x=0;x<size;x++) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      const value = 117 + (state / 4294967296 - .5) * 28 +
        (x%4===0 ? 8 : 0) - (y%4===1 ? 9 : 0);
      const i = 4*(y*size+x);
      pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = value;
      pixels.data[i+3] = 255;
    }
  }
  ctx.putImageData(pixels,0,0);
  weaveImage = 'url(' + tile.toDataURL() + ')';
  return weaveImage;
}

export function mountLaptopPortal(sceneElement, viewportElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0;
  let world;
  let observer;
  let started = 0;
  let running = false;
  let cachedTime = 0;
  const meshes = [];
  const restStyle = viewportElement.getAttribute('style');
  function layer(className, origin, u, v, w, h, textureW, textureH) {
    const node = element('lp-plane '+className, world);
    node.style.width = textureW+'px';
    node.style.height = textureH+'px';
    meshes.push({node, origin, du:scale(u,w/textureW), dv:scale(v,h/textureH)});
    return node;
  }

  function build() {
    world = element('lp-world');
    world.style.setProperty('--lp-weave',deskWeave());
    world.setAttribute('aria-hidden','true');
    sceneElement.insertBefore(world, viewportElement);
    sceneElement.classList.add('lp-active');
    layer('lp-shadow', [-7.30,-.027,-4.36], xAxis,zAxis,14.77,9.8,1477,980);
    layer('lp-side-left', [-7.03,.36,-4.42], zAxis,down,9.55,.26,955,26);
    layer('lp-side-right', [7.03,.36,-4.42], zAxis,down,9.55,.26,955,26);
    layer('lp-front', [-7.03,.36,5.13], xAxis,down,14.06,.26,1406,26);
    const base = layer('lp-base',[-7.05,.38,-4.44],xAxis,zAxis,14.10,9.60,1410,960);
    addKeyboard(base);
    const lid = layer('lp-lid',lidPoint(-7.02,DISPLAY_HEIGHT+.71),xAxis,downLid,14.04,DISPLAY_HEIGHT+.71,1404,909);
    element('lp-lens',lid);
    const hairline = element('lp-hairline',lid); hairline.setAttribute('aria-hidden','true');
  }

  function draw(elapsed) {
    const w = sceneElement.clientWidth, h = sceneElement.clientHeight;
    if (!w || !h) return;
    const t = Math.max(0, Math.min(1,(elapsed-790)/2150));
    // Smootherstep makes both the initial hold and full-frame landing stationary.
    const progress = t*t*t*(t*(6*t-15)+10);
    const yRatio = h/w;
    const initialLook = [-.35, 3.36, -1.12];
    const initialDirection = norm([-0.37,.56,.91]);
    const focal = h*1.53;
    const range = Math.max(29.4,34.5*yRatio);
    const initialEye = add(initialLook,scale(initialDirection,range));
    const finalRange = 10.8;
    const finalEye = add(screenCenter,scale(lidNormal,finalRange));
    const eye = lerp(initialEye,finalEye,progress);
    const look = lerp(initialLook,screenCenter,progress);
    const forward = norm(sub(look,eye)), right = norm(cross(forward,[0,1,0])), up = cross(right,forward);
    const camera = {eye, forward, right, up, cx:w*.5, cy:h*.5,
      fx:mix(focal,w*finalRange/DISPLAY_WIDTH,progress),
      fy:mix(focal,h*finalRange/DISPLAY_HEIGHT,progress)};
    for (const mesh of meshes) {
      mesh.node.style.transform = projectPlane(mesh.origin,mesh.du,mesh.dv,camera);
    }
    // Keep the CSS page at its native width, including inside the miniature.
    // Its available height tracks the physical screen as the camera squares up.
    const vh = w*DISPLAY_HEIGHT/DISPLAY_WIDTH * camera.fy/camera.fx;
    viewportElement.style.height = vh+'px';
    viewportElement.style.transform = projectPlane(lidPoint(-DISPLAY_WIDTH/2,DISPLAY_HEIGHT+.38,.055),
      scale(xAxis,DISPLAY_WIDTH/w),scale(downLid,DISPLAY_HEIGHT/vh),camera);
    cachedTime = elapsed;
  }

  function animate(now) {
    if (!running) return;
    const elapsed = now-started;
    draw(Math.min(elapsed,2940));
    if (elapsed>=2940) finish(); else raf=requestAnimationFrame(animate);
  }

  function finish() {
    if (!world) return;
    running=false; cancelAnimationFrame(raf); observer?.disconnect();
    world.remove();world=undefined;meshes.length=0;
    sceneElement.classList.add('lp-reset');
    sceneElement.classList.remove('lp-active');
    if (restStyle===null) viewportElement.removeAttribute('style');
    else viewportElement.setAttribute('style',restStyle);
    // Commit the untransformed box before restoring the deck's mobile transitions.
    viewportElement.getBoundingClientRect();
    sceneElement.classList.remove('lp-reset');
  }
  function play() {
    finish();
    if (reduced.matches || !sceneElement.isConnected) return;
    build(); draw(0); running=true; started=performance.now();
    observer=new ResizeObserver(()=>{if(running)draw(cachedTime);});observer.observe(sceneElement);
    raf=requestAnimationFrame(animate);
  }
  return {play,finish,dispose:finish};
}
