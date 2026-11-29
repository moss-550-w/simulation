import type { GearRawInputs, GearValidationErrors } from './types';

const FIELD_LABELS: Record<keyof GearValidationErrors, string> = {
  P: '输入功率 P',
  n1: '输入转速 n₁',
  i: '名义传动比 i',
  z1: '小齿轮齿数 z₁',
  phi_d: '齿宽系数 φd',
  KA: '使用系数 KA',
  Lh: '工作寿命 Lh',
};

function parseFiniteNumber(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === '') return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return null;
  return num;
}

export function validateGearInputs(raw: GearRawInputs): GearValidationErrors {
  const errors: GearValidationErrors = {};
  const values: Partial<Record<keyof GearValidationErrors, number>> = {};

  const validate = (field: keyof GearValidationErrors, min: number, max: number): void => {
    const value = parseFiniteNumber(raw[field]);
    if (value === null) {
      errors[field] = `请填写${FIELD_LABELS[field]}`;
      return;
    }
    values[field] = value;
    if (value < min || value > max) {
      errors[field] = `${FIELD_LABELS[field]}须在 ${min}–${max} 之间`;
    }
  };

  validate('P', 1, 100);
  validate('n1', 100, 3000);
  validate('i', 1.5, 6);
  validate('z1', 14, 50);
  validate('phi_d', 0.4, 1.4);
  validate('KA', 1.0, 2.0);
  validate('Lh', 1000, 100000);

  return errors;
}

export function hasGearValidationErrors(errors: GearValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}
