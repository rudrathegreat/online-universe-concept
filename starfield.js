import { DataTexture, EquirectangularReflectionMapping, FileLoader, LinearFilter } from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';

const starMapUrl = new URL('./starmap_2020_8k.exr', import.meta.url).href;
const fallbackUrl = new URL('./starmap_2020_4k.exr', import.meta.url).href;
let starMap;

async function loadPanorama(url) {
  const buffer = await new FileLoader().setResponseType('arraybuffer').loadAsync(url);
  // Parse outside FileLoader's callback so invalid EXR data rejects this promise.
  const { data, width, height, format, type, colorSpace } = new EXRLoader().parse(buffer);
  const texture = new DataTexture(data, width, height, format, type);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = colorSpace;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function loadStarfield(scene, manager) {
  manager?.itemStart(starMapUrl);
  // Share the decoded panorama between the two views.
  starMap ??= loadPanorama(starMapUrl)
    .catch(() => loadPanorama(fallbackUrl))
    .catch((error) => {
      starMap = undefined;
      throw error;
    });

  starMap.then(
    (texture) => { scene.background = texture; },
    (error) => {
      if (manager) manager.itemError(starMapUrl);
      else console.error('Unable to load the Milky Way panorama.', error);
    }
  ).finally(() => manager?.itemEnd(starMapUrl));
}
