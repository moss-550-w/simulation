export type GearMaterialKey = 'm45n' | 'm45q' | 'm40cr' | 'm40crs' | 'm20cr';

export type GearGrade = 6 | 7 | 8 | 9;

export interface GearRawInputs {
  P: string;
  n1: string;
  i: string;
  z1: string;
  phi_d: string;
  KA: string;
  Lh: string;
  grade: GearGrade;
  mat1: GearMaterialKey;
  mat2: GearMaterialKey;
}

export interface GearNormalizedInputs {
  P: number;
  n1: number;
  i: number;
  z1: number;
  phi_d: number;
  KA: number;
  Lh: number;
  grade: GearGrade;
  mat1: GearMaterialKey;
  mat2: GearMaterialKey;
}

export interface GearMaterial {
  name: string;
  shlim: number;
  sflim: number;
  desc: string;
}

export type GearCheckStatus = 'pass' | 'marginal' | 'fail' | 'discontinuous' | 'undercut' | 'invalid';

export interface GearDesignResult {
  T1: number;
  z1: number;
  z2: number;
  u: number;
  etaG: number;
  T2: number;
  n2: number;
  N1: number;
  N2: number;
  KH1: number;
  KH2: number;
  KF1: number;
  KF2: number;
  sHa1: number;
  sHa2: number;
  sHa: number;
  sFa1: number;
  sFa2: number;
  d1t: number;
  mCalc: number;
  m: number;
  d1: number;
  d2: number;
  a: number;
  b1: number;
  b2: number;
  da1: number;
  da2: number;
  df1: number;
  df2: number;
  v: number;
  Kv: number;
  K: number;
  rb1: number;
  rb2: number;
  eps: number;
  Ft: number;
  Zeps: number;
  sH: number;
  sF1: number;
  sF2: number;
  SH: number;
  SF1: number;
  SF2: number;
  dShaft: number;
  Creq: number;
  eta: number;
  P2: number;
  T2out: number;
  YFa1: number;
  YSa1: number;
  YFa2: number;
  YSa2: number;
  // 第二级（中间轴小齿轮 z_m → 输出大齿轮 z3）
  zm: number;
  z3: number;
  i2: number;
  iTotal: number;
  m2: number;
  dMid: number;
  d3: number;
  a2: number;
  bMid: number;
  b3: number;
  n3: number;
  T3: number;
  status: GearCheckStatus;
}

export interface GearValidationErrors {
  P?: string;
  n1?: string;
  i?: string;
  z1?: string;
  phi_d?: string;
  KA?: string;
  Lh?: string;
}
