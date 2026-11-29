import { computed, reactive, ref, watch } from 'vue';
import { computeGearDesign } from '../domain/gear/design';
import { hasGearValidationErrors, validateGearInputs } from '../domain/gear/validation';
import { GEAR_STATUS_META } from '../domain/gear/strength';
import type { GearDesignResult, GearNormalizedInputs, GearRawInputs, GearValidationErrors } from '../domain/gear/types';

const DEFAULT_RAW: GearRawInputs = {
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

function parseNumber(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

function normalizeInputs(raw: GearRawInputs): GearNormalizedInputs {
  return {
    P: parseNumber(raw.P),
    n1: parseNumber(raw.n1),
    i: parseNumber(raw.i),
    z1: parseNumber(raw.z1),
    phi_d: parseNumber(raw.phi_d),
    KA: parseNumber(raw.KA),
    Lh: parseNumber(raw.Lh),
    grade: raw.grade,
    mat1: raw.mat1,
    mat2: raw.mat2,
  };
}

export function useGearDesign() {
  const rawInputs = reactive<GearRawInputs>({ ...DEFAULT_RAW });
  const validationErrors = ref<GearValidationErrors>({});
  const lastValidInputs = ref<GearNormalizedInputs | null>(null);
  const lastValidResult = ref<GearDesignResult | null>(null);

  const normalizedInputs = computed<GearNormalizedInputs | null>(() => {
    const errors = validateGearInputs(rawInputs);
    validationErrors.value = errors;
    if (hasGearValidationErrors(errors)) return null;
    return normalizeInputs(rawInputs);
  });

  const calculatedResult = computed<GearDesignResult | null>(() => {
    if (!normalizedInputs.value) return null;
    return computeGearDesign(normalizedInputs.value);
  });

  watch(calculatedResult, (result) => {
    if (result && normalizedInputs.value) {
      lastValidInputs.value = normalizedInputs.value;
      lastValidResult.value = result;
    }
  }, { immediate: true });

  const displayResult = computed<GearDesignResult | null>(() => {
    if (calculatedResult.value) return calculatedResult.value;
    return lastValidResult.value;
  });

  const displayInputs = computed<GearNormalizedInputs | null>(() => {
    if (normalizedInputs.value) return normalizedInputs.value;
    return lastValidInputs.value;
  });

  const status = computed(() => {
    if (calculatedResult.value) return calculatedResult.value.status;
    if (lastValidResult.value) return lastValidResult.value.status;
    return 'invalid' as const;
  });

  const statusMeta = computed(() => GEAR_STATUS_META[status.value]);

  function updateNumericField(field: string, value: string): void {
    const key = field as keyof GearRawInputs;
    if (key === 'grade' || key === 'mat1' || key === 'mat2') return;
    (rawInputs as unknown as Record<string, string>)[key] = value;
  }

  function setGrade(grade: GearRawInputs['grade']): void {
    rawInputs.grade = grade;
  }

  function setMaterial(which: 'mat1' | 'mat2', key: GearRawInputs['mat1']): void {
    rawInputs[which] = key;
  }

  function loadRawInputs(inputs: GearRawInputs): void {
    Object.assign(rawInputs, inputs);
  }

  return {
    rawInputs,
    validationErrors,
    normalizedInputs,
    calculatedResult,
    displayResult,
    displayInputs,
    status,
    statusMeta,
    updateNumericField,
    setGrade,
    setMaterial,
    loadRawInputs,
  };
}
