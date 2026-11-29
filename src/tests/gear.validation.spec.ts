import { describe, expect, it } from 'vitest';
import { hasGearValidationErrors, validateGearInputs } from '../domain/gear/validation';
import type { GearRawInputs } from '../domain/gear/types';

function validRaw(): GearRawInputs {
  return {
    P: '10',
    n1: '960',
    i: '3.2',
    z1: '25',
    phi_d: '1.0',
    KA: '1.25',
    Lh: '24000',
    grade: 8,
    mat1: 'm45q',
    mat2: 'm45n',
  };
}

describe('齿轮减速器输入校验', () => {
  it('接受合法输入', () => {
    expect(validateGearInputs(validRaw())).toEqual({});
  });

  it.each(['P', 'n1', 'i', 'z1', 'phi_d', 'KA', 'Lh'] as const)(
    '必填字段 %s 为空时返回错误',
    (field) => {
      const errors = validateGearInputs({ ...validRaw(), [field]: '' });
      expect(errors[field]).toBeTruthy();
    },
  );

  it.each([
    { field: 'P' as const, value: '0' },
    { field: 'P' as const, value: '101' },
    { field: 'n1' as const, value: '50' },
    { field: 'n1' as const, value: '4000' },
    { field: 'i' as const, value: '1' },
    { field: 'i' as const, value: '7' },
    { field: 'z1' as const, value: '10' },
    { field: 'z1' as const, value: '60' },
    { field: 'phi_d' as const, value: '0.3' },
    { field: 'phi_d' as const, value: '1.5' },
    { field: 'KA' as const, value: '0.9' },
    { field: 'KA' as const, value: '2.1' },
    { field: 'Lh' as const, value: '500' },
    { field: 'Lh' as const, value: '200000' },
  ])('拦截越界值 $field=$value', ({ field, value }) => {
    expect(validateGearInputs({ ...validRaw(), [field]: value })[field]).toBeTruthy();
  });

  it('拦截非数字字符串', () => {
    expect(validateGearInputs({ ...validRaw(), P: 'abc' }).P).toBeTruthy();
    expect(validateGearInputs({ ...validRaw(), n1: 'NaN' }).n1).toBeTruthy();
    expect(validateGearInputs({ ...validRaw(), i: 'Infinity' }).i).toBeTruthy();
  });

  it('错误集合可统一判断', () => {
    expect(hasGearValidationErrors({})).toBe(false);
    expect(hasGearValidationErrors(validateGearInputs({ ...validRaw(), P: '' }))).toBe(true);
  });
});
