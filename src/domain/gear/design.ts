import { clamp, interp, KVCOEF, MATERIALS, stdModule, YFA, YSA } from './data';
import type { GearDesignResult, GearNormalizedInputs } from './types';
import { determineGearStatus } from './strength';

export function computeGearDesign(p: GearNormalizedInputs): GearDesignResult {
  const T1 = 9550 * p.P / p.n1 * 1000;
  const z2 = Math.round(p.z1 * p.i);
  const u = z2 / p.z1;
  const etaG = 0.97;
  const T2 = T1 * u * etaG;
  const n2 = p.n1 / u;
  const m1 = MATERIALS[p.mat1];
  const m2 = MATERIALS[p.mat2];
  const N1 = 60 * p.n1 * p.Lh;
  const N2 = N1 / u;
  const KH1 = clamp(Math.pow(3e7 / N1, 0.057), 0.85, 1.6);
  const KH2 = clamp(Math.pow(3e7 / N2, 0.057), 0.85, 1.6);
  const KF1 = clamp(Math.pow(4e6 / N1, 0.15), 0.85, 1.4);
  const KF2 = clamp(Math.pow(4e6 / N2, 0.15), 0.85, 1.4);
  const sHa1 = KH1 * m1.shlim;
  const sHa2 = KH2 * m2.shlim;
  const sHa = Math.min(sHa1, sHa2);
  const sFa1 = KF1 * m1.sflim / 1.25;
  const sFa2 = KF2 * m2.sflim / 1.25;
  const ZE = 189.8;
  const ZH = 2.495;
  const ZepsD = 0.88;
  const Kt = p.KA * 1.3;
  const coef = Math.cbrt(2 * Math.pow(ZH * ZepsD, 2));
  const d1t = coef * Math.cbrt((Kt * T1 / p.phi_d) * ((u + 1) / u) * Math.pow(ZE / sHa, 2));
  const mCalc = d1t / p.z1;
  const m = stdModule(mCalc);
  const d1 = m * p.z1;
  const d2 = m * z2;
  const a = m * (p.z1 + z2) / 2;
  const b2 = Math.max(Math.round(p.phi_d * d1), Math.round(8 * m));
  const b1 = b2 + (b2 <= 100 ? 5 : 10);
  const da1 = d1 + 2 * m;
  const da2 = d2 + 2 * m;
  const df1 = d1 - 2.5 * m;
  const df2 = d2 - 2.5 * m;
  const v = Math.PI * d1 * p.n1 / 60000;
  const Kv = 1 + (KVCOEF[p.grade] || 0.06) * v;
  const K = p.KA * Kv * 1.0 * 1.10;
  const al = 20 * Math.PI / 180;
  const rb1 = d1 / 2 * Math.cos(al);
  const rb2 = d2 / 2 * Math.cos(al);
  const eps = (Math.sqrt(da1 * da1 / 4 - rb1 * rb1) + Math.sqrt(da2 * da2 / 4 - rb2 * rb2) - a * Math.sin(al)) / (Math.PI * m * Math.cos(al));
  const Ft = 2 * T1 / d1;
  const Zeps = clamp(Math.sqrt((4 - eps) / 3), 0.70, 1.0);
  const sH = ZH * Zeps * ZE * Math.sqrt(2 * K * T1 / (p.phi_d * d1 * d1 * d1) * ((u + 1) / u));
  const YFa1 = interp(YFA, p.z1);
  const YSa1 = interp(YSA, p.z1);
  const YFa2 = interp(YFA, z2);
  const YSa2 = interp(YSA, z2);
  const sF1 = K * Ft / (b1 * m) * YFa1 * YSa1;
  const sF2 = K * Ft * etaG / (b2 * m) * YFa2 * YSa2;
  const SH = sHa / sH;
  const SF1 = sFa1 / sF1;
  const SF2 = sFa2 / sF2;
  const dShaft = 130 * Math.cbrt(p.P / p.n1);
  const L10 = 60 * p.n1 * p.Lh / 1e6;
  const Creq = Ft * 0.55 * Math.cbrt(L10) / 1000;
  const eta = etaG * 0.99 * 0.99 * 0.99;
  const P2 = p.P * eta;
  const T2out = 9550 * P2 / n2;

  // ===== 第二级（中间轴小齿轮 z_m → 输出大齿轮 z3）=====
  // 传动链：z1(输入,小) → z2(中间轴大) → 同轴 z_m(中间轴小) → z3(输出大)
  // 第一级传动比 u1 = z2/z1 = u（已由用户给定 i）
  // 第二级传动比 u2 取总传动比开方，使两级均分负载
  const u2 = Math.sqrt(p.i);
  // 中间轴小齿轮齿数 z_m 取与第一级小齿轮相同量级，避免与 z2 干涉
  const zm = p.z1;
  const z3 = Math.round(zm * u2);
  // 第二级模数同 m（教学简化，不单独再选型）
  const mM2 = m;
  const dMid = mM2 * zm;
  const d3 = mM2 * z3;
  const a2 = mM2 * (zm + z3) / 2;
  const bMid = b1;
  const b3 = b2;
  const i2 = z3 / zm;
  const iTotal = u * i2;
  const n3 = p.n1 / iTotal;
  // 输出转矩：经第一级效率 etaG 和第二级效率 etaG（同轴轴承损耗已计入 eta）
  const T3 = T1 * iTotal * etaG * etaG;

  const status = determineGearStatus({ SH, SF1, SF2, eps, z1: p.z1 });

  return {
    T1, z1: p.z1, z2, u, etaG, T2, n2, N1, N2, KH1, KH2, KF1, KF2,
    sHa1, sHa2, sHa, sFa1, sFa2, d1t, mCalc, m, d1, d2, a, b1, b2,
    da1, da2, df1, df2, v, Kv, K, rb1, rb2, eps, Ft, Zeps,
    sH, sF1, sF2, SH, SF1, SF2, dShaft, Creq, eta, P2, T2out,
    YFa1, YSa1, YFa2, YSa2,
    zm, z3, i2, iTotal, m2: mM2, dMid, d3, a2, bMid, b3, n3, T3,
    status,
  };
}
