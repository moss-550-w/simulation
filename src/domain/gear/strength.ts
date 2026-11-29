import type { GearCheckStatus } from './types';

export interface GearStatusInput {
  SH: number;
  SF1: number;
  SF2: number;
  eps: number;
  z1: number;
}

export function determineGearStatus({ SH, SF1, SF2, eps, z1 }: GearStatusInput): GearCheckStatus {
  if (eps < 1) return 'discontinuous';
  if (z1 < 17) return 'undercut';
  if (SH >= 1.2 && SF1 >= 1.5 && SF2 >= 1.5) return 'pass';
  if (SH >= 1.0 && SF1 >= 1.25 && SF2 >= 1.25) return 'marginal';
  return 'fail';
}

export const GEAR_STATUS_META: Record<GearCheckStatus, { label: string; color: string; conclusion: string }> = {
  pass: { label: '合格', color: '#16a34a', conclusion: '强度满足，裕量充足' },
  marginal: { label: '勉强', color: '#d97706', conclusion: '强度满足最低要求，裕量偏小' },
  fail: { label: '不合格', color: '#dc2626', conclusion: '强度不足，存在失效风险' },
  discontinuous: { label: '传动不连续', color: '#dc2626', conclusion: '重合度 εα<1，需修正' },
  undercut: { label: '根切风险', color: '#d97706', conclusion: 'z₁<17，建议增加齿数' },
  invalid: { label: '参数无效', color: '#64748b', conclusion: '请检查输入参数' },
};
