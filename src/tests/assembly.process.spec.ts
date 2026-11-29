import { describe, expect, it } from 'vitest';
import { computeAssemblyLine } from '../domain/assembly/process';

describe('装配流水线数字孪生', () => {
  it('生成 7 个工位且状态为 running', () => {
    const r = computeAssemblyLine(1);
    expect(r.stations).toHaveLength(7);
    expect(r.stations.every((s) => s.status === 'running')).toBe(true);
  });

  it('复杂度越高节拍越长', () => {
    const low = computeAssemblyLine(0.5);
    const high = computeAssemblyLine(2);
    expect(high.stations[0].cycleTime).toBeGreaterThan(low.stations[0].cycleTime);
  });

  it('在制品数量在合理范围', () => {
    const r = computeAssemblyLine(1);
    expect(r.workInProgress).toBeGreaterThanOrEqual(1);
    expect(r.workInProgress).toBeLessThanOrEqual(7);
  });

  it('预计完成时间为正值', () => {
    const r = computeAssemblyLine(1);
    expect(r.estimatedFinishTime).toBeGreaterThan(0);
  });

  it('工位利用率在 0–1 之间', () => {
    const r = computeAssemblyLine(1);
    Object.values(r.stationUtilization).forEach((v) => {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThanOrEqual(1);
    });
  });
});
