import * as THREE from 'three';

const typedArrays = {Float32Array,Uint16Array,Uint8Array,Uint32Array,Int16Array};
const base = new URL('assets/keyboard/', document.baseURI);
const files = new Map();

function loadOnce(name, load) {
  if (!files.has(name)) files.set(name, load().catch(error => {
    files.delete(name);
    throw error;
  }));
  return files.get(name);
}

// Geometry buffers are shared read-only. Each mount owns its BufferGeometry and GPU textures.
export function loadGeometryPack(name) {
  return loadOnce(name, async () => {
    const response = await fetch(new URL(name, base));
    if (!response.ok) throw new Error('Unable to load ' + name);
    const blob = await response.blob();
    const magic = new Uint8Array(await blob.slice(0,2).arrayBuffer());
    const buffer = magic[0] === 31 && magic[1] === 139
      ? await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      : await blob.arrayBuffer();
    const headerLength = new DataView(buffer).getUint32(0, true);
    const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength)));
    const start = 4 + Math.ceil(headerLength / 4) * 4;
    const arrays = header.parts.map(part => {
      const Type = typedArrays[part.type];
      return new Type(buffer, start + part.offset, part.bytes / Type.BYTES_PER_ELEMENT);
    });
    return {
      meta: header.meta,
      arrays,
      geometry(record) {
        const geometry = new THREE.BufferGeometry();
        for (const [name, [id, size, normalized]] of Object.entries(record.a)) {
          geometry.setAttribute(name, new THREE.BufferAttribute(arrays[id], size, normalized));
        }
        if (record.i !== null) geometry.setIndex(new THREE.BufferAttribute(arrays[record.i], 1));
        if (record.sphere) {
          geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(record.sphere), record.sphere[3]);
          geometry.boundingBox = new THREE.Box3(new THREE.Vector3().fromArray(record.bounds), new THREE.Vector3().fromArray(record.bounds,3));
        }
        return geometry;
      },
    };
  });
}

export function loadImage(name) {
  return loadOnce(name, async () => {
    const image = new Image();
    image.src = new URL(name, base);
    await image.decode();
    return image;
  });
}

export async function loadInstrument() {
  const [pack] = await Promise.all([loadGeometryPack('instrument.gz'), loadImage('legends.webp')]);
  const images = await Promise.all(pack.meta.textures.map(t => loadImage(t.file)));
  return {pack, images};
}
