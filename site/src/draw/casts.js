import * as THREE from "three";

const REACH = 42; // metres either side of the seat

/**
 * Shadows of whatever the scan does not hold: people, buses, lamp posts, birds. They are drawn from the sun into one depth map
 * around the seat, from twins of the meshes that share their geometry and their places.
 */
export function createCasts(plate, { size = 2048 } = {}) {
  const target = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
  target.depthTexture.minFilter = target.depthTexture.magFilter = THREE.LinearFilter;
  target.depthTexture.compareFunction = THREE.GreaterEqualCompare;
  plate.uMid.value = target.depthTexture;
  const scene = new THREE.Scene(), eye = new THREE.OrthographicCamera(-REACH, REACH, REACH, -REACH, 0.1, 200), plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  let wide = REACH;
  const twins = [], mid = new THREE.Vector3(), OFF = new THREE.Matrix4().makeTranslation(9, 9, 9);
  plate.uMidMatrix.value.copy(OFF);
  return {
    /** Gives a mesh a shadow; a card brings a material of its own, to turn it towards the sun and cut it out. */
    add(mesh, material = plain) {
      const twin = mesh.isInstancedMesh ? new THREE.InstancedMesh(mesh.geometry, material, mesh.count) : new (mesh.isSkinnedMesh ? THREE.SkinnedMesh : THREE.Mesh)(mesh.geometry, material);
      if (mesh.isInstancedMesh) twin.instanceMatrix = mesh.instanceMatrix;
      if (mesh.isSkinnedMesh) { twin.bindMode = mesh.bindMode; twin.bind(mesh.skeleton, mesh.bindMatrix); }
      twin.frustumCulled = twin.matrixAutoUpdate = twin.matrixWorldAutoUpdate = false;
      twins.push([mesh, twin]);
      scene.add(twin);
      return mesh;
    },
    /** `parts` are drawn from now on in the place of a mesh that never moves, and only those within the window have a shadow in it. */
    cut(mesh, parts) {
      const at = twins.findIndex(([m]) => m === mesh);
      if (at < 0) return;
      const [[, whole]] = twins.splice(at, 1);
      scene.remove(whole);
      for (const part of parts) { this.add(part, whole.material); twins.at(-1)[1].frustumCulled = true; }
    },
    /** Draws the shadows within `reach` metres of a place: everybody's, or those of one mesh. */
    draw(renderer, sun, x, y, z, { reach = REACH, only = null } = {}) {
      plate.uMidFar.value = only ? 1e4 : 90;
      if (wide !== reach) { wide = eye.right = eye.top = reach; eye.left = eye.bottom = -reach; eye.updateProjectionMatrix(); }
      if (!twins.length || sun.y <= 0.004) { plate.uMidMatrix.value.copy(OFF); return; }
      // Steps of whole texels, so that a shadow does not shiver as the camera leans.
      mid.set(x, y, z);
      eye.position.copy(mid).addScaledVector(sun, 100);
      eye.lookAt(mid);
      eye.updateMatrixWorld();
      plate.uMidMatrix.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
      for (const [mesh, twin] of twins) {
        let seen = true, of = !only;
        for (let o = mesh; o; o = o.parent) { seen &&= o.visible; of ||= o === only; }
        twin.visible = seen && of;
        mesh.updateWorldMatrix(true, false);
        twin.matrixWorld.copy(mesh.matrixWorld);
        if (mesh.isInstancedMesh) twin.count = mesh.userData.casts ?? mesh.count;
      }
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, eye);
      renderer.setRenderTarget(before);
    },
    /** Nobody has a shadow until some are drawn again. */
    none() { plate.uMidMatrix.value.copy(OFF); },
    dispose() {
      for (const [, twin] of twins) { twin.material.dispose(); if (twin.isInstancedMesh) twin.dispose(); }
      target.dispose();
      target.depthTexture.dispose();
      plain.dispose();
    },
  };
}
