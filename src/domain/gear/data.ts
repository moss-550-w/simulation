import type { GearMaterial, GearMaterialKey, GearGrade } from './types';

export const MODULES = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25];

export const MATERIALS: Record<GearMaterialKey, GearMaterial> = {
  m45n: { name: '45钢 正火', shlim: 550, sflim: 190, desc: 'HB170~210' },
  m45q: { name: '45钢 调质', shlim: 580, sflim: 210, desc: 'HB220~250' },
  m40cr: { name: '40Cr 调质', shlim: 700, sflim: 240, desc: 'HB241~286' },
  m40crs: { name: '40Cr 表面淬火', shlim: 1000, sflim: 280, desc: 'HRC48~55' },
  m20cr: { name: '20CrMnTi 渗碳淬火', shlim: 1100, sflim: 310, desc: 'HRC58~62' },
};

export const YFA: [number, number][] = [
  [12, 3.34], [14, 3.22], [16, 3.08], [17, 2.97], [18, 2.91], [20, 2.80],
  [22, 2.72], [25, 2.62], [28, 2.55], [30, 2.52], [40, 2.40], [50, 2.32],
  [80, 2.22], [100, 2.18], [200, 2.10],
];

export const YSA: [number, number][] = [
  [12, 1.40], [14, 1.45], [16, 1.48], [17, 1.52], [18, 1.53], [20, 1.55],
  [22, 1.57], [25, 1.59], [28, 1.61], [30, 1.63], [40, 1.67], [50, 1.70],
  [80, 1.77], [100, 1.79], [200, 1.85],
];

export const KVCOEF: Record<GearGrade, number> = {
  6: 0.02,
  7: 0.035,
  8: 0.06,
  9: 0.10,
};

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function interp(tab: [number, number][], x: number): number {
  if (x <= tab[0][0]) return tab[0][1];
  if (x >= tab[tab.length - 1][0]) return tab[tab.length - 1][1];
  for (let i = 0; i < tab.length - 1; i++) {
    const [a, fa] = tab[i];
    const [b, fb] = tab[i + 1];
    if (x <= b) return fa + (fb - fa) * (x - a) / (b - a);
  }
  return tab[tab.length - 1][1];
}

export function stdModule(m: number): number {
  for (const s of MODULES) {
    if (m <= s) return s;
  }
  return Math.ceil(m);
}
