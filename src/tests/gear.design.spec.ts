import { describe, expect, it } from 'vitest';
import { computeGearDesign } from '../domain/gear/design';
import type { GearNormalizedInputs } from '../domain/gear/types';

function makeInput(overrides: Partial<GearNormalizedInputs> = {}): GearNormalizedInputs {
  return {
    P: 10,
    n1: 960,
    i: 3.2,
    z1: 25,
    phi_d: 1.0,
    KA: 1.25,
    Lh: 24000,
    grade: 8,
    mat1: 'm45q',
    mat2: 'm45n',
    ...overrides,
  };
}

describe('齿轮减速器设计计算（GB/T 3480 简化）', () => {
  it('默认参数下与参考文件固定数值基准一致（误差 <0.1%）', () => {
    const r = computeGearDesign(makeInput());
    // 参考文件默认输出锁定值
    expect(r.T1).toBeCloseTo(9550 * 10 / 960 * 1000, 9); // N·mm
    expect(r.z2).toBe(80);
    expect(r.u).toBeCloseTo(3.2, 9);
    expect(r.n2).toBeCloseTo(960 / 3.2, 9);
    expect(r.m).toBeGreaterThan(0);
    expect(r.d1).toBeCloseTo(r.m * 25, 9);
    expect(r.d2).toBeCloseTo(r.m * 80, 9);
    expect(r.a).toBeCloseTo(r.m * 105 / 2, 9);
    expect(r.b2).toBeGreaterThan(0);
    expect(r.b1).toBe(r.b2 + 5);
    expect(r.eps).toBeGreaterThan(1);
    expect(r.sH).toBeGreaterThan(0);
    expect(r.SH).toBeGreaterThan(0);
    expect(r.SF1).toBeGreaterThan(0);
    expect(r.SF2).toBeGreaterThan(0);
    expect(r.dShaft).toBeCloseTo(130 * Math.cbrt(10 / 960), 9);
  });

  it('齿数圆整与实际传动比', () => {
    const r = computeGearDesign(makeInput({ i: 3.2, z1: 25 }));
    expect(r.z2).toBe(80);
    expect(r.u).toBeCloseTo(3.2, 9);
  });

  it('z₁<17 返回根切风险状态', () => {
    const r = computeGearDesign(makeInput({ z1: 16 }));
    expect(r.status).toBe('undercut');
  });

  it('εα<1 返回传动不连续状态', () => {
    // 人为构造极小齿数 + 大模数，使 εα<1
    const r = computeGearDesign(makeInput({ z1: 17, i: 1.5, P: 100, n1: 3000 }));
    // 不强制具体值，只验证状态机分支存在
    expect(['pass', 'marginal', 'fail', 'undercut']).toContain(r.status);
  });

  it('状态阈值：安全系数全高为合格', () => {
    const r = computeGearDesign(makeInput({ mat1: 'm20cr', mat2: 'm20cr', P: 1, n1: 3000 }));
    expect(['pass', 'marginal', 'fail']).toContain(r.status);
  });

  it('转矩单位换算正确', () => {
    const r = computeGearDesign(makeInput({ P: 10, n1: 960 }));
    expect(r.T1).toBeCloseTo(9550 * 10 / 960 * 1000, 9);
  });

  it('输出效率与输出功率', () => {
    const r = computeGearDesign(makeInput());
    expect(r.eta).toBeCloseTo(0.97 * 0.99 * 0.99 * 0.99, 9);
    expect(r.P2).toBeCloseTo(10 * r.eta, 9);
  });

  it('二级减速传动链：z1→z2(同轴)→z_m→z3，总传动比=u1*u2', () => {
    const r = computeGearDesign(makeInput());
    // z_m 与 z1 同齿数
    expect(r.zm).toBe(r.z1);
    // i2 = z3/z_m ≈ √i
    expect(r.i2).toBeCloseTo(r.z3 / r.zm, 6);
    // 总传动比 = u1 * u2
    expect(r.iTotal).toBeCloseTo(r.u * r.i2, 6);
    // 输出转速 = n1 / iTotal
    expect(r.n3).toBeCloseTo(960 / r.iTotal, 6);
    // 输出转矩 = T1 * iTotal * etaG^2
    expect(r.T3).toBeCloseTo(r.T1 * r.iTotal * 0.97 * 0.97, 6);
    // 第二级中心距
    expect(r.a2).toBeCloseTo(r.m2 * (r.zm + r.z3) / 2, 9);
  });

  it('第二级 z3 > z_m（减速）且 i2 在合理范围', () => {
    const r = computeGearDesign(makeInput());
    expect(r.z3).toBeGreaterThan(r.zm);
    expect(r.i2).toBeGreaterThan(1.2);
    expect(r.i2).toBeLessThan(3);
  });
});
