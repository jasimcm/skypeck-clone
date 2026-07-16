import * as THREE from 'three';

/**
 * Real dimensions (metres) pulled from the TinkerHub Kalamassery drawings
 * (Updated plan.pdf / KOCHI.pdf / Thinkerhub-Model.pdf): ~24.5 m long hall,
 * ~10.5 m wide, washroom block along the entry-left wall, chamfered far
 * corner, mono-pitch roof taller over the entrance.
 */
export const HALL_WIDTH = 10.5;
export const HALL_LENGTH = 22;
export const CHAMFER = 3;
export const ROOF_FRONT_HEIGHT = 6.2;
export const ROOF_BACK_HEIGHT = 4.2;
export const MEZZANINE_Y = 3.2;
export const WASHROOM_DEPTH = 2.8;
export const WASHROOM_LENGTH = 7.3;

const COLORS = {
  wall: 0xece7da,
  floor: 0xcfd3ce,
  roof: 0x23261f,
  washroom: 0x1e6c57,
  mezzanine: 0x8c8f86,
  rail: 0x2c4066,
  desk: 0x3a2f26,
  deskAccent: 0x57c3a1,
  table: 0xb08968,
  chairAccent: 0xc98a1f,
  stairMass: 0x4a4c46,
};

function wallQuad(
  x0: number,
  z0: number,
  y0: number,
  x1: number,
  z1: number,
  y1: number,
  color: number
): THREE.Mesh {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array([
    x0, 0, z0,
    x1, 0, z1,
    x1, y1, z1,
    x0, 0, z0,
    x1, y1, z1,
    x0, y0, z0,
  ]);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide });
  return new THREE.Mesh(geometry, material);
}

function roofPlane(): THREE.Mesh {
  const overhang = 1;
  const geometry = new THREE.BufferGeometry();
  const w = HALL_WIDTH / 2 + overhang;
  const positions = new Float32Array([
    -w, ROOF_FRONT_HEIGHT, overhang,
    w, ROOF_FRONT_HEIGHT, overhang,
    w, ROOF_BACK_HEIGHT, -HALL_LENGTH - overhang,

    -w, ROOF_FRONT_HEIGHT, overhang,
    w, ROOF_BACK_HEIGHT, -HALL_LENGTH - overhang,
    -w, ROOF_BACK_HEIGHT, -HALL_LENGTH - overhang,
  ]);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    color: COLORS.roof,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geometry, material);
}

function box(
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  color: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(sx, sy, sz),
    new THREE.MeshStandardMaterial({ color })
  );
  mesh.position.set(cx, cy, cz);
  return mesh;
}

function addFurnitureBlockouts(scene: THREE.Scene): void {
  // Reception desk under the mezzanine
  scene.add(box(0, 0.55, -2, 2, 1.1, 0.9, COLORS.desk));
  scene.add(box(0, 0.55, -2.5, 1.9, 0.5, 0.06, COLORS.deskAccent));

  // Round table + small clusters (collaboration hall, left of centre)
  scene.add(box(-1.5, 0.75, -6, 1.4, 0.06, 1.4, COLORS.table));
  scene.add(box(-2.5, 0.75, -9, 1.6, 0.06, 0.9, COLORS.table));
  scene.add(box(-2.5, 0.75, -11, 1.6, 0.06, 0.9, COLORS.table));

  // Training desk rows (right side)
  for (const z of [-8, -11, -14]) {
    scene.add(box(3, 0.75, z, 2.6, 0.06, 0.8, COLORS.table));
  }

  // Boardroom run (centre, toward the back)
  scene.add(box(0, 0.75, -16, 3.6, 0.06, 1.1, COLORS.table));

  // Lounge / soft seating
  scene.add(box(1, 0.4, -18, 1.6, 0.5, 1.2, COLORS.chairAccent));

  // Stair core mass leading up to the mezzanine
  scene.add(box(HALL_WIDTH / 2 - 2, MEZZANINE_Y / 2, -2.5, 2.4, MEZZANINE_Y, 3, COLORS.stairMass));
}

/**
 * Apple waypoints tracing the same walk-through route marked on the
 * circulation diagram: reception -> collaboration clusters -> training
 * rows -> boardroom -> lounge, plus two stops up on the mezzanine.
 */
export const APPLE_WAYPOINTS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1.6, -3],
  [-1.5, 1.6, -6],
  [-2.5, 1.6, -9],
  [-2.5, 1.6, -11],
  [3, 1.6, -8],
  [3, 1.6, -11],
  [3, 1.6, -14],
  [0, 1.9, -16],
  [1, 1.4, -18],
  [-2, 2.6, -21],
  [0, 3.6, -3],
  [2, 3.6, -5.5],
];

export function buildTinkerHubLevel(scene: THREE.Scene): void {
  const halfW = HALL_WIDTH / 2;
  const backChamferZ = -(HALL_LENGTH - CHAMFER);

  // Floor
  const floorGeom = new THREE.BufferGeometry();
  const floorPositions = new Float32Array([
    -halfW, 0, 0,
    halfW, 0, 0,
    halfW, 0, -HALL_LENGTH,

    -halfW, 0, 0,
    halfW, 0, -HALL_LENGTH,
    -halfW + CHAMFER, 0, -HALL_LENGTH,

    -halfW, 0, 0,
    -halfW + CHAMFER, 0, -HALL_LENGTH,
    -halfW, 0, backChamferZ,
  ]);
  floorGeom.setAttribute('position', new THREE.BufferAttribute(floorPositions, 3));
  floorGeom.computeVertexNormals();
  const floor = new THREE.Mesh(
    floorGeom,
    new THREE.MeshStandardMaterial({ color: COLORS.floor, side: THREE.DoubleSide })
  );
  scene.add(floor);

  // Walls
  scene.add(
    wallQuad(-halfW, 0, ROOF_FRONT_HEIGHT, -halfW, backChamferZ, ROOF_BACK_HEIGHT, COLORS.wall)
  );
  scene.add(wallQuad(halfW, 0, ROOF_FRONT_HEIGHT, halfW, -HALL_LENGTH, ROOF_BACK_HEIGHT, COLORS.wall));
  scene.add(
    wallQuad(
      -halfW,
      backChamferZ,
      ROOF_BACK_HEIGHT,
      -halfW + CHAMFER,
      -HALL_LENGTH,
      ROOF_BACK_HEIGHT,
      COLORS.wall
    )
  );
  scene.add(
    wallQuad(-halfW + CHAMFER, -HALL_LENGTH, ROOF_BACK_HEIGHT, halfW, -HALL_LENGTH, ROOF_BACK_HEIGHT, COLORS.wall)
  );

  // Roof
  scene.add(roofPlane());

  // Washroom block (solid mass along the left/entry wall)
  scene.add(
    box(
      -halfW + WASHROOM_DEPTH / 2,
      1.4,
      -1 - WASHROOM_LENGTH / 2,
      WASHROOM_DEPTH,
      2.8,
      WASHROOM_LENGTH,
      COLORS.washroom
    )
  );

  // Mezzanine slab + front rail
  const mezzX0 = -halfW + WASHROOM_DEPTH + 0.4;
  const mezzX1 = halfW - 0.5;
  const mezzZ0 = -0.3;
  const mezzZ1 = -7;
  scene.add(
    box(
      (mezzX0 + mezzX1) / 2,
      MEZZANINE_Y - 0.1,
      (mezzZ0 + mezzZ1) / 2,
      mezzX1 - mezzX0,
      0.2,
      mezzZ0 - mezzZ1,
      COLORS.mezzanine
    )
  );
  scene.add(
    box((mezzX0 + mezzX1) / 2, MEZZANINE_Y + 0.35, mezzZ1, mezzX1 - mezzX0, 0.7, 0.08, COLORS.rail)
  );

  addFurnitureBlockouts(scene);
}
