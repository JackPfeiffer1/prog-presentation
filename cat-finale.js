import * as THREE from 'three';
import { GLTFLoader } from './assets/keyboard/three/loaders/GLTFLoader.js';

const clamp=THREE.MathUtils.clamp;
const ease=(a,b,x)=>THREE.MathUtils.smootherstep(x,a,b);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const asset=file=>new URL('./assets/cat/'+file,import.meta.url).href;
const KEY_TOP=1.26;
const SCALE=27.6;
const START=V(-14.3,0,-.43), STOP=V(3.22,0,-.48);
const walkStart=.76, walkStop=4.30, seated=5.39, filmCut=6.24;

export function makeFinaleFilm(host) {
  const frame=document.createElement('div');
  frame.className='finale-film';
  frame.setAttribute('aria-hidden','true');
  const poster=document.createElement('img');
  poster.src=asset('verdict.jpg'); poster.alt='';
  const film=document.createElement('video');
  film.preload='auto';film.muted=true;film.defaultMuted=true;film.playsInline=true;
  film.disablePictureInPicture=true;film.disableRemotePlayback=true;
  film.src=asset('verdict.mp4');
  film.setAttribute('aria-label','The real cat settling onto the laptop and looking up.');
  const credit=document.createElement('a');
  credit.className='finale-cat-credit';
  credit.target='_blank';credit.rel='noopener noreferrer';credit.hidden=true;
  host.append(frame,credit);frame.append(poster,film);
  let showing=false, entrance=null, entering=false;
  function filmedReaction(){
    if(showing)return;
    showing=true;entering=false;showCredit(true);frame.classList.add('is-visible');frame.setAttribute('aria-hidden','false');
    film.play().catch(()=>{if(showing)film.classList.remove('has-frame');});
  }
  function showEntrance(){
    if(entering||showing)return;
    entering=true;
    if(!entrance){
      entrance=document.createElement('video');entrance.className='finale-entrance';entrance.muted=true;entrance.defaultMuted=true;entrance.playsInline=true;
      entrance.disablePictureInPicture=true;entrance.setAttribute('aria-label','A tuxedo cat walks onto the keyboard, presses the keys with its paws, and sits.');
      entrance.addEventListener('playing',()=>{if(entering){entrance.classList.add('has-frame');showCredit(false);}});
      entrance.addEventListener('ended',()=>{if(entering)filmedReaction();});
      entrance.addEventListener('error',()=>{if(entering)filmedReaction();});
      entrance.src=asset('entrance.mp4');host.append(entrance);
    }
    if(entrance.readyState>=1)entrance.currentTime=0;
    entrance.play().catch(()=>{if(entering)filmedReaction();});
  }
  function showCredit(forFilm) {
    credit.hidden=false;
    credit.textContent=forFilm?'Johon Lee / Pexels':'Tuxedo Cat · vinish.dev · CC BY 4.0';
    credit.href=forFilm?'https://www.pexels.com/video/calm-cat-resting-on-laptop-keyboard-35609097/':'https://vinish.dev/free-3d-models/cats';
  }
  function visibleFrame(){if(showing)film.classList.add('has-frame');}
  film.addEventListener('playing',visibleFrame);
  function clear(){
    showing=false;entering=false;film.pause();
    if(entrance){entrance.pause();entrance.classList.remove('has-frame');if(entrance.readyState>=1)entrance.currentTime=0;}
    frame.classList.remove('is-visible');frame.setAttribute('aria-hidden','true');
    film.classList.remove('has-frame');
    if(film.readyState>=1)film.currentTime=0;
    credit.hidden=true;
  }
  return {
    modelCredit(){if(!showing&&credit.hidden)showCredit(false);},
    show:filmedReaction,
    showEntrance,
    clear,
    dispose(){clear();film.removeEventListener('playing',visibleFrame);film.removeAttribute('src');film.load();if(entrance){entrance.removeAttribute('src');entrance.load();entrance.remove();}frame.remove();credit.remove();},
  };
}

// A layer of tapered guard hairs breaks the clean silhouette, follows the coat direction,
// and uses the source animal's skin weights so the whiskers and paws can cross a key in close-up.
function addGuardHair(mesh) {
  const body=mesh.geometry, point=body.getAttribute('position'), norm=body.getAttribute('normal');
  const tint=body.getAttribute('color'), joints=body.getAttribute('skinIndex'), weights=body.getAttribute('skinWeight');
  if(!tint||!joints||!weights||!body.index)return;
  const idx=body.index, count=Math.floor(idx.count/3), areas=new Float32Array(count);
  const a=V(0,0,0),b=V(0,0,0),c=V(0,0,0),edge=V(0,0,0);
  let total=0,seed=431141;
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  for(let t=0;t<count;t++){
    a.fromBufferAttribute(point,idx.getX(t*3));b.fromBufferAttribute(point,idx.getX(t*3+1));c.fromBufferAttribute(point,idx.getX(t*3+2));
    total+=edge.subVectors(b,a).cross(c.sub(a)).length();areas[t]=total;
  }
  const strands=18000, positions=[],normals=[],uvs=[],colors=[],skinIndices=[],skinWeights=[];
  const uv=body.getAttribute('uv');
  const base=V(0,0,0),normal=V(0,0,0),dir=V(0,0,0),side=V(0,0,0),tip=V(0,0,0);
  for(let strand=0;strand<strands;strand++){
    const pick=random()*total;
    let lo=0,hi=count-1;
    while(lo<hi){const m=(lo+hi)>>>1;if(areas[m]<pick)lo=m+1;else hi=m;}
    const i=lo*3,indices=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];
    const root=Math.sqrt(random()),blend=random(),factors=[1-root,root*(1-blend),root*blend];
    base.set(0,0,0);normal.set(0,0,0);
    let r=0,g=0,bl=0,u=0,vv=0;
    for(let k=0;k<3;k++){
      const n=indices[k],mix=factors[k];
      base.addScaledVector(a.fromBufferAttribute(point,n),mix);normal.addScaledVector(a.fromBufferAttribute(norm,n),mix);
      r+=tint.getX(n)*mix;g+=tint.getY(n)*mix;bl+=tint.getZ(n)*mix;u+=uv.getX(n)*mix;vv+=uv.getY(n)*mix;
    }
    normal.normalize();
    const head=base.z>.15, leg=base.y<.10, back=base.z<-.15;
    dir.set(.12*(random()-.5),leg?-.9:-.40,back?-.75:head?-.35:-1);
    dir.addScaledVector(normal,-dir.dot(normal)).addScaledVector(normal,head?.41:.36).normalize();
    side.crossVectors(normal,dir).normalize();
    const length=(head?.0017:leg?.0012:.0037)*(.50+1.2*random()),width=.00025+random()*.00016;
    tip.copy(base).addScaledVector(dir,length);base.addScaledVector(normal,.00022);
    const near=indices[factors.indexOf(Math.max(...factors))];
    const variation=.90+random()*.16;
    for(const [v,f] of [[a.copy(base).addScaledVector(side,width),.88],[b.copy(base).addScaledVector(side,-width),.88],[tip,1.035]]){
      positions.push(v.x,v.y,v.z);normals.push(normal.x,normal.y,normal.z);uvs.push(u,vv);colors.push(r*variation*f,g*variation*f,bl*variation*f);
      for(let q=0;q<4;q++){skinIndices.push(joints.getComponent(near,q));skinWeights.push(weights.getComponent(near,q));}
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndices,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinWeights,4));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  const mat=mesh.material.clone();
  mat.vertexColors=true;mat.side=THREE.DoubleSide;mat.transparent=true;mat.depthWrite=false;mat.opacity=.49;
  // Guard hairs matter at grazing angles. On broad surfaces the photographed coat and
  // normal map should dominate, rather than a sprinkling of pixel-sized triangles.
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',
      'diffuseColor.a *= .06 + .94 * pow(1.0-abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.5);\n#include <alphatest_fragment>');
  };
  const fur=new THREE.SkinnedMesh(geo,mat);
  fur.frustumCulled=false;fur.bindMode=mesh.bindMode;fur.bind(mesh.skeleton,mesh.bindMatrix);
  fur.receiveShadow=true;fur.name='Guard hairs';mesh.parent.add(fur);
}

function releaseTree(root) {
  const resources=new Set();
  root.traverse(obj=>{
    if(obj.geometry)resources.add(obj.geometry);
    for(const material of [obj.material].flat().filter(Boolean)){
      resources.add(material);
      for(const value of Object.values(material))if(value?.isTexture)resources.add(value);
    }
    if(obj.skeleton)resources.add(obj.skeleton);
  });
  resources.forEach(r=>r.dispose());
  root.removeFromParent();
}

const tangent=V(0,0,0),goal=V(0,0,0),current=V(0,0,0),pivot=V(0,0,0),end=V(0,0,0);
const deltaQ=new THREE.Quaternion(),parentQ=new THREE.Quaternion(),undoQ=new THREE.Quaternion();

function adaptFoot(paw,bodyRise,seatedWeight){
  paw.getWorldPosition(end);
  const over=ease(-8.75,-7.58,end.x)*ease(-3.05,-2.45,end.z)*(1-ease(2.47,2.88,end.z));
  const change=THREE.MathUtils.lerp(KEY_TOP*over-bodyRise,KEY_TOP+.20-end.y,seatedWeight);
  if(Math.abs(change)<.025)return;
  goal.copy(end);goal.y+=change;
  const knee=paw.parent.parent,hip=knee.parent;
  for(let pass=0;pass<5;pass++)for(const joint of [knee,hip]){
    joint.getWorldPosition(pivot);paw.getWorldPosition(end);
    current.copy(end).sub(pivot).normalize();tangent.copy(goal).sub(pivot).normalize();
    deltaQ.setFromUnitVectors(current,tangent);
    joint.parent.getWorldQuaternion(parentQ);
    undoQ.copy(parentQ).invert().multiply(deltaQ).multiply(parentQ);
    joint.quaternion.premultiply(undoQ).normalize();
    joint.updateWorldMatrix(false,true);
  }
}

export function makeCatPerformance({scene,host,keys,requestFrame,reduced,film}) {
  const slot=new THREE.Group();slot.visible=false;scene.add(slot);
  const toes=V(0,0,0);
  let rig,mixer,walk,sit,head,ear,hips,paws=[],enabled=false,dead=false,failed=false,start=0;
  const limits=keys.map(key=>{
    key.geometry.computeBoundingBox();
    return {key,half:key.geometry.boundingBox.max.x,load:0,original:key.material,shadowMaterial:null};
  });
  const filmOrigin=V(8.02,4.46,.08),filmFocus=V(7.36,.98,-2.27);
  const wideOrigin=V(6.6,9.7,21.2),wideFocus=V(-1.35,3.72,-.35);
  const closeOrigin=V(10.2,8.85,18.5),closeFocus=V(1.25,4.45,-.28);
  const actualCam=V(0,0,0),actualFocus=V(0,0,0),floorPaws=[];
  // The fine coat detail is sampled from the same licensed cat footage used in the match cut.
  const coatDetail=new THREE.TextureLoader().load(new URL('./assets/keyboard/coat.jpg',import.meta.url).href,requestFrame);
  coatDetail.wrapS=coatDetail.wrapT=THREE.MirroredRepeatWrapping;
  const pressTargets=new Float32Array(keys.length);
  const localPose=new Map();

  new GLTFLoader().loadAsync(asset('tuxedo.glb')).then(({scene:model,animations})=>{
    if(dead){releaseTree(model);return;}
    rig=model;
    const skins=[];
    rig.traverse(obj=>{
      if(!obj.isMesh)return;
      obj.castShadow=true;obj.receiveShadow=true;obj.frustumCulled=false;
      if(obj.material.name==='Fur'){
        obj.material.roughness=.91;
        obj.material.onBeforeCompile=shader=>{
          shader.uniforms.coatDetail={value:coatDetail};
          shader.vertexShader='varying vec3 vFurPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFurPoint=position;');
          shader.fragmentShader='uniform sampler2D coatDetail; varying vec3 vFurPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',
            '#include <map_fragment>\nvec2 groomUv=vec2(vFurPoint.z*23.0+vFurPoint.x*13.0,vFurPoint.y*21.0-vFurPoint.x*9.0); float hair=texture2D(coatDetail,groomUv).r; diffuseColor.rgb *= clamp(0.83 + hair * 0.58,0.77,1.18);');
        };
        const v=obj.geometry.getAttribute('color');
        // Gentle grey lift under the desk lighting keeps the tuxedo coat readable on a projector.
        if(v)for(let i=0;i<v.count;i++)v.setXYZ(i,v.getX(i)*.85+.056,v.getY(i)*.85+.056,v.getZ(i)*.85+.058);
        skins.push(obj);
      }
      if(obj.material.name==='Eye_Green'){
        // Nictitating lids on a resting cat expose only a shallow almond of the eye.
        const p=obj.geometry.getAttribute('position');
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),cx=.0202*Math.sign(x);
          p.setXYZ(i,cx+(x-cx)*.87,.2627+(p.getY(i)-.2627)*.67,.2225+(p.getZ(i)-.2225)*.68);
        }
        p.needsUpdate=true;obj.material.color.setRGB(.43,.42,.32);
        obj.material.roughness=.31;obj.material.clearcoat=.13;
        obj.material.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
            '#include <map_fragment>\nfloat eyeLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(vec3(eyeLuma*.65,eyeLuma*.61,eyeLuma*.56),diffuseColor.rgb,.22);');
        };
      }
      if(obj.material.name==='Whisker'){
        obj.material.color.setRGB(.31,.31,.30);obj.material.roughness=.88;obj.material.transparent=true;obj.material.opacity=.61;obj.material.depthWrite=false;
        const p=obj.geometry.getAttribute('position');
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),t=Math.max(0,Math.abs(x)-.029);
          p.setX(i,Math.sign(x)*(Math.abs(x)-t*.30));
        }
        p.needsUpdate=true;
      }
    });
    for(const skin of skins)addGuardHair(skin);
    slot.add(rig);rig.scale.set(SCALE*1.20,SCALE*.89,SCALE);
    mixer=new THREE.AnimationMixer(rig);
    walk=mixer.clipAction(THREE.AnimationClip.findByName(animations,'Walk')).play();
    sit=mixer.clipAction(THREE.AnimationClip.findByName(animations,'Sit')).play();
    paws=['Front_Paw_L','Front_Paw_R','Hind_Paw_L','Hind_Paw_R'].map(n=>rig.getObjectByName(n));
    head=rig.getObjectByName('Head');ear=rig.getObjectByName('Ear_R');hips=rig.getObjectByName('Hips');
    for(const bone of [head,ear,hips,...paws.flatMap(p=>[p.parent.parent,p.parent.parent.parent])])localPose.set(bone,bone.quaternion.clone());
    if(enabled)start=performance.now();
    requestFrame();
  }).catch(()=>{if(!dead){failed=true;requestFrame();}});

  function reset(){
    for(const item of limits){if(item.load)item.key.position.y=item.key.userData.baseline;item.load=0;item.key.material=item.original;}
    slot.visible=false;
  }
  return {
    setBeat(n){
      enabled=n===3;
      reset();film.clear();
      start=performance.now();requestFrame();
    },
    sample(now,eye,look){
      if(!enabled)return null;
      if(!rig){
        if(failed&&(now-start)>.80e3)film.showEntrance();
        return {active:!failed||(now-start)<.90e3};
      }
      const t=reduced?Math.max((now-start)/1000+seated, seated):(now-start)/1000;
      if(t<walkStart)return {active:true};
      const walking=ease(walkStart,walkStop,t),sitting=ease(walkStop-.17,seated,t);
      const pan=ease(walkStart,2.05,t),close=ease(4.1,5.65,t);
      actualCam.lerpVectors(filmOrigin,wideOrigin,pan).lerp(closeOrigin,close*.51);
      actualFocus.lerpVectors(filmFocus,wideFocus,pan).lerp(closeFocus,close*.51);
      eye.copy(actualCam);look.copy(actualFocus);
      if(t<filmCut+.40){
        slot.visible=true;film.modelCredit();
        // The cat enters at a walk. The continuous four-paw gait lands on the switch plate,
        // then the shoulder rotation and lowered hips blend into the source sit performance.
        const stride=clamp((t-walkStart)/(walkStop-walkStart),0,1);
        const travel=.78*stride+.22*walking;
        slot.position.lerpVectors(START,STOP,travel);
        slot.rotation.y=1.53-.80*ease(3.10,4.70,t);
        const climb=ease(-10.45,-5.65,slot.position.x);
        slot.position.y=KEY_TOP*climb+.20*Math.sin(climb*Math.PI)-.92*sitting;
        walk.setEffectiveWeight(1-sitting);sit.setEffectiveWeight(sitting);
        for(const [bone,q] of localPose)bone.quaternion.copy(q);
        mixer.setTime(Math.max(0,t-walkStart)*1.08);
        for(const [bone,q] of localPose)q.copy(bone.quaternion);
        // During its pause the cat glances toward the audience before the match cut.
        hips.rotateX(-.13*sitting);
        head.rotateY(-.11*ease(4.6,5.85,t));head.rotateX(.07*ease(4.55,5.42,t));ear.rotateZ(.075*Math.sin((t-4.93)*10)*ease(4.93,5.2,t)*Math.exp(-Math.max(0,t-5.25)*3.2));
        slot.updateMatrixWorld(true);
        // The board has a physical step. Individually adapt each leg's existing gait to the
        // local surface height while preserving its original lift and longitudinal ground contact.
        for(const paw of paws)adaptFoot(paw,slot.position.y,sitting);
        floorPaws.length=0;
        for(const paw of paws){paw.getWorldPosition(toes);floorPaws.push({x:toes.x,y:toes.y,z:toes.z});}
        // A planted paw occupies more than one switch. Test the pads against each actual key footprint.
        pressTargets.fill(0);
        for(const paw of floorPaws){
          const pressure=1-ease(KEY_TOP+.16,KEY_TOP+.72,paw.y);
          if(pressure<=0)continue;
          for(let i=0;i<limits.length;i++){
            const {key,half}=limits[i];
            const dx=Math.max(0,Math.abs(paw.x-key.position.x)-half+.08);
            const dz=Math.max(0,Math.abs(paw.z-key.position.z)-.38);
            const coverage=1-ease(.03,.31,Math.hypot(dx,dz));
            pressTargets[i]=Math.max(pressTargets[i],coverage*pressure);
          }
        }
        // The haunches spread the cat's weight across the middle of the keyboard as it sits.
        if(sitting>.05)for(let i=0;i<limits.length;i++){
          const key=limits[i].key;
          const dx=(key.position.x-(slot.position.x-1.1))/2.2,dz=(key.position.z-(slot.position.z-.1))/1.45;
          pressTargets[i]=Math.max(pressTargets[i],sitting*(1-ease(.3,1.02,Math.hypot(dx,dz))));
        }
        for(let i=0;i<limits.length;i++){
          const item=limits[i];if(pressTargets[i]||item.load)item.key.position.y=item.key.userData.baseline-pressTargets[i]*.135;
          item.load=pressTargets[i];
          // A broad, soft cast shadow moves across the caps before the darker pad contact.
          const x=item.key.position.x-slot.position.x-.5,z=item.key.position.z-slot.position.z-.45;
          const angle=slot.rotation.y,along=x*Math.sin(angle)+z*Math.cos(angle),across=x*Math.cos(angle)-z*Math.sin(angle);
          const shade=.34*(1-ease(.38,1.18,Math.hypot(along/4.8,across/1.79)))+.22*pressTargets[i];
          if(shade>.001){
            if(!item.shadowMaterial)item.shadowMaterial=item.original.clone();
            item.shadowMaterial.color.setScalar(1-shade);item.key.material=item.shadowMaterial;
          }else item.key.material=item.original;
        }
      }
      if(t>=filmCut)film.show();
      return {active:t<filmCut+.40,moved:t<filmCut+.40,fov:34+pan*4-close,blur:3.8-pan*2.4-close*.30};
    },
    dispose(){dead=true;reset();coatDetail.dispose();for(const item of limits)item.shadowMaterial?.dispose();if(rig){mixer.stopAllAction();mixer.uncacheRoot(rig);releaseTree(rig);}slot.removeFromParent();}
  };
}
