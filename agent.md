# AGENTS.md

> 本文件是 AI 编码助手开发「二级圆柱齿轮减速器 3D 设计仿真平台」的唯一项目规范。开发前必须通读；任何实现与本文冲突时，以本文为准。若需变更核心公式、判定规则或目录结构，必须先修改本文件并说明理由。

---

## 1. 项目定位

**系统名称**：二级圆柱齿轮减速器参数化设计与 3D 可视化平台

**一句话描述**：面向《机械设计基础》课程的纯前端平台，输入工况/齿轮/材料参数，实时完成 GB/T 3480 简化设计与强度校核，并用 Three.js 整机 3D 装配、半剖视动力流、爆炸视图与辊道输送机工业应用场景展示结构、运动与落地应用。

**必须明确的边界**：

- 本系统是**教学简化模型**（GB/T 3480 简化公式），不是有限元/精确仿真软件。
- 不得宣称“应力云图”“精确仿真”“有限元结果”。
- 3D 为结构与运动示意，非 CAD 精确工程图。
- 现有平键连接校核模块作为“轴-毂-键连接校核”子模块，不改变齿轮主链路状态。

---

## 2. 技术栈与约束

| 项 | 规定 |
|---|---|
| 框架 | Vue3 + Vite，使用 `<script setup lang="ts">` |
| 语言 | TypeScript strict，禁止 `any` 滥用；领域层必须强类型 |
| 3D | Three.js（渐开线齿廓 ExtrudeGeometry、OrbitControls） |
| 状态 | Vue `reactive` / `computed` / composable，不引入 Pinia |
| 测试 | Vitest，领域层必须有单元测试 |
| 样式 | 原生 CSS，工程风 |
| 部署 | 纯静态，无后端、无运行时网络请求 |

**禁止**：

- 引入后端服务、数据库、云函数；
- 在计算层依赖 Vue 响应式、DOM 或 Three.js；
- 用 `eval`、动态公式字符串求值；
- 在组件或 3D 场景中直接写业务计算逻辑；
- 整 Scene 销毁重建式刷新（只重建变化的 mesh/geometry）。

---

## 3. 目录结构（必须遵守）

```text
src/
  domain/
    gear/
      types.ts            # 齿轮输入/结果类型
      data.ts             # 标准模数、材料、齿形系数表
      design.ts           # 设计计算纯函数（GB/T 3480 简化）
      validation.ts       # 齿轮输入校验
      strength.ts         # 强度状态判定与文案映射
    assembly/
      process.ts          # 装配流水线节拍/状态机纯函数
    calculation.ts        # 平键子模块（保留）
    doubleKey.ts          # 平键子模块（保留）
    report.ts             # 报告生成（按减速器适配）
    ...                   # 其余平键领域文件（保留）
  composables/
    useGearDesign.ts      # 齿轮设计状态聚合
    useKeySimulation.ts   # 平键子模块（保留）
  components/
    gear/
      GearParamPanel.vue
      GearKpiBar.vue
      GearCalcSteps.vue
      GearCheckPanel.vue
      GearSensitivity.vue
      GearboxCanvas3D.vue
      KeyConnectionTab.vue   # 平键子模块挂载
    ...                   # 平键组件（保留）
  visualization/
    three/
      gearGeometry.ts     # 渐开线齿廓 Shape → ExtrudeGeometry
      GearboxScene.ts     # 整机装配场景
      AssemblyLine.ts     # 装配流水线数字孪生
    layers/               # 平键 Konva 图层（保留）
  tests/
    gear.design.spec.ts
    gear.validation.spec.ts
    assembly.process.spec.ts
    ...                   # 平键测试（保留）
```

新增文件必须归入上述层级；不得在组件内实现领域公式。

---

## 4. 齿轮计算规则（最高优先级）

### 4.1 输入类型

```ts
type GearMaterialKey = 'm45n' | 'm45q' | 'm40cr' | 'm40crs' | 'm20cr';

interface GearRawInputs {
  P: string;        // kW
  n1: string;       // r/min
  i: string;        // 名义传动比
  z1: string;       // 小齿轮齿数
  phi_d: string;    // 齿宽系数
  KA: string;       // 使用系数
  Lh: string;       // 工作寿命 h
  grade: 6 | 7 | 8 | 9;
  mat1: GearMaterialKey;
  mat2: GearMaterialKey;
}

interface GearNormalizedInputs {
  P: number; n1: number; i: number; z1: number;
  phi_d: number; KA: number; Lh: number;
  grade: number; mat1: GearMaterialKey; mat2: GearMaterialKey;
}
```

### 4.2 计算规则（GB/T 3480 简化）

```text
T₁ = 9550·P/n₁ · 1000        // N·mm
z₂ = round(z₁·i)，u = z₂/z₁
ηG = 0.97，T₂ = T₁·u·ηG，n₂ = n₁/u
N₁ = 60·n₁·Lh，N₂ = N₁/u
KHN₁ = clamp((3e7/N₁)^0.057, 0.85, 1.6)
KHN₂ = clamp((3e7/N₂)^0.057, 0.85, 1.6)
KFN₁ = clamp((4e6/N₁)^0.15, 0.85, 1.4)
KFN₂ = clamp((4e6/N₂)^0.15, 0.85, 1.4)
[σH] = min(KHN₁·σHlim₁, KHN₂·σHlim₂)
[σF]₁ = KFN₁·σFlim₁/1.25，[σF]₂ = KFN₂·σFlim₂/1.25
ZE = 189.8，ZH = 2.495，ZεD = 0.88，Kₜ = KA·1.3
d₁ₜ = ∛[2(ZH·ZεD)²·(KₜT₁/φd)·((u+1)/u)·(ZE/[σH])²]
m = 标准模数(d₁ₜ/z₁)
d₁ = m·z₁，d₂ = m·z₂，a = m(z₁+z₂)/2
b₂ = max(round(φd·d₁), round(8m))，b₁ = b₂ + (b₂≤100 ? 5 : 10)
da₁ = d₁+2m，df₁ = d₁−2.5m
v = π·d₁·n₁/60000
Kv = 1 + KV(grade)·v，K = KA·Kv·1.0·1.10
α = 20°，rb₁ = d₁/2·cosα，rb₂ = d₂/2·cosα
εα = [√(da₁²/4−rb₁²)+√(da₂²/4−rb₂²)−a·sinα]/(π·m·cosα)
Ft = 2T₁/d₁
Zε = clamp(√((4−εα)/3), 0.70, 1.0)
σH = ZH·Zε·ZE·√[2K·T₁/(φd·d₁³)·(u+1)/u]
YFa₁ = interp(YFA, z₁)，YSa₁ = interp(YSA, z₁)
YFa₂ = interp(YFA, z₂)，YSa₂ = interp(YSA, z₂)
σF₁ = K·Ft/(b₁·m)·YFa₁·YSa₁
σF₂ = K·Ft·ηG/(b₂·m)·YFa₂·YSa₂
SH = [σH]/σH，SF₁ = [σF]₁/σF₁，SF₂ = [σF]₂/σF₂
d轴 = 130·∛(P/n₁)
η = ηG·0.99·0.99·0.99
P₂ = P·η，T₂out = 9550·P₂/n₂
```

### 4.3 强度状态

| 条件 | status | 文案 |
|---|---|---|
| SH≥1.2 且 SF₁≥1.5 且 SF₂≥1.5 | `pass` | 强度满足，裕量充足 |
| SH≥1.0 且 SF₁≥1.25 且 SF₂≥1.25 | `marginal` | 强度满足最低要求，裕量偏小 |
| 任一不满足 | `fail` | 强度不足，存在失效风险 |
| εα<1 | `discontinuous` | 传动不连续，需修正 |
| z₁<17 | `undercut` | 根切风险，建议 z₁≥17 |

**强制要求**：颜色只能辅助，必须同时输出数值、图标、中文结论。任何情况下不得显示 `NaN`、`Infinity`、`undefined`。

---

## 5. 3D 场景约束

- 几何只消费领域结果（d₁/d₂/m/a/b/z₁/z₂），不计算力学量。
- 参数变化时 `dispose()` 旧 geometry/material，重建 mesh，不重建整个 Scene。
- rAF 动画循环中只更新旋转角与传送带位置，不重复创建对象。
- OrbitControls 只改变视角，不改变工程参数。
- devicePixelRatio 适配。

---

## 6. 装配流水线（assembly/process.ts）

- 7 个工位：上料、齿轮装配、轴系装配、箱体合盖、跑合试验、喷漆、检测出厂。
- 工位节拍由模数/齿数/齿宽估算（复杂度越高，节拍越长）。
- 状态机：running / waiting / fault。
- 输出：在制数量、预计完成时间、工位利用率。
- 纯函数，无 Vue/Three 依赖。

---

## 7. 平键子模块

- 现有 `calculation.ts`、`doubleKey.ts`、`useKeySimulation.ts`、Konva 图层保持原样。
- 通过 `KeyConnectionTab.vue` 挂载，预填减速器 `d轴`、`T₁/T₂`。
- 平键校核结论独立，不改变齿轮主链路状态。

---

## 8. 测试要求

- `gear.design.spec.ts`：默认参数固定数值基准（d₁、σH、SH、u、εα 等锁定参考文件值）。
- `gear.validation.spec.ts`：P≤0、n₁≤0、i 越界、z₁<17 警告、枚举非法。
- `assembly.process.spec.ts`：节拍计算、状态机、在制品统计。
- 平键既有测试全部保持通过。

---

## 9. 验收标准

1. 默认参数下齿轮计算结果与参考文件（齿轮.html）数值误差 <0.1%。
2. 非法输入不产生 `NaN/Infinity/undefined`，有字段级提示。
3. Three.js 整机渲染、齿轮按 u 联动旋转、OrbitControls 缩放旋转。
4. 装配流水线自动运行、工位状态灯正确、在制模型尺寸联动当前设计参数。
5. 六标签页切换无报错。
6. 纯静态构建可部署，线上可访问。
7. 单元测试全部通过。
