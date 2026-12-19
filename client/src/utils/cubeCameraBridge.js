import * as THREE from 'three';

const tempVec = new THREE.Vector3();
const listeners = new Set();

const snapshot = {
  ready: false,
  camera: null,
  roomHalfX: 6.8,
  roomHalfY: 4.9,
  roomHalfZ: 6.4,
  pointerX: 0,
  pointerY: 0,
};

export function publishCubeCamera(camera, roomHalf, pointerX, pointerY) {
  snapshot.ready = true;
  snapshot.camera = camera;
  snapshot.roomHalfX = roomHalf.x;
  snapshot.roomHalfY = roomHalf.y;
  snapshot.roomHalfZ = roomHalf.z;
  snapshot.pointerX = pointerX;
  snapshot.pointerY = pointerY;
  listeners.forEach((cb) => cb(snapshot));
}

export function clearCubeCamera() {
  snapshot.ready = false;
  snapshot.camera = null;
}

export function subscribeCubeCamera(cb) {
  listeners.add(cb);
  if (snapshot.ready) cb(snapshot);
  return () => listeners.delete(cb);
}

export function getCubeCameraSnapshot() {
  return snapshot;
}

/**
 * Projects a 3D world point on the cube's inner walls into screen pixels
 * using the live Three.js camera so pinned notices track the wall grid 1:1.
 */
export function projectCubeWallPoint(wx, wy, wz, viewW, viewH) {
  if (!snapshot.ready || !snapshot.camera) return null;
  tempVec.set(wx, wy, wz).project(snapshot.camera);
  return {
    x: (tempVec.x * 0.5 + 0.5) * viewW,
    y: (-tempVec.y * 0.5 + 0.5) * viewH,
  };
}
