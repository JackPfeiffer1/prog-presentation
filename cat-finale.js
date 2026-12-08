import * as THREE from 'three';
import { loadGeometryPack, loadImage } from './assets/keyboard/stage-assets.js';
import { GLTFLoader } from './assets/keyboard/three/loaders/GLTFLoader.js';

const clamp=THREE.MathUtils.clamp;
const ease=(a,b,x)=>THREE.MathUtils.smootherstep(x,a,b);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const asset=file=>new URL('./assets/cat/'+file,import.meta.url).href;
const KEY_TOP=1.26;
const SCALE=27.6;
const START=V(-14.3,0,-.43), STOP=V(3.22,0,-.48);
const walkStart=.76, walkStop=4.30, seated=5.39, filmCut=6.24;

// A layer of tapered guard hairs breaks the clean silhouette, follows the coat direction,
// and uses the source animal's skin weights so the whiskers and paws can cross a key in close-up.
function addGuardHair(mesh,geo) {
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

// The choreography was sampled from the original walk/sit blend and four-leg contact
// solver at 120 Hz. Interpolating the source joints keeps the full skinned rig, all
// planted pads, and the load on each of the 67 independent switches in sync.
function playbackMotion(rig,keys,pack){
  const {meta,arrays:[frames]}=pack;
  const root=rig.getObjectByName('Root'),bones=meta.bones.map(name=>rig.getObjectByName(name));
  const loaded=new Uint8Array(keys.length),next=new THREE.Quaternion(),nextRoot=new THREE.Vector3();
  return {
    sample(t){
      const frame=clamp((t-meta.begin)*meta.fps,0,meta.frames-1);
      const first=Math.floor(frame),alpha=frame-first;
      let a=first*meta.stride,b=Math.min(first+1,meta.frames-1)*meta.stride;
      root.position.fromArray(frames,a).lerp(nextRoot.fromArray(frames,b),alpha);
      a+=3;b+=3;
      for(const bone of bones){
        bone.quaternion.fromArray(frames,a).slerp(next.fromArray(frames,b),alpha);
        a+=4;b+=4;
      }
      for(let i=0;i<keys.length;i++){
        const key=keys[i],y=THREE.MathUtils.lerp(frames[a],frames[b],alpha);
        const pressing=Math.abs(y-key.userData.baseline)>.000001;
        if(pressing||loaded[i])key.position.y=pressing?y:key.userData.baseline;
        loaded[i]=pressing;
        key.shade=THREE.MathUtils.lerp(frames[a+1],frames[b+1],alpha);
        a+=2;b+=2;
      }
    },
    reset(){
      for(let i=0;i<keys.length;i++){
        const key=keys[i];if(loaded[i])key.position.y=key.userData.baseline;
        loaded[i]=0;key.shade=1;
      }
    },
  };
}

let source;
export function prepareCat() {
  if (!source) source = Promise.all([
    fetch(asset('tuxedo.glb')).then(response => {
      if (!response.ok) throw new Error('Unable to load cat');
      return response.arrayBuffer();
    }),
    loadGeometryPack('guard-coat.gz'),
    loadImage('coat.jpg'),
    loadGeometryPack('paw-motion.gz'),
  ]).catch(error => { source = undefined; throw error; });
  return source;
}

export function makeCatPerformance({scene,host,keys,requestFrame,reduced,film}) {
  const slot=new THREE.Group();slot.visible=false;scene.add(slot);
  let rig,motion,enabled=false,dead=false,failed=false,start=0;
  const filmOrigin=V(8.02,4.46,.08),filmFocus=V(7.36,.98,-2.27);
  const wideOrigin=V(6.6,9.7,21.2),wideFocus=V(-1.35,3.72,-.35);
  const closeOrigin=V(10.2,8.85,18.5),closeFocus=V(1.25,4.45,-.28);
  const actualCam=V(0,0,0),actualFocus=V(0,0,0);
  // The fine coat detail is sampled from the same licensed cat footage used in the match cut.
  const coatDetail=new THREE.Texture();
  coatDetail.wrapS=coatDetail.wrapT=THREE.MirroredRepeatWrapping;

  const ready=prepareCat().then(async ([bytes,coat,image,sequence])=>{
    if(dead)return;
    coatDetail.image=image;coatDetail.needsUpdate=true;
    const {scene:model}=await new GLTFLoader().parseAsync(bytes,asset(''));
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
          shader.vertexShader='varying vec3 vFurPoint;\n'+shader.vertexShader
            .replace('#include <begin_vertex>','#include <begin_vertex>\nvFurPoint=position;')
            .replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb=floor((vColor.rgb*.85+vec3(.056,.056,.058))*65535.+.5)/65535.;');
          shader.fragmentShader='uniform sampler2D coatDetail; varying vec3 vFurPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',
            '#include <map_fragment>\nvec2 groomUv=vec2(vFurPoint.z*23.0+vFurPoint.x*13.0,vFurPoint.y*21.0-vFurPoint.x*9.0); float hair=texture2D(coatDetail,groomUv).r; diffuseColor.rgb *= clamp(0.83 + hair * 0.58,0.77,1.18);');
        };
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
    for(const skin of skins)addGuardHair(skin,coat.geometry(coat.meta[skin.name]));
    slot.add(rig);rig.scale.set(SCALE*1.20,SCALE*.89,SCALE);
    motion=playbackMotion(rig,keys,sequence);
    if(enabled)start=performance.now();
    requestFrame();
    return rig;
  }).catch(()=>{if(!dead){failed=true;requestFrame();}});

  function reset(){
    motion?.reset();
    slot.visible=false;
  }
  return {
    ready,
    setBeat(n){
      enabled=n===3;
      reset();film.clear();
      start=performance.now();requestFrame();
    },
    sample(now,eye,look){
      if(!enabled)return null;
      if(!motion){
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
        motion.sample(t);
      }
      if(t>=filmCut)film.show();
      return {active:t<filmCut+.40,moved:t<filmCut+.40,fov:34+pan*4-close,blur:3.8-pan*2.4-close*.30};
    },
    dispose(){dead=true;reset();coatDetail.dispose();if(rig)releaseTree(rig);slot.removeFromParent();}
  };
}
