import { EquirectangularReflectionMapping } from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';

const starMapUrl = new URL('./starmap_2020_8k.exr', import.meta.url).href;
let starMap;

export function loadStarfield(scene, manager) {
  manager?.itemStart(starMapUrl);
  // Share the decoded panorama between the two views.
  starMap ??= new EXRLoader().loadAsync(starMapUrl).then((texture) => {
    texture.mapping = EquirectangularReflectionMapping;
    return texture;
  }).catch((error) => {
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
