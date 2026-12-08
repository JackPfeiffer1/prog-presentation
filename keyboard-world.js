import * as THREE from 'three';
import { makeCatPerformance, makeFinaleFilm } from './cat-finale.js';

const TAU = Math.PI * 2;
const rgb = value => new THREE.Color(value);
const vec = values => new THREE.Vector3(...values);
const rounded = (value, min, max) => Math.max(min, Math.min(max, value));

const layout = [
  [['esc', 1, 'ink'], ['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'], ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+'], ['delete', 2, 'slate'], ['production', 1, 'ink']],
  [['tab', 1.5, 'slate'], ...'QWERTYUIOP'.split(''), ['[', '{'], [']', '}'], ['\\', 1.5], ['main', 1, 'blue']],
  [['caps lock', 1.75, 'slate'], ...'ASDFGHJKL'.split(''), [';', ':'], ["'", '"'], ['return', 2.25, 'slate'], ['page up', 1, 'slate']],
  [['shift', 2.25, 'slate'], ...'ZXCVBNM'.split(''), [',', '<'], ['.', '>'], ['/', '?'], ['shift', 1.75, 'slate'], ['↑', 1, 'slate'], ['page down', 1, 'slate']],
  [['control', 1.25, 'slate'], ['option', 1.25, 'slate'], ['⌘', 1.25, 'slate'], [' ', 6.25], ['⌘', 1.25, 'slate'], ['fn', 1.75, 'slate'], ['←', 1, 'slate'], ['↓', 1, 'slate'], ['→', 1, 'slate']],
];
const keyColors = {
  paper: ['#d3d1c6', '#212e37'],
  slate: ['#475c70', '#f3f2e6'],
  ink: ['#273547', '#e0e1dd'],
  blue: ['#9db7cc', '#102638'],
};

function getKeys() {
  return layout.flatMap((row, r) => {
    let x = -8;
    return row.map((spec, col) => {
      const [name, detail = 1, color = 'paper'] = Array.isArray(spec) ? spec : [spec];
      const width = typeof detail === 'number' ? detail : 1;
      if (col === row.length - 1) x += .17;
      const key = {name, width, color, top: typeof detail === 'string' ? detail : '', x: x + width / 2, z: (r - 2) * 1.02, row: r};
      x += width;
      return key;
    });
  });
}

function canvasTexture(width, height, draw, color = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function buildAtlas(keys) {
  const cell = 192, cols = 8, rows = Math.ceil(keys.length / cols);
  const texture = canvasTexture(cell * cols, cell * rows, ctx => {
    for (const [i, key] of keys.entries()) {
      const [base, ink] = keyColors[key.color];
      const ox = i % cols * cell, oy = Math.floor(i / cols) * cell;
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(ox, oy, cell, cell);
      ctx.translate(ox + cell / 2, oy + cell / 2);
      ctx.scale(1 / key.width, 1);
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ink;
      const single = key.name.length === 1;
      const number = !!key.top;
      const size = single ? (number ? 35 : 48) : key.name === 'production' ? 20 : key.name.length < 5 ? 34 : 25;
      ctx.font = '500 ' + size + 'px Helvetica Neue, Arial, sans-serif';
      const centered = key.name === 'main' || key.name === 'production' || '←↑→↓'.includes(key.name);
      ctx.textAlign = centered ? 'center' : 'left';
      const tx = centered ? 0 : -cell * .29 * key.width;
      ctx.fillText(key.name, tx, centered ? 0 : key.top ? 17 : single ? -12 : 13);
      if (key.top) {
        ctx.font = '500 23px Helvetica Neue, Arial, sans-serif';
        ctx.fillText(key.top, tx + 1, -31);
      }
      ctx.restore();
    }
    // Fine, uneven pigmentation makes the PBT shoulders hold texture at macro distance.
    const swatch=ctx.getImageData(0,0,cell*cols,cell*rows);
    let seed=51002;
    for(let n=0;n<swatch.data.length;n+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const speckle=(seed/4294967296-.50)*7.5;
      for(let j=0;j<3;j++)swatch.data[n+j]+=speckle;
    }
    ctx.putImageData(swatch,0,0);
  });
  return {texture, rows, cols};
}

// Four corner arcs keep the dish grid aligned with the rounded skirt below it.
function footprint(width, depth, radius) {
  const points = [], corners = [[1, 1], [-1, 1], [-1,-1], [1,-1]];
  for (let c=0; c<4; c++) {
    for (let j=0; j<=5; j++) {
      const angle = (c + j / 5) * Math.PI / 2;
      points.push([corners[c][0] * (width / 2 - radius) + Math.cos(angle) * radius,
        corners[c][1] * (depth / 2 - radius) + Math.sin(angle) * radius]);
    }
    const last=points[points.length-1], next=(c+1)%4;
    const firstX=corners[next][0]*(width/2-radius)+Math.cos((c+1)*Math.PI/2)*radius;
    const firstZ=corners[next][1]*(depth/2-radius)+Math.sin((c+1)*Math.PI/2)*radius;
    for(let edge=1;edge<=6;edge++)points.push([THREE.MathUtils.lerp(last[0],firstX,edge/7),THREE.MathUtils.lerp(last[1],firstZ,edge/7)]);
  }
  return points;
}

function moldedKey(key, tile, atlas) {
  const points = [], uv = [], indices = [];
  const col = tile % atlas.cols, row = Math.floor(tile / atlas.cols);
  const baseW = key.width - .064, baseD = .956;
  const topW = baseW - .145, topD = .773;
  const lip = .432 + [ .056, .024, 0, .014, .03 ][key.row];
  const slope = [-.052,-.034,-.012,.025,.07][key.row];
  const dishY = (x,z) => {
    const across = Math.min(1, Math.abs(x * 2 / topW));
    const front = Math.min(1, Math.abs(z * 2 / topD));
    return lip + z * slope - .048 * (1 - across * across) * (1 - front * front);
  };
  const ring = (w,d,r,y,scale=1,top=false) => {
    for (const [xx,zz] of footprint(w,d,r)) {
      const x = xx * scale, z = zz * scale;
      points.push(x, top ? dishY(x,z) + y : y + z * slope, z);
      // The skirt samples the unprinted margin of its own key on the shared dye-sublimation atlas.
      const u = rounded(.5 + x / topW * .91, .015, .985);
      const v = rounded(.5 + z / topD * .91, .015, .985);
      uv.push((col + u) / atlas.cols, 1 - (row + v) / atlas.rows);
    }
  };
  ring(baseW-.028,baseD-.028,.105,0);
  ring(baseW,baseD,.119,.023);
  ring(baseW-.007,baseD-.007,.114,.07);
  ring(topW+.062,topD+.062,.113,lip-.08);
  ring(topW+.037,topD+.037,.107,lip-.028);
  ring(topW,topD,.098,0,1,true);
  for (const scale of [.84,.63,.42,.19]) ring(topW,topD,.098,0,scale,true);
  const sides=48, rings=points.length/3/sides;
  for (let r=0;r<rings-1;r++) for (let i=0;i<sides;i++) {
    const j=(i+1)%sides, a=r*sides+i, b=r*sides+j;
    indices.push(a,a+sides,b+sides, a,b+sides,b);
  }
  const center=points.length/3;
  points.push(0,dishY(0,0),0);
  uv.push((col+.5)/atlas.cols,1-(row+.5)/atlas.rows);
  for(let i=0;i<sides;i++) indices.push((rings-1)*sides+i,center,(rings-1)*sides+(i+1)%sides);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function roundBox(width, height, depth, radius, bevel = .015) {
  const s = new THREE.Shape(), w=width/2, d=depth/2, r=Math.min(radius,w,d);
  s.moveTo(-w+r,-d);
  s.lineTo(w-r,-d); s.quadraticCurveTo(w,-d,w,-d+r);
  s.lineTo(w,d-r); s.quadraticCurveTo(w,d,w-r,d);
  s.lineTo(-w+r,d); s.quadraticCurveTo(-w,d,-w,d-r);
  s.lineTo(-w,-d+r); s.quadraticCurveTo(-w,-d,-w+r,-d);
  const g = new THREE.ExtrudeGeometry(s, {depth:height,bevelEnabled:bevel>0,bevelSegments:3,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:7});
  g.rotateX(-Math.PI/2);
  g.translate(0,-height/2,0);
  return g;
}

function textureGrain(brushed = false) {
  let state = 23124;
  const random = () => {state = (Math.imul(state,1664525) + 1013904223) >>> 0; return state / 4294967296;};
  const t = canvasTexture(256,256,(ctx,w,h) => {
    const pixels=ctx.createImageData(w,h);
    for(let y=0;y<h;y++) {
      const vein=random()*50;
      for(let x=0;x<w;x++) {
        const lum = (brushed ? 95+vein+random()*17 : 85+random()*87);
        const ix=(y*w+x)*4;
        pixels.data[ix]=pixels.data[ix+1]=pixels.data[ix+2]=lum;
        pixels.data[ix+3]=255;
      }
    }
    ctx.putImageData(pixels,0,0);
  },false);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.repeat.set(brushed ? 1.35:12,brushed ? 1.35:12);
  return t;
}

// HDR studio softboxes are reflected in the machined bezel and the curved key shoulders.
function studioEnvironment(renderer) {
  const width=256, height=128, data=new Float32Array(width*height*4);
  const panels=[
    [[-.54,.75,.38], [.99,.96,.90], .87,.12,3.3],
    [[.64,.60,-.48], [.73,.83,1.0], .94,.05,3.5],
    [[.02,.99,-.08], [1,1,1], .89,.06,2.0],
  ].map(([dir,tint,threshold,soft,intensity])=>({dir:vec(dir).normalize(),tint,threshold,soft,intensity}));
  const dir=new THREE.Vector3();
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const lon=(x/width-.5)*TAU, lat=(y/height-.5)*Math.PI;
    dir.set(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon));
    const h=Math.max(0,dir.y), base=.11+.27*h, i=4*(y*width+x);
    data[i]=base*.92; data[i+1]=base; data[i+2]=base*1.13; data[i+3]=1;
    for(const p of panels) {
      const edge=THREE.MathUtils.smoothstep(dir.dot(p.dir),p.threshold,p.threshold+p.soft)*p.intensity;
      for(let j=0;j<3;j++) data[i+j]+=edge*p.tint[j];
    }
  }
  const src=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.FloatType);
  src.mapping=THREE.EquirectangularReflectionMapping; src.needsUpdate=true;
  const prefilter=new THREE.PMREMGenerator(renderer);
  const target=prefilter.fromEquirectangular(src);
  prefilter.dispose(); src.dispose(); return target;
}

function buildInstrument(scene,renderer) {
  const keys=getKeys(), special=keys.filter(k=>k.name==='main'||k.name==='production');
  const blanks=special.map(k=>({...k,name:' '})), atlas=buildAtlas([...keys,...blanks]);
  const box=(w,h,d,r,b,mat,x,y,z)=>{
    const mesh=new THREE.Mesh(roundBox(w,h,d,r,b),mat);
    mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true;
    scene.add(mesh); return mesh;
  };
  const std=(p)=>new THREE.MeshStandardMaterial(p);
  const grained=textureGrain(), brushed=textureGrain(true);
  const metal=std({color:'#b0bbbf',metalness:.88,roughness:.33,bumpMap:brushed,bumpScale:.008});
  const metalLip=std({color:'#d7ddde',metalness:.96,roughness:.20});
  const plate=std({color:'#25323a',metalness:.75,roughness:.38});
  const rubber=std({color:'#151d22',roughness:.81});
  const gasket=std({color:'#353e43',roughness:.69,metalness:.20});
  const env=studioEnvironment(renderer);
  scene.environment=env.texture;
  const textile=canvasTexture(160,160,(ctx,w,h)=>{
    const weave=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      const twist=Math.sin(x*Math.PI/2+Math.sin(y*Math.PI/8)*.8)*.6+Math.cos(y*Math.PI/2)*.4;
      weave.data[i]=22+twist*3;weave.data[i+1]=36+twist*4;weave.data[i+2]=45+twist*5;weave.data[i+3]=255;
    }
    ctx.putImageData(weave,0,0);
  });
  textile.wrapS=textile.wrapT=THREE.RepeatWrapping;textile.repeat.set(120,120);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(240,240),std({map:textile,roughness:.96,bumpMap:textile,bumpScale:.003}));
  floor.rotation.x=-Math.PI/2; floor.position.y=-.012; floor.receiveShadow=true; scene.add(floor);
  const shadowMap=canvasTexture(640,272,(ctx,w,h)=>{
    ctx.filter='blur(13px)';ctx.fillStyle='black';ctx.beginPath();
    ctx.roundRect(29,30,w-58,h-60,18);ctx.fill();
  });
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(18.4,7.42),new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.46,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.position.set(.03,-.004,-.17);scene.add(contact);

  for(const x of [-6.7,6.7]) for (const z of [-2.0,1.95]) box(1.2,.09,.54,.19,.018,rubber,x,.045,z);
  box(17.13,.18,6.26,.28,.045,metal,0,.232,-.23);
  box(17.15,.045,6.27,.28,.008,gasket,0,.399,-.23);
  box(17.19,.22,6.27,.29,.06,metal,0,.545,-.23);
  box(16.62,.022,5.26,.15,.016,metalLip,.075,.719,0);
  box(16.55,.036,5.21,.14,.008,plate,.075,.737,0);
  const housing=std({color:'#b5b6a9',metalness:.18,roughness:.46});
  const stem=std({color:'#68808c',metalness:.12,roughness:.41});
  const switches=new THREE.InstancedMesh(new THREE.BoxGeometry(.64,.14,.62),housing,keys.length);
  const stems=new THREE.InstancedMesh(new THREE.BoxGeometry(.22,.18,.19),stem,keys.length);
  const pose=new THREE.Matrix4();
  for(const [i,k] of keys.entries()) {
    switches.setMatrixAt(i,pose.makeTranslation(k.x,.79,k.z));
    stems.setMatrixAt(i,pose.makeTranslation(k.x,.84,k.z));
  }
  scene.add(switches,stems);
  const keyMat=std({map:atlas.texture,roughness:.48,metalness:.025,bumpMap:grained,bumpScale:.004});
  const pressable=[];
  for(const [i,k] of keys.entries()) {
    const mesh=new THREE.Mesh(moldedKey(k,i,atlas),keyMat);
    mesh.position.set(k.x,.845,k.z);
    mesh.castShadow=true; mesh.receiveShadow=true;
    mesh.userData={label:k.name,baseline:.845};
    if(special.includes(k)){
      const uv=mesh.geometry.getAttribute('uv');
      mesh.userData.legend={tile:i,blank:keys.length+special.indexOf(k),printed:uv.array.slice()};
    }
    scene.add(mesh); pressable.push(mesh);
    if(k.name==='F' || k.name==='J'){
      const ridge=new THREE.Mesh(roundBox(.17,.012,.024,.011,.003),std({color:'#d5d7d4',roughness:.56}));
      ridge.position.set(-.17,.43,.18); mesh.add(ridge);
    }
  }
  const screwMat=std({color:'#53616b',metalness:.9,roughness:.33});
  const screwHole=std({color:'#18252b',roughness:.62});
  for(const x of [-8.24,8.24]) for(const z of [-3.03,2.52]) {
    const head=new THREE.Mesh(new THREE.CylinderGeometry(.064,.064,.012,24),screwMat);
    head.position.set(x,.721,z); scene.add(head);
    const socket=new THREE.Mesh(new THREE.CylinderGeometry(.028,.028,.009,6),screwHole);
    socket.position.set(x,.730,z);socket.rotation.y=.27;scene.add(socket);
  }

  // Real low-profile hardware in the rear rail: sunk display, activity diodes and a USB-C lead.
  const displayX=6.68, displayZ=-2.96;
  box(2.54,.025,.44,.06,.011,gasket,displayX,.724,displayZ);
  const lcdCanvas=document.createElement('canvas'); lcdCanvas.width=600;lcdCanvas.height=100;
  const lcdTexture=new THREE.CanvasTexture(lcdCanvas);lcdTexture.colorSpace=THREE.SRGBColorSpace;lcdTexture.anisotropy=4;
  const display=new THREE.Mesh(new THREE.PlaneGeometry(2.44,.355),new THREE.MeshBasicMaterial({map:lcdTexture,toneMapped:false}));
  display.rotation.x=-Math.PI/2; display.position.set(displayX,.749,displayZ);scene.add(display);
  function writeDisplay(stage) {
    // Only reveal the two answers on their spoken beats; programmable key legends wake up with the display.
    for(const key of pressable){
      const legend=key.userData.legend;
      if(!legend)continue;
      const show=stage>=(key.userData.label==='main'?2:3);
      const tile=show?legend.tile:legend.blank;
      const dx=(tile%atlas.cols-legend.tile%atlas.cols)/atlas.cols;
      const dy=(Math.floor(legend.tile/atlas.cols)-Math.floor(tile/atlas.cols))/atlas.rows;
      const uv=key.geometry.getAttribute('uv');
      for(let i=0;i<uv.count;i++)uv.setXY(i,legend.printed[2*i]+dx,legend.printed[2*i+1]+dy);
      uv.needsUpdate=true;
    }
    const locked=stage===3;
    const ctx=lcdCanvas.getContext('2d');
    ctx.fillStyle='#14202a';ctx.fillRect(0,0,600,100);
    ctx.fillStyle=locked?'#c4d8df':'#9daad1';ctx.font='500 46px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(locked?'••••••••':stage===2?'main':'USB',300,52);
    for(let y=2;y<100;y+=4){ctx.fillStyle='rgba(10,23,30,0.13)';ctx.fillRect(0,y,600,1);}
    lcdTexture.needsUpdate=true;
  }
  writeDisplay(0);
  for(let i=0;i<3;i++){
    const led=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,.006,16),std({color:i===0?'#9bc3bd':'#40515a',emissive:i===0?'#416463':'#000000',roughness:.23}));
    led.position.set(4.71+i*.2,.723,-2.96);scene.add(led);
  }
  box(.73,.25,.63,.10,.02,gasket,-5.84,.44,-3.51);
  for(let j=0;j<5;j++) box(.38-j*.021,.14-j*.008,.045,.016,.005,rubber,-5.84,.43,-3.87-j*.07);
  const cordTex=canvasTexture(128,64,(ctx,w,h)=>{
    ctx.fillStyle='#28343e';ctx.fillRect(0,0,w,h);ctx.lineWidth=3;
    for(let x=-80;x<w+80;x+=11){ctx.strokeStyle='#47545a';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+44,h);ctx.stroke();ctx.strokeStyle='#1e2830';ctx.beginPath();ctx.moveTo(x,h);ctx.lineTo(x+44,0);ctx.stroke();}
  });
  cordTex.wrapS=cordTex.wrapT=THREE.RepeatWrapping;cordTex.repeat.set(38,1);
  const cablePath=new THREE.CatmullRomCurve3([[-5.84,.43,-4.09],[-5.86,.30,-4.55],[-5.95,.13,-5.15],[-6.55,.11,-5.88],[-8.25,.11,-6.2],[-11,.11,-5.75],[-16,.11,-7]].map(vec));
  const cable=new THREE.Mesh(new THREE.TubeGeometry(cablePath,92,.102,12,false),std({map:cordTex,roughness:.75}));
  cable.castShadow=true;scene.add(cable);

  const keyLight=new THREE.DirectionalLight('#fff2db',2.4);
  keyLight.position.set(-7,10,-3);keyLight.castShadow=true;
  keyLight.shadow.mapSize.set(1536,1536);
  Object.assign(keyLight.shadow.camera,{left:-11,right:11,top:7,bottom:-7,near:.2,far:26});
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.bias=-.0003;keyLight.shadow.normalBias=.012;keyLight.shadow.radius=3;
  scene.add(keyLight);
  const fill=new THREE.DirectionalLight('#c8d9ef',.68);fill.position.set(5,5,9);scene.add(fill);
  scene.add(new THREE.HemisphereLight('#d8e4e9','#283544',.70));
  return {keys:pressable,env,writeDisplay};
}

function focusPass(renderer) {
  const target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});
  target.depthTexture=new THREE.DepthTexture(1,1);
  const screen=new THREE.Scene(), lensCamera=new THREE.Camera();
  const material=new THREE.ShaderMaterial({
    depthWrite:false,depthTest:false,
    uniforms:{raw:{value:target.texture},depth:{value:target.depthTexture},pixel:{value:new THREE.Vector2()},nearClip:{value:.04},farClip:{value:130},focal:{value:8},aperture:{value:1},time:{value:0}},
    vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D raw, depth;
      uniform vec2 pixel;
      uniform float nearClip, farClip, focal, aperture, time;
      float depthAt(vec2 uv){
        float z=texture2D(depth,uv).x;
        return (nearClip*farClip)/(farClip-z*(farClip-nearClip));
      }
      void main(){
        float d=depthAt(vUv);
        float radius=clamp(abs(1.-focal/d)*aperture,0.,6.);
        vec3 c=texture2D(raw,vUv).rgb*2.;
        float weights=2.;
        for(int i=0;i<12;i++){
          float n=float(i);
          float angle=n*2.39996;
          vec2 offset=vec2(cos(angle),sin(angle))*sqrt((n+.5)/12.)*radius*pixel;
          vec2 sampleUv=clamp(vUv+offset,vec2(.0),vec2(1.));
          float weight=mix(.22,1.,smoothstep(-.30,.12,depthAt(sampleUv)-d));
          c+=texture2D(raw,sampleUv).rgb*weight; weights+=weight;
        }
        c/=weights;
        vec2 edge=vUv-.5;
        c*=1.-.21*dot(edge,edge);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const plane=new THREE.PlaneGeometry(2,2);
  screen.add(new THREE.Mesh(plane,material));
  return {
    resize(w,h){target.setSize(w,h);material.uniforms.pixel.value.set(1/w,1/h);},
    render(scene,cam,focal,aperture){
      material.uniforms.focal.value=focal;material.uniforms.aperture.value=aperture;
      renderer.setRenderTarget(target);renderer.render(scene,cam);
      renderer.setRenderTarget(null);renderer.render(screen,lensCamera);
    },
    dispose(){target.dispose();material.dispose();plane.dispose();},
  };
}

const shots=[
  {eye:[3.1,12.4,14.9],look:[.12,.32,-.40],fov:35,blur:1.1},
  {eye:[-2.60,2.30,1.72],look:[1.20,1.14,-.55],fov:48,blur:3.7},
  {eye:[8.83,3.25,2.15],look:[7.61,1.18,-.99],fov:35,blur:4.1},
  {eye:[8.02,4.46,.08],look:[7.36,.98,-2.27],fov:34,blur:3.8},
];

function fallback(host) {
  const photo=document.createElement('img');
  photo.alt='A close-up of the custom keyboard.';
  photo.style.cssText='width:100%;height:100%;display:block;object-fit:cover;user-select:none';
  host.append(photo);
  return {setBeat(n){photo.src=new URL('./assets/keyboard/view-'+rounded(Math.round(n),0,3)+'.jpg',import.meta.url).href;},
    dispose(){photo.remove();}};
}

/** A portable 65% keyboard. All scene resources are local, including the photographic fallback frames. */
export function mountKeyboard(container) {
  const host=document.createElement('div');
  host.style.cssText='width:100%;height:100%;position:relative;overflow:hidden;background:#263847;touch-action:pan-y';
  container.append(host);
  const film=makeFinaleFilm(host);
  let renderer;
  try {renderer=new THREE.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance'});}
  catch {
    const stills=fallback(host); stills.setBeat(0);
    let timer=0;
    return {setBeat(n){clearTimeout(timer);film.clear();stills.setBeat(n);if(n===3)timer=setTimeout(()=>film.showEntrance(),80);},
      dispose(){clearTimeout(timer);stills.dispose();film.dispose();host.remove();}};
  }
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.88;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  const canvas=renderer.domElement;
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:pan-y';
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Three-dimensional mechanical keyboard; drag to look around or press individual keys.');
  host.append(canvas);
  const scene=new THREE.Scene();
  scene.background=rgb('#1b2c39');
  scene.fog=new THREE.FogExp2('#1b2c39',.023);
  const camera=new THREE.PerspectiveCamera(35,1,.04,130);
  const instrument=buildInstrument(scene,renderer);
  // Keep the direct color-managed path for GPUs without filterable HDR/depth attachments.
  const post=renderer.extensions.has('EXT_color_buffer_float')?focusPass(renderer):null;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eye=vec(shots[0].eye), look=vec(shots[0].look);
  let fov=shots[0].fov, blur=shots[0].blur, beat=0, transition=null;
  let raf=0,dead=false,stills=null,visible=true,drag=null,suppressClick=false,prev=performance.now();
  const pointer=new THREE.Vector2(), targetPointer=new THREE.Vector2(), rotation=new THREE.Vector2(), targetRotation=new THREE.Vector2();
  const relative=new THREE.Vector3(), offset=new THREE.Vector3();
  const axisY=new THREE.Vector3(0,1,0), axisX=new THREE.Vector3(1,0,0);
  const ray=new THREE.Raycaster(),hitPos=new THREE.Vector2();
  let w=0,h=0;
  const cat=makeCatPerformance({scene,host,keys:instrument.keys,requestFrame:schedule,reduced,film});
  let lostTimer=0;

  function resize(){
    w=host.clientWidth;h=host.clientHeight;
    if(!w||!h)return;
    const dpi=rounded(window.devicePixelRatio||1,.8,1.5);
    renderer.setPixelRatio(dpi);renderer.setSize(w,h,false);
    post?.resize(Math.round(dpi*w),Math.round(dpi*h));
    camera.aspect=w/h;
    render(performance.now());
  }
  function setBeat(n){
    const next=rounded(Math.round(n),0,3);
    if(stills){
      clearTimeout(lostTimer);beat=next;stills.setBeat(next);film.clear();
      if(next===3)lostTimer=setTimeout(()=>film.showEntrance(),80);
      return;
    }
    if(next===beat)return;
    const target=shots[next],distance=Math.abs(beat-next);
    const from=eye.clone(),to=vec(target.eye),toLook=vec(target.look);
    const bend=from.clone().lerp(to,.51);
    // The established frame drops to key height before the macro camera travels down the aisle.
    if(beat===0&&next===1)bend.set(-3.8,5.0,6.3);
    else if(beat===1&&next===2)bend.set(5.2,2.82,2.96);
    else if(distance>1)bend.y+=1.35;
    transition={start:performance.now(),duration:reduced?1:next===1?1500:next===2?1400:980,
      from,to,bend,fromLook:look.clone(),toLook,fromFov:fov,toFov:target.fov,fromBlur:blur,toBlur:target.blur};
    if(beat===1&&next===2&&!reduced){
      transition.duration=1920;
      // Both curves enter the physical gap between the home and shift rows before rising to the branch key.
      transition.travel=new THREE.CatmullRomCurve3([from,vec([-1.75,1.66,.55]),vec([.2,1.18,.51]),vec([3.50,1.22,.51]),vec([6.2,2.55,.73]),to]);
      transition.aim=new THREE.CatmullRomCurve3([look.clone(),vec([1.6,1.33,.49]),vec([3.6,1.29,.51]),vec([6.0,1.30,.51]),vec([7.50,1.30,-.65]),toLook]);
    }
    beat=next;
    cat.setBeat(next);
    renderer.shadowMap.needsUpdate=true;
    targetRotation.set(0,0);
    instrument.writeDisplay(next);
    if(next>=2){
      const key=instrument.keys.find(k=>k.userData.label===(next===2?'main':'production'));
      key.userData.pressAt=performance.now()+(reduced?0:next===2?850:500);
    }
    schedule();
  }
  function render(now){
    if(!w||!h||dead||stills||!visible||document.hidden)return;
    const dt=rounded((now-prev)/1000,0,.07);prev=now;
    if(transition){
      const t=rounded((now-transition.start)/transition.duration,0,1);
      const e=t*t*t*(t*(6*t-15)+10);
      eye.copy(transition.from).multiplyScalar((1-e)*(1-e)).addScaledVector(transition.bend,2*(1-e)*e).addScaledVector(transition.to,e*e);
      look.lerpVectors(transition.fromLook,transition.toLook,e);
      if(transition.travel){transition.travel.getPoint(e,eye);transition.aim.getPoint(e,look);}
      fov=THREE.MathUtils.lerp(transition.fromFov,transition.toFov,e);
      blur=THREE.MathUtils.lerp(transition.fromBlur,transition.toBlur,e);
      if(t===1)transition=null;
    }
    const feline=cat.sample(now,eye,look);
    if(feline?.fov!==undefined){fov=feline.fov;blur=feline.blur;}
    if(feline?.moved)renderer.shadowMap.needsUpdate=true;
    const ease=1-Math.exp(-dt*8);
    pointer.lerp(targetPointer,ease);rotation.lerp(targetRotation,ease);
    relative.copy(eye).sub(look);
    const orbitX=reduced?0:pointer.x*.015+rotation.x;
    const orbitY=reduced?0:pointer.y*.009+rotation.y;
    offset.copy(relative).applyAxisAngle(axisY,orbitX).applyAxisAngle(axisX,orbitY);
    camera.position.copy(look).add(offset);camera.position.y=Math.max(1.12,camera.position.y);
    camera.lookAt(look);
    const ideal=1.63;
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(fov)/2)*Math.max(1,ideal/camera.aspect)));
    camera.updateProjectionMatrix();
    let pressing=false;
    for(const k of instrument.keys){
      const at=k.userData.pressAt;
      if(at===undefined)continue;
      const elapsed=now-at;
      if(elapsed>500){delete k.userData.pressAt;k.position.y=k.userData.baseline;renderer.shadowMap.needsUpdate=true;continue;}
      pressing=true;
      if(elapsed>=0)renderer.shadowMap.needsUpdate=true;
      k.position.y=k.userData.baseline-(elapsed<0?0:.13*Math.sin(rounded(elapsed/420,0,1)*Math.PI)**2);
    }
    if(post)post.render(scene,camera,camera.position.distanceTo(look),blur);
    else renderer.render(scene,camera);
    if(transition||pressing||feline?.active||pointer.distanceToSquared(targetPointer)>1e-6||rotation.distanceToSquared(targetRotation)>1e-6)schedule();
  }
  function schedule(){
    if(raf||dead||!visible||stills)return;
    raf=requestAnimationFrame(now=>{raf=0;render(now);});
  }
  function onMove(e){
    const rect=canvas.getBoundingClientRect();
    targetPointer.set(2*(e.clientX-rect.left)/Math.max(1,rect.width)-1,2*(e.clientY-rect.top)/Math.max(1,rect.height)-1);
    if(drag){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.abs(dx)+Math.abs(dy)>6)suppressClick=true;
      targetRotation.set(rounded(drag.rx-dx/Math.max(1,w)*1.5,-.46,.46),rounded(drag.ry-dy/Math.max(1,h)*.6,-.13,.19));
    }
    schedule();
  }
  function onPress(e){
    if(e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,rx:targetRotation.x,ry:targetRotation.y};
    suppressClick=false;
    canvas.setPointerCapture?.(e.pointerId);
  }
  function onRelease(e){
    if(!drag)return;drag=null;
    if(suppressClick)return;
    const rect=canvas.getBoundingClientRect();
    hitPos.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    ray.setFromCamera(hitPos,camera);
    const hit=ray.intersectObjects(instrument.keys,false)[0];
    if(hit){hit.object.userData.pressAt=performance.now();schedule();}
  }
  function onLeave(){if(!drag)targetPointer.set(0,0);schedule();}
  function cancelDrag(){drag=null;}
  function observeDocument(){if(!document.hidden)schedule();}
  function onLoss(e){e.preventDefault();if(!stills&&!dead){canvas.style.display='none';stills=fallback(host);stills.setBeat(beat);if(beat===3)lostTimer=setTimeout(()=>film.showEntrance(),80);}}
  canvas.addEventListener('pointermove',onMove);
  canvas.addEventListener('pointerdown',onPress);
  canvas.addEventListener('pointerup',onRelease);
  canvas.addEventListener('pointercancel',cancelDrag);
  canvas.addEventListener('pointerleave',onLeave);
  canvas.addEventListener('webglcontextlost',onLoss);
  document.addEventListener('visibilitychange',observeDocument);
  const dimensions=new ResizeObserver(resize);dimensions.observe(host);
  const presence=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)schedule();});presence.observe(host);
  resize();schedule();
  return {
    setBeat,
    dispose(){
      dead=true;clearTimeout(lostTimer);cat.dispose();film.dispose();cancelAnimationFrame(raf);dimensions.disconnect();presence.disconnect();
      document.removeEventListener('visibilitychange',observeDocument);
      canvas.removeEventListener('webglcontextlost',onLoss);
      const geometries=new Set(),materials=new Set(),textures=new Set();
      scene.traverse(obj=>{if(obj.geometry)geometries.add(obj.geometry);if(obj.material)materials.add(obj.material);obj.shadow?.dispose();});
      for(const m of materials){for(const t of Object.values(m))if(t?.isTexture)textures.add(t);m.dispose();}
      textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());instrument.env.dispose();post?.dispose();
      renderer.dispose();renderer.forceContextLoss();stills?.dispose();host.remove();
    },
  };
}
