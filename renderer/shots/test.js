// Test shot: grass field, a deep 3x3 shaft, Steve walking up to it, camera dives in.
import { createRenderer, World, makePlayer, setCaption, ease, lerp, clamp01, THREE } from '../engine.js';

export async function setup() {
  const { renderer, scene, camera, ready } = createRenderer();
  const world = new World(scene);
  const R = 22;
  world.fill(-R, -30, -R, R, -30, R, 'bedrock');
  world.fill(-R, -29, -R, R, -12, R, 'deepslate');
  world.fill(-R, -11, -R, R, -4, R, 'stone');
  world.fill(-R, -3, -R, R, -1, R, 'dirt');
  world.fill(-R, 0, -R, R, 0, R, 'grass');
  world.fill(-1, -26, -1, 1, 0, 1, null); // the shaft
  // a couple of trees
  for (const [tx, tz] of [[-9, -6], [8, -10], [-12, 9], [11, 7]]) {
    world.fill(tx - 2, 4, tz - 2, tx + 2, 5, tz + 2, 'oak_leaves');
    world.fill(tx - 1, 6, tz - 1, tx + 1, 7, tz + 1, 'oak_leaves');
    world.fill(tx, 1, tz, tx, 5, tz, 'oak_log');
  }
  world.build();

  const steve = makePlayer();
  scene.add(steve);
  await ready();

  return {
    duration: 4,
    renderAt(t) {
      // Steve walks from z=9 toward the shaft edge, then stops.
      const walkT = clamp01(t / 2.2);
      steve.position.set(0.5, 1, lerp(9, 2.6, ease(walkT)));
      steve.rotation.y = Math.PI; // face -z (toward the hole)
      steve.userData.walk(t * 9, walkT < 1 ? 0.7 : 0);
      steve.userData.parts.head.rotation.x = walkT < 1 ? 0 : 0.5; // looks down

      if (t < 2) {
        const a = -0.6 + t * 0.35;
        camera.position.set(Math.sin(a) * 9, 7 - t, Math.cos(a) * 9 + 4);
        camera.lookAt(0.5, 0, 3);
        setCaption('Every *pro* player knows this...');
      } else {
        const k = ease(clamp01((t - 2) / 2));
        camera.position.set(lerp(3, 0.5, k), lerp(6, -14, k), lerp(-3, 0.5, k));
        camera.lookAt(0.5, lerp(-2, -30, k), lerp(0, 0.5, k));
        setCaption('But *nobody* uses it!');
      }
      renderer.render(scene, camera);
    },
  };
}
