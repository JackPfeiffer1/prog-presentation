/* One physical assembly, one camera. The unchanged live iframe is the screen
   plane, so native browser painting, input and font rendering stay available. */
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

const screenOrigin = lidPoint(-DISPLAY_WIDTH/2, DISPLAY_HEIGHT+.38, .055);
const matrix = columns => 'matrix3d(' + columns.flat().map(n=>Number(n.toFixed(10))).join(',') + ')';

// Map a face from local texture pixels into the rig, whose resting screen is
// exactly the untransformed iframe rectangle (including on a 4:3 projector).
function modelMatrix(face, w, h) {
  const sx = w/DISPLAY_WIDTH, sy = h/DISPLAY_HEIGHT;
  const inRig = v => [v[0]*sx, dot(v,downLid)*sy, dot(v,lidNormal)*sx];
  const u = inRig(face.du), v = inRig(face.dv);
  const normal = norm(cross(u,v));
  return matrix([[...u,0],[...v,0],[...normal,0],[...inRig(sub(face.origin,screenOrigin)),1]]);
}

function cameraMatrix(camera, w, h) {
  const sx=w/DISPLAY_WIDTH;
  const origin = sub(screenOrigin,camera.eye);
  const reference = dot(origin,camera.forward);
  const centerDepth = dot(sub(screenCenter,camera.eye),camera.forward);
  function column(v, vertex=false) {
    const depth = dot(v,camera.forward);
    return [(camera.cx*depth+camera.fx*dot(v,camera.right))/reference,
      (camera.cy*depth-camera.fy*dot(v,camera.up))/reference,
      sx*((vertex?centerDepth:0)-depth),
      depth/reference];
  }
  return matrix([column(scale(xAxis,1/sx)),column(scale(downLid,DISPLAY_HEIGHT/h)),
    column(scale(lidNormal,1/sx)),column(origin,true)]);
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

const cameraTarget = [-.35, 3.36, -1.12];
const approachDirection = norm([-.37, .56, .91]);
const finalRange = 10.8;
const finalEye = add(screenCenter,scale(lidNormal,finalRange));
const holdMs = 790;
const travelMs = 2150;
const cameraSamples = 32;

function cameraAt(t, width, height, initialEye) {
  // Smootherstep leaves the wide shot and reaches the screen at zero velocity.
  const p = t*t*t*(t*(6*t-15)+10);
  const eye = lerp(initialEye,finalEye,p);
  const target = lerp(cameraTarget,screenCenter,p);
  const forward = norm(sub(target,eye));
  const right = norm(cross(forward,[0,1,0]));
  return {eye, forward, right, up:cross(right,forward), cx:width/2, cy:height/2,
    fx:mix(height*1.53,width*finalRange/DISPLAY_WIDTH,p),
    fy:mix(height*1.53,height*finalRange/DISPLAY_HEIGHT,p)};
}

export function mountLaptopPortal(sceneElement, viewportElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  // This ancestor is created with the iframe by mountSite. Nothing ever reparents
  // an iframe holding a loaded document.
  const rig = viewportElement.parentElement;
  const meshes = [];
  let world, observer, flight, tracks;
  let width=0, height=0, startTime, playing=false;

  function layer(className, origin, u, v, w, h, textureW, textureH) {
    const node = element('lp-plane '+className,rig);
    node.style.width = textureW+'px';
    node.style.height = textureH+'px';
    meshes.push({node,origin,du:scale(u,w/textureW),dv:scale(v,h/textureH)});
    return node;
  }

  function build() {
    world=element('lp-world');
    world.setAttribute('aria-hidden','true');
    sceneElement.insertBefore(world,rig);
    layer('lp-shadow',[-7.30,-.027,-4.36],xAxis,zAxis,14.77,9.8,1477,980);
    layer('lp-side-left',[-7.03,.36,-4.42],zAxis,down,9.55,.26,955,26);
    layer('lp-side-right',[7.03,.36,-4.42],zAxis,down,9.55,.26,955,26);
    layer('lp-front',[-7.03,.36,5.13],xAxis,down,14.06,.26,1406,26);
    const base=layer('lp-base',[-7.05,.38,-4.44],xAxis,zAxis,14.10,9.60,1410,960);
    addKeyboard(base);
    const lid=layer('lp-lid',lidPoint(-7.02,DISPLAY_HEIGHT+.71),xAxis,downLid,14.04,DISPLAY_HEIGHT+.71,1404,909);
    element('lp-lens',lid);
    element('lp-hairline',lid);
    for (const {node} of meshes) node.setAttribute('aria-hidden','true');
  }
  function cancelFlight() {
    if (!flight) return;
    flight.onfinish=null;
    flight.cancel();
    flight=undefined;
  }
  function animateRig() {
    cancelFlight();
    flight=rig.animate(tracks,{delay:holdMs,duration:travelMs,fill:'both',easing:'linear'});
    if (startTime!==null) flight.startTime=startTime;
    flight.onfinish=finish;
  }
  function fit(w,h) {
    if (!world||!w||!h||(w===width&&h===height)) return;
    width=w; height=h;
    for (const face of meshes) face.node.style.transform=modelMatrix(face,w,h);
    const initialEye=add(cameraTarget,scale(approachDirection,Math.max(29.4,34.5*h/w)));
    tracks=[];
    for (let i=0;i<=cameraSamples;i++) {
      const t=i/cameraSamples;
      tracks.push({offset:t,transform:cameraMatrix(cameraAt(t,w,h,initialEye),w,h)});
    }
    rig.style.transform=tracks[0].transform;
    if (playing) animateRig();
  }
  function prepare() {
    if (world||reduced.matches||!sceneElement.isConnected||!rig.classList.contains('lp-rig')) return;
    build();
    sceneElement.classList.add('lp-active','lp-awaiting');
    fit(sceneElement.clientWidth,sceneElement.clientHeight);
    observer=new ResizeObserver(([entry])=>fit(entry.contentRect.width,entry.contentRect.height));
    observer.observe(sceneElement);
  }
  function finish() {
    if (!world) return;
    cancelFlight();
    observer?.disconnect();
    world.remove(); world=undefined;
    for (const face of meshes) face.node.remove();
    meshes.length=0;
    rig.style.removeProperty('transform');
    width=height=0; playing=false;
    sceneElement.classList.add('lp-reset');
    sceneElement.classList.remove('lp-active','lp-awaiting');
    viewportElement.getBoundingClientRect();
    sceneElement.classList.remove('lp-reset');
  }
  function play() {
    if (playing) return;
    prepare();
    if (!world) return;
    sceneElement.classList.remove('lp-awaiting');
    startTime=document.timeline.currentTime;
    playing=true;
    animateRig();
  }
  return {prepare,play,finish,dispose:finish};
}
