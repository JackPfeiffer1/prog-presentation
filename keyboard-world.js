import * as THREE from 'three';
import { makeCatPerformance, prepareCat } from './cat-finale.js';
import { makeFinaleFilm, mountKeyboardPlayback } from './keyboard-playback.js';
import { loadInstrument } from './assets/keyboard/stage-assets.js';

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

function buildInstrument(scene,{pack,images}) {
  const {meta}=pack;
  const textures=meta.textures.map((record,i)=>{
    const t=new THREE.Texture(images[i]);
    t.colorSpace=record.space;t.repeat.fromArray(record.repeat);
    t.wrapS=record.wrapS;t.wrapT=record.wrapT;t.anisotropy=record.aniso;t.needsUpdate=true;
    return t;
  });
  const materials=meta.materials.map(({basic,opts,map,bump})=>{
    const params={...opts,color:new THREE.Color(...opts.color)};
    if(opts.emissive)params.emissive=new THREE.Color(...opts.emissive);
    if(map!==null)params.map=textures[map];
    if(bump!==null)params.bumpMap=textures[bump];
    return basic?new THREE.MeshBasicMaterial(params):new THREE.MeshStandardMaterial(params);
  });
  const env=new THREE.DataTexture(pack.arrays[meta.env.buffer],meta.env.w,meta.env.h,THREE.RGBAFormat,THREE.HalfFloatType);
  env.mapping=THREE.CubeUVReflectionMapping;env.minFilter=env.magFilter=THREE.LinearFilter;
  env.colorSpace=THREE.LinearSRGBColorSpace;env.needsUpdate=true;scene.environment=env;

  // Static meshes with matching material and shadow settings share a single draw.
  for(const {mat,cast,receive,geo} of meta.static){
    const mesh=new THREE.Mesh(pack.geometry(geo),materials[mat]);
    mesh.castShadow=cast;mesh.receiveShadow=receive;scene.add(mesh);
  }
  const keyMat=materials[meta.keyMat];
  keyMat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 atlasOffset;\n'+shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv+=atlasOffset; vBumpMapUv+=mat2(bumpMapTransform)*atlasOffset;');
  };
  const keys=getKeys(),groups=new Map(),caps=[],pressable=[],legends=[],pose=new THREE.Matrix4(),color=new THREE.Color();
  const ridgeGeometry=pack.geometry(meta.ridge.geo);
  for(const [i,k] of keys.entries()){
    const shape=k.row+'x'+k.width;
    if(!groups.has(shape))groups.set(shape,[]);
    const key={position:new THREE.Vector3(k.x,.845,k.z),shade:1,tile:i,
      userData:{label:k.name,baseline:.845},lastY:NaN,lastShade:NaN};
    if(k.name==='main'||k.name==='production'){
      key.blank=keys.length+legends.length;legends.push(key);
    }
    if(k.name==='F'||k.name==='J'){
      key.ridge=new THREE.Mesh(ridgeGeometry,materials[meta.ridge.mat]);
      scene.add(key.ridge);
    }
    groups.get(shape).push(key);pressable.push(key);
  }
  for(const [shape,members] of groups){
    const geometry=pack.geometry(meta.caps[shape]);
    const tile=new THREE.InstancedBufferAttribute(new Float32Array(members.length*2),2);
    geometry.setAttribute('atlasOffset',tile);
    const batch=new THREE.InstancedMesh(geometry,keyMat,members.length);
    batch.castShadow=true;batch.receiveShadow=true;batch.userData.keys=members;
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    members.forEach((key,index)=>{
      key.batch=batch;key.index=index;
      tile.setXY(index,(key.tile%meta.cols)/meta.cols,-Math.floor(key.tile/meta.cols)/meta.rows);
    });
    caps.push(batch);scene.add(batch);
  }
  function syncKeys(){
    for(const k of pressable){
      const {position:p,batch,index}=k;
      if(k.lastY!==p.y){
        batch.setMatrixAt(index,pose.makeTranslation(p.x,p.y,p.z));batch.instanceMatrix.needsUpdate=true;
        if(k.ridge)k.ridge.position.set(p.x-.17,p.y+.43,p.z+.18);
        k.lastY=p.y;
      }
      if(k.lastShade!==k.shade){
        batch.setColorAt(index,color.setScalar(k.shade));batch.instanceColor.needsUpdate=true;k.lastShade=k.shade;
      }
    }
  }
  syncKeys();
  const lcdCanvas=document.createElement('canvas');lcdCanvas.width=600;lcdCanvas.height=100;
  const lcdTexture=new THREE.CanvasTexture(lcdCanvas);lcdTexture.colorSpace=THREE.SRGBColorSpace;lcdTexture.anisotropy=4;
  const display=new THREE.Mesh(new THREE.PlaneGeometry(2.44,.355),new THREE.MeshBasicMaterial({map:lcdTexture,toneMapped:false}));
  display.rotation.x=-Math.PI/2;display.position.set(6.68,.749,-2.96);scene.add(display);
  function writeDisplay(stage){
    for(const key of legends){
      const show=stage>=(key.userData.label==='main'?2:3),id=show?key.tile:key.blank;
      const uv=key.batch.geometry.getAttribute('atlasOffset');
      uv.setXY(key.index,(id%meta.cols)/meta.cols,-Math.floor(id/meta.cols)/meta.rows);uv.needsUpdate=true;
    }
    const ctx=lcdCanvas.getContext('2d');
    ctx.fillStyle='#14202a';ctx.fillRect(0,0,600,100);
    ctx.fillStyle=stage===3?'#c4d8df':'#9daad1';ctx.font='500 46px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(stage===3?'••••••••':stage===2?'main':'USB',300,52);
    for(let y=2;y<100;y+=4){ctx.fillStyle='rgba(10,23,30,0.13)';ctx.fillRect(0,y,600,1);}
    lcdTexture.needsUpdate=true;
  }
  writeDisplay(0);
  const keyLight=new THREE.DirectionalLight('#fff2db',2.4);
  keyLight.position.set(-7,10,-3);keyLight.castShadow=true;
  keyLight.shadow.mapSize.set(1536,1536);
  Object.assign(keyLight.shadow.camera,{left:-11,right:11,top:7,bottom:-7,near:.2,far:26});
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.bias=-.0003;keyLight.shadow.normalBias=.012;keyLight.shadow.radius=3;
  scene.add(keyLight);
  const fill=new THREE.DirectionalLight('#c8d9ef',.68);fill.position.set(5,5,9);scene.add(fill);
  scene.add(new THREE.HemisphereLight('#d8e4e9','#283544',.70));
  return {keys:pressable,caps,env,writeDisplay,syncKeys};
}

function focusPass(renderer) {
  const target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});
  target.depthTexture=new THREE.DepthTexture(1,1);
  const screen=new THREE.Scene(), lensCamera=new THREE.Camera();
  const material=new THREE.ShaderMaterial({
    depthWrite:false,depthTest:false,
    uniforms:{raw:{value:target.texture},depth:{value:target.depthTexture},pixel:{value:new THREE.Vector2()},sourceScale:{value:new THREE.Vector2(1,1)},nearClip:{value:.04},farClip:{value:130},focal:{value:8},aperture:{value:1},time:{value:0}},
    vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D raw, depth;
      uniform vec2 pixel, sourceScale;
      uniform float nearClip, farClip, focal, aperture, time;
      float depthAt(vec2 uv){
        float z=texture2D(depth,uv).x;
        return (nearClip*farClip)/(farClip-z*(farClip-nearClip));
      }
      void main(){
        vec2 sourceUv=vUv*sourceScale;
        float d=depthAt(sourceUv);
        float radius=clamp(abs(1.-focal/d)*aperture,0.,6.);
        vec3 c=texture2D(raw,sourceUv).rgb*2.;
        float weights=2.;
        for(int i=0;i<12;i++){
          float n=float(i);
          float angle=n*2.39996;
          vec2 offset=vec2(cos(angle),sin(angle))*sqrt((n+.5)/12.)*radius*pixel;
          vec2 sampleUv=clamp(sourceUv+offset*sourceScale,pixel*.5,sourceScale-pixel*.5);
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
    compile(scene,cam,lighting=scene){
      renderer.setRenderTarget(target);
      const lit=renderer.compileAsync(scene,cam,lighting);
      renderer.setRenderTarget(null);
      return scene===lighting?Promise.all([lit,renderer.compileAsync(screen,lensCamera)]):lit;
    },
    scale(factor){
      const w=Math.max(1,Math.round(target.width*factor)),h=Math.max(1,Math.round(target.height*factor));
      target.viewport.set(0,0,w,h);target.scissor.set(0,0,w,h);
      target.scissorTest=factor<1;
      material.uniforms.sourceScale.value.set(w/target.width,h/target.height);
    },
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

export function prepareKeyboard() {
  // The cat can fall back to the filmed entrance independently of the live instrument.
  return Promise.all([loadInstrument(),prepareCat().catch(()=>null)]);
}

/** Prepare CPU assets once. A mount has its own renderer, stage and disposable playback. */
export function mountKeyboard(container) {
  const host=document.createElement('div');
  host.style.cssText='width:100%;height:100%;position:relative;overflow:hidden;background:#263847;touch-action:pan-y';
  container.append(host);
  let current=0,dead=false,stage;
  const poster=document.createElement('img');
  poster.alt='A close-up of the custom keyboard.';
  poster.style.cssText='display:block;width:100%;height:100%;object-fit:cover;position:absolute;inset:0;pointer-events:none';
  poster.style.zIndex='1';host.append(poster);
  function paintPoster(){poster.src=new URL('./assets/keyboard/view-'+current+'.jpg',import.meta.url);}
  paintPoster();
  const ready=loadInstrument().then(assets=>{
    if(dead)return;
    stage=mountLiveKeyboard(host,assets,()=>poster.remove());
  }).catch(()=>{
    if(!dead){host.replaceChildren();stage=mountKeyboardPlayback(host);}
  }).then(()=>{
    if(dead)return;
    stage.setBeat(current);
    return stage.ready;
  });
  return {ready,
    setBeat(n){current=rounded(Math.round(n),0,3);if(stage)stage.setBeat(current);else paintPoster();},
    dispose(){dead=true;stage?.dispose();host.remove();}
  };
}

function mountLiveKeyboard(host,assets,firstPaint) {
  let renderer;
  try {renderer=new THREE.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance'});}
  catch {firstPaint();return mountKeyboardPlayback(host);}
  const film=makeFinaleFilm(host);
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
  const instrument=buildInstrument(scene,assets);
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
  let w=0,h=0,dpi=1,quality=1,shadersReady=false,firstDraw=true,wanted=0;
  let lastMotion=0,strain=0,lastScaleChange=0,healthySince=0;
  // Leave the full-size HDR attachments allocated; during sustained slow motion only the
  // viewport and drawing buffer shrink. A still frame always returns to native quality.
  function setQuality(next){
    if(next===quality)return;
    quality=next;
    renderer.setDrawingBufferSize(w,h,dpi*quality);
    post?.scale(quality);
  }
  function adaptResolution(now, moving){
    if(!moving){lastMotion=0;strain=0;healthySince=0;setQuality(1);return;}
    const interval=now-lastMotion;
    if(lastMotion>0 && interval>0){
      strain=interval>23?Math.min(6,strain+1):Math.max(0,strain-.30);
      if(interval<19){if(!healthySince)healthySince=now;}else healthySince=0;
      if(strain>=4 && now-lastScaleChange>360 && quality>1/dpi){
        setQuality(Math.max(1/dpi,Math.round((quality-.15)*100)/100));
        lastScaleChange=now;strain=0;healthySince=0;
      }else if(healthySince && now-healthySince>1250 && now-lastScaleChange>1000 && quality<1){
        setQuality(Math.min(1,quality+.10));lastScaleChange=now;healthySince=now;
      }
    }
    lastMotion=now;
  }
  const cat=makeCatPerformance({scene,host,keys:instrument.keys,requestFrame:schedule,reduced,film});


  function resize(){
    const width=host.clientWidth,height=host.clientHeight;
    const density=rounded(window.devicePixelRatio||1,1,1.5);
    if(!width||!height||(width===w&&height===h&&density===dpi))return;
    w=width;h=height;
    dpi=density;quality=1;
    renderer.setPixelRatio(dpi);renderer.setSize(w,h,false);
    post?.resize(Math.round(dpi*w),Math.round(dpi*h));post?.scale(1);
    camera.aspect=w/h;
    render(performance.now());
  }
  function setBeat(n){
    const next=rounded(Math.round(n),0,3);
    if(stills){beat=next;stills.setBeat(next);return;}
    wanted=next;
    if(!shadersReady||next===beat)return;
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
    if(!w||!h||dead||stills||!shadersReady||(!visible&&!firstDraw)||document.hidden)return;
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
    const moving=!!(transition||pressing||feline?.active||pointer.distanceToSquared(targetPointer)>1e-6||rotation.distanceToSquared(targetRotation)>1e-6);
    adaptResolution(now,moving);
    instrument.syncKeys();
    if(post)post.render(scene,camera,camera.position.distanceTo(look),blur);
    else renderer.render(scene,camera);
    if(firstDraw){firstDraw=false;firstPaint();}
    if(moving)schedule();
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
    const hit=ray.intersectObjects(instrument.caps,false)[0];
    if(hit){hit.object.userData.keys[hit.instanceId].userData.pressAt=performance.now();schedule();}
  }
  function onLeave(){if(!drag)targetPointer.set(0,0);schedule();}
  function cancelDrag(){drag=null;}
  function observeDocument(){if(!document.hidden)schedule();}
  function onLoss(e){
    e.preventDefault();
    if(stills||dead)return;
    firstPaint();canvas.style.display='none';film.clear();
    stills=mountKeyboardPlayback(host);stills.setBeat(beat);
  }
  canvas.addEventListener('pointermove',onMove);
  canvas.addEventListener('pointerdown',onPress);
  canvas.addEventListener('pointerup',onRelease);
  canvas.addEventListener('pointercancel',cancelDrag);
  canvas.addEventListener('pointerleave',onLeave);
  canvas.addEventListener('webglcontextlost',onLoss);
  document.addEventListener('visibilitychange',observeDocument);
  const dimensions=new ResizeObserver(resize);dimensions.observe(host);
  const presence=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)schedule();});presence.observe(host);
  resize();
  function compile(object){
    return post?post.compile(object,camera,scene):renderer.compileAsync(object,camera,scene);
  }
  // Compile before showing the live canvas. Its first frame can be drawn offstage,
  // and the cat's skinned material variants are warmed before the entrance.
  const boardReady=compile(scene).catch(()=>{}).then(()=>{
    if(dead||stills)return;
    shadersReady=true;setBeat(wanted);render(performance.now());
  });
  const ready=Promise.all([boardReady,cat.ready]).then(([,rig])=>{
    if(!dead&&!stills&&rig)return compile(rig).catch(()=>{});
  });
  return {
    setBeat,ready,
    dispose(){
      dead=true;film.dispose();cancelAnimationFrame(raf);dimensions.disconnect();presence.disconnect();
      document.removeEventListener('visibilitychange',observeDocument);
      canvas.removeEventListener('webglcontextlost',onLoss);
      stills?.dispose();canvas.remove();
      // Three's parallel linker polls material programs. Release GPU resources after
      // its final poll even if the presenter immediately skips to another slide.
      ready.finally(()=>{
        cat.dispose();
        const geometries=new Set(),materials=new Set(),textures=new Set();
        scene.traverse(obj=>{if(obj.geometry)geometries.add(obj.geometry);if(obj.material)materials.add(obj.material);obj.shadow?.dispose();if(obj.isInstancedMesh)obj.dispose();});
        for(const m of materials){for(const t of Object.values(m))if(t?.isTexture)textures.add(t);m.dispose();}
        textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());instrument.env.dispose();post?.dispose();
        renderer.dispose();renderer.forceContextLoss();
      });
    },
  };
}
