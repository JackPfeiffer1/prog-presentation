import {mountKeyboardPlayback} from './keyboard-playback.js';

// The hardware, textures and shaders can be prepared while the presenters are still speaking.
// The same canvas then moves onto the stage, retaining GPU resources and pointer interaction.
export function createClosingScene() {
  let library, importing, preparing, mount, scene, parking, lease=0;
  function loadLibrary() {
    if (!importing) {
      const file = typeof __KEYBOARD_MODULE__ === 'string' ? __KEYBOARD_MODULE__ : 'keyboard-world.js';
      importing = import(new URL(file, document.baseURI).href).then(module => library = module)
        .catch(() => { importing = null; return null; });
    }
    return importing;
  }
  async function prepare() {
    const module = await loadLibrary();
    if (!module) return;
    preparing ??= module.prepareKeyboard().catch(() => { preparing = null; });
    await preparing;
  }
  function assemble(target) {
    if (mount) { target.append(mount); return; }
    mount = document.createElement('div');
    mount.className = 'keyboard-mount';
    target.append(mount);
    if (library) {
      try { scene = library.mountKeyboard(mount); return; }
      catch { mount.replaceChildren(); }
    }
    scene = mountKeyboardPlayback(mount);
  }
  async function warm(canWarm) {
    await prepare();
    if (mount || !library || !canWarm()) return;
    parking = document.createElement('div');
    parking.className = 'keyboard-prep';
    parking.setAttribute('aria-hidden','true');
    parking.inert = true;
    document.body.append(parking);
    assemble(parking);
  }
  function release() {
    scene?.dispose(); scene = null;
    mount?.remove(); mount = null;
    parking?.remove(); parking = null;
  }
  function attach(target, currentBeat) {
    const id = ++lease;
    function show() {
      if (id !== lease || !target.isConnected) return;
      assemble(target);
      parking?.remove(); parking = null;
      scene.setBeat(currentBeat());
    }
    const placeholder = beat => {
      target.style.backgroundImage = 'url("assets/keyboard/view-'+beat+'.jpg")';
    };
    if (scene) show();
    else {
      placeholder(currentBeat());
      loadLibrary().then(show);
    }
    return {
      setBeat(beat) { if (id === lease) { if(scene)scene.setBeat(beat);else placeholder(beat); } },
      dispose() { if (id === lease) { lease++; release(); } },
    };
  }
  return {prepare, warm, attach, discardParked(){ if (parking) release(); }};
}
