import * as THREE from 'three';

function invA(a: number): number {
  return Math.tan(a) - a;
}

export interface GearGeometryParams {
  teeth: number;
  module: number;
  faceWidth: number;
  /** 轮毂内孔直径（轴穿过处）；不传则无孔 */
  boreDiameter?: number;
}

export function createGearGeometry({ teeth, module, faceWidth, boreDiameter }: GearGeometryParams): THREE.ExtrudeGeometry {
  const al = 20 * Math.PI / 180;
  const r = module * teeth / 2;
  const rb = r * Math.cos(al);
  const ra = r + module;
  const rf = Math.max(r - 1.25 * module, 0.12 * module);
  const iv = invA(al);
  const half = Math.PI / (2 * teeth);
  const rootH = half + iv;
  const tipH = Math.max(half + iv - invA(Math.acos(Math.min(1, rb / ra))), 0.012);

  const shape = new THREE.Shape();
  const pts: Array<[number, number]> = [];

  for (let k = 0; k < teeth; k++) {
    const base = k * 2 * Math.PI / teeth;
    const P = (rr: number, ang: number): [number, number] => [
      rr * Math.cos(base + ang),
      rr * Math.sin(base + ang),
    ];

    let p = P(rf, -rootH);
    pts.push(p);
    for (let i = 1; i <= 8; i++) {
      const rr = rf + (ra - rf) * i / 8;
      const ang = rr <= rb ? -rootH : -(half + iv - invA(Math.acos(rb / rr)));
      pts.push(P(rr, ang));
    }
    for (let i = 1; i <= 5; i++) {
      const ang = -tipH + 2 * tipH * i / 5;
      pts.push(P(ra, ang));
    }
    for (let i = 1; i <= 8; i++) {
      const rr = ra - (ra - rf) * i / 8;
      const ang = rr <= rb ? rootH : (half + iv - invA(Math.acos(rb / rr)));
      pts.push(P(rr, ang));
    }
    const endA = 2 * Math.PI / teeth - rootH;
    for (let i = 1; i <= 4; i++) {
      const ang = rootH + (endA - rootH) * i / 4;
      pts.push(P(rf, ang));
    }
  }

  shape.setFromPoints(pts.map(([x, y]) => new THREE.Vector2(x, y)));

  // 轮毂内孔：用 Path 挖空，使轴能从齿轮中心穿过
  if (boreDiameter && boreDiameter > 0) {
    const boreR = boreDiameter / 2;
    const hole = new THREE.Path();
    hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  return new THREE.ExtrudeGeometry(shape, {
    depth: faceWidth,
    bevelEnabled: false,
    steps: 1,
  });
}

export function createShaftGeometry(diameter: number, length: number): THREE.CylinderGeometry {
  return new THREE.CylinderGeometry(diameter / 2, diameter / 2, length, 24);
}

export function createBearingGeometry(outerD: number, innerD: number, _width: number): THREE.TorusGeometry {
  return new THREE.TorusGeometry((outerD + innerD) / 4, (outerD - innerD) / 4, 12, 32);
}

export function createHousingGeometry(width: number, height: number, depth: number): THREE.BoxGeometry {
  return new THREE.BoxGeometry(width, height, depth);
}
// width 参数用于保持接口一致性，实际由 BoxGeometry 内部使用
