# 单级直齿圆柱齿轮减速器 3D 平台改写实施计划

## 1. 已确认的用户决策

1. **平键模块去留**：保留为减速器子模块。齿轮减速器为主体，现有平键校核作为“轴-毂-键连接校核”标签页嵌入减速器设计链路（复用现有 `useKeySimulation` 与全部领域代码，不重写）。
2. **3D 范围**：Three.js 整机装配 + **3D 装配流水线数字孪生**。建立 3D 减速器整机：大小齿轮渐开线齿廓（拉伸实体）、两根轴、轴承、箱体外壳，OrbitControls 旋转/缩放，齿轮按实际传动比联动旋转，参数实时驱动几何。同时新增一条横向装配传送带：多台减速器模型沿传送带依次经过 **上料 → 齿轮装配 → 轴系装配 → 箱体合盖 → 跑合试验 → 喷漆 → 检测出厂** 工位，工位有动画与状态灯，工位可点击查看工艺说明；传送带速度可调、可暂停/复位；产线上装配的减速器使用**当前参数化设计**的几何（d₁/a/模数），实现“设计即产品”联动。
3. **工程形态**：保留现有 Vue3 + Vite + TypeScript strict 工程，集成 Three.js；现有 Vitest、类型检查、构建、GitHub Pages 工作流与 README 在线地址保持不变。

## 2. 仓库调研结论

- 参考文件 `齿轮.html`（5.7MB 单文件）实现：参数滑块（P/n₁/i/z₁/φd/KA/Lh/精度/材料）、GB/T 3480 简化计算引擎 `computeDesign(p)`、12 步设计过程、SH/SF 安全系数仪表、σH-d₁ 敏感性曲线、2D Canvas 渐开线啮合动画（`gearPath` 逐点生成渐开线齿廓）。
- 该参考为 **2D Canvas**，无 Three.js/3D 内容；力学公式（转矩、模数标准化、接触/弯曲应力、寿命系数）可整体移植为 TypeScript 纯函数。
- 现有工程约束（`agent.md`）：公式只允许位于 `domain/`；组件只消费结果；strict TS；Vitest 领域测试；纯静态部署；`base: './'` 已配置兼容 GitHub Pages。
- 现有平键链路（domain/composables/components）保持原样，作为子模块挂载；`index.html` 当前标题为平键，需改写为减速器平台。

## 3. 目标产品边界

系统名称：**单级直齿圆柱齿轮减速器参数化设计与 3D 可视化平台**（仍属《机械设计基础》课程教学工具）。

- 明确为**教学简化模型**（GB/T 3480 简化公式），不宣称有限元、精确仿真或应力云图；3D 为结构与运动示意，非 CAD 精确工程图。
- 标签页结构：传动仿真（3D 整机） / **装配流水线（3D 数字孪生）** / 设计计算 / 强度校核 / 参数分析 / 键连接校核（平键子模块）。
- 3D 场景为两个并列视图（整机装配视图 + 流水线视图），共享同一 Three.js 渲染器与相机；整机视图聚焦单台运行状态，流水线视图聚焦产线节拍与工艺。

## 4. 文件与模块

### 4.1 文档改写（先做，作为新规范）

- `design.md`：整体改写为减速器平台设计——系统定位、参数体系（工况/齿轮/材料）、GB/T 3480 简化计算模型、3D 整机可视化规范、五标签页布局、验收标准；保留“解析/简化模型非有限元”边界声明。
- `agent.md`：改写为最高实施规范——新目录结构（新增 `domain/gear/`、`visualization/three/`）、齿轮计算规则与状态阈值、3D 场景约束（几何只消费领域结果、dispose 防 GPU 泄漏）、平键子模块挂载规则、测试与验收要求；平键原规则作为子模块附录保留。
- `plan.md`：按本计划重写里程碑（见第 6 节）。

### 4.2 新增领域层（全部为纯函数，无 Vue/DOM/Three 依赖）

- `src/domain/gear/types.ts`：`GearRawInputs`、`GearNormalizedInputs`、`GearDesignResult`（含 T₁/z₂/u/d₁/d₂/m/a/b/σH/SH/SF₁/SF₂/εα/dShaft 等）、`GearCheckStatus`。
- `src/domain/gear/data.ts`：标准模数表、材料表（σHlim/σFlim）、齿形系数 YFA/YSA 插值表、动载系数 Kv 表、模数标准化函数。
- `src/domain/gear/design.ts`：移植 `computeDesign(p)` 为纯函数——T₁、z₂ 圆整、实际传动比 u、寿命系数 KHN/KFN、许用应力、d₁ₜ 设计、模数取标准值、d₁/d₂/a/b/齿宽、圆周速度 v、K、重合度 εα、σH/σF₁/σF₂、SH/SF₁/SF₂、轴径估算、输出效率。
- `src/domain/gear/validation.ts`：P>0、n₁>0、i∈[1.5,6]、z₁≥17（根切警告不阻断）、φd/KA/Lh/精度/材料枚举校验，字段级错误。
- `src/domain/gear/strength.ts`：状态判定（SH≥1.2 合格 / ≥1.0 勉强 / <1.0 不合格；SF₁/SF₂ ≥1.5 合格 / ≥1.25 勉强；εα<1 传动不连续），与平键 `STATUS_META` 同风格的集中文案/颜色映射。

### 4.3 状态与组件

- `src/composables/useGearDesign.ts`：聚合 gear rawInputs → validation → normalize → computeGearDesign → 派生结果/状态/趋势（σH 随 P、d₁ 随 φd 等采样，复用 design 纯函数）；非法输入保留上次有效结果（沿用平键已验证的 raw/validated/lastValid 模式）。
- `src/components/gear/GearParamPanel.vue`：工况/齿轮/材料三组滑块与下拉（移植参考 `PARAMS` 结构）。
- `src/components/gear/GearKpiBar.vue`：d₁/d₂/a/m/u/n₂/T₁/η 摘要卡。
- `src/components/gear/GearCalcSteps.vue`：12 步数值代入过程（移植参考 `renderCalc`，改为 Vue 模板，不复制公式）。
- `src/components/gear/GearCheckPanel.vue`：SH/SF/εα 仪表条与合格/勉强/不合格结论。
- `src/components/gear/GearSensitivity.vue`：σH-d₁ 敏感性图（复用现有 TrendChart 的 SVG 思路，新组件不依赖 Konva）。

### 4.4 Three.js 3D 整机与装配流水线（新）

- 依赖：`three`（npm 包自带类型声明，无需 @types/three）。
- `src/visualization/three/gearGeometry.ts`：将参考 `gearPath` 渐开线逐点算法移植为 Three `Shape`（齿槽左右渐开线 + 齿顶圆弧 + 齿根圆角简化），`ExtrudeGeometry` 按齿宽拉伸；输出小齿轮/大齿轮两个 `BufferGeometry`。
- `src/visualization/three/GearboxScene.ts`：类封装——Scene/PerspectiveCamera/WebGLRenderer（devicePixelRatio 适配）、灯光与网格地面；整机装配：小齿轮+高速轴+轴承（小圆柱/圆环组合）、大齿轮+低速轴+轴承、半透明箱体外壳（BoxGeometry + 半透明材质）、中心距 a 按领域结果布置；OrbitControls；rAF 动画循环中按 u 反向联动旋转两齿轮（小齿轮转 θ，大齿轮转 -θ/u）；结构参数变化时 dispose 旧 mesh/geometry 并重建，只在 rAF 中更新旋转。
- `src/visualization/three/AssemblyLine.ts`：3D 装配流水线数字孪生——横向传送带（BoxGeometry 分段或平面）、7 个工位节点（上料/齿轮装配/轴系装配/箱体合盖/跑合试验/喷漆/检测出厂），每个工位有状态灯（Emissive 材质小立方体：绿=运行、黄=等待、红=异常）和工位标牌；N 个在制减速器模型（复用 `gearGeometry` 生成的齿轮+轴+箱体简化体）沿传送带移动，到达工位时播放装配动画（齿轮下落/轴插入/箱体合盖动作），之后进入下一工位；产品模型尺寸与当前设计参数（d₁/d₂/a/b）一致。
- `src/domain/assembly/process.ts`（纯函数）：工位节拍、在制品数量、工序定义、状态机（运行/等待/异常）；根据减速器复杂度（模数/齿数）估算节拍时长，输出产线统计（在制数量、预计完成时间、工位利用率）。
- `src/components/gear/GearboxCanvas3D.vue`：双视图挂载（整机视图 + 流水线视图）与工具条（播放/暂停、转速倍率、产线速度、重置视角、全屏），输入与结果 props 驱动场景；非法输入时显示“参数无效”遮罩并保留上次有效整机/产线。

### 4.5 平键子模块挂载

- `src/App.vue`：改造为五标签页；新建 `src/components/gear/KeyConnectionTab.vue`：用减速器结果（轴径 dShaft、T₁/T₂）作为预填值，嵌入现有 `ParamPanel/MaterialPanel/ResultPanel/FormulaPanel/SimulationCanvas/TeachingPanel` 组合，复用 `useKeySimulation`（在 onMounted 或“以减速器结果填充”按钮中 `loadRawInputs`）。
- 平键现有代码、测试、Konva 约束全部不动。

### 4.6 其他

- `index.html`：标题/描述改为减速器平台。
- `src/App.vue` 顶部品牌区、页脚声明改写；导出（PNG/JSON/报告）按 3D 截图与减速器参数适配（复用报告生成思路，标签页化）。
- `README.md`：功能特性改为减速器平台，平键作为子模块说明；在线地址保持 `https://moss-550-w.github.io/simulation/`。
- `.github/workflows/deploy-pages.yml` 不变。

## 5. 关键数据流

```text
GearRawInputs(字符串/滑块原始值)
  → validateInputs(字段级 errors)
  → 有错误：结果与 3D 场景使用 lastValid，状态 invalid
  → 无错误：normalize(单位/枚举)
  → computeGearDesign(纯函数)
  → GearDesignResult / 状态 / 敏感性采样 / 3D 几何参数
  → GearParamPanel / KPI / 计算过程 / 校核面板 / 3D 整机
```

3D 场景只接收 `d₁/d₂/m/a/b/z₁/z₂` 等几何结果，不计算任何力学量。

## 6. 里程碑（写入新 plan.md）

| 阶段 | 任务 | 完成标志 |
|---|---|---|
| M0 | 改写 design.md / agent.md / plan.md；安装 three；index.html 与品牌区改写 | 新规范生效，工程可启动 |
| M1 | `domain/gear/`：types/data/design/validation/strength + 单元测试 | 默认参数下复现参考文件固定数值（d₁、σH、SH、u 等锁定基准），全部测试通过 |
| M2 | `useGearDesign` + 参数面板 + KPI + 设计计算 12 步 | 无 3D 也可完成参数化设计与校核闭环 |
| M3 | Three.js 整机场景（渐开线齿轮、轴、轴承、箱体、联动旋转、OrbitControls） | 3D 渲染、旋转联动、视角交互、参数驱动重建在浏览器实测通过 |
| M3.5 | 装配流水线数字孪生（传送带、7 工位、状态灯、装配动画、节拍统计） | 产线自动运行、在制品沿工位流转、工位可点击查看工艺、联动当前设计参数 |
| M4 | 强度校核仪表、敏感性分析、平键子模块标签页挂载、报告/导出适配、响应式 | 六标签页可用；平键子模块预填减速器结果并独立校核 |
| M5 | 全量回归、typecheck、build、浏览器验收、GitHub Pages 部署确认 | 测试全绿、构建通过、线上可访问 |

## 7. 依赖与注意事项

- `three` 版本取最新稳定版；导入路径用 `three` 与 `three/examples/jsm/controls/OrbitControls.js`（Vite 原生支持）。
- Vitest 环境保持 `node`：领域纯函数测试不碰 WebGL。
- `base: './'` 已配置，3D 资源全部本地生成，无外部网络请求，符合纯静态约束。
- 3D 重建必须 `geometry.dispose()` + `material.dispose()`，防止参数频繁调整导致 GPU 泄漏。
- 敏感性曲线采样通过重复调用 `computeGearDesign`，不在组件复制公式。
- 平键子模块与减速器工况并存时，不共享响应式状态，仅通过显式 `loadRawInputs` 预填，避免双向污染。

## 8. 验证

- `npm run test:run`：新增 `gear.design.spec.ts`（转矩、z₂ 圆整、模数标准化、接触/弯曲应力、SH/SF 基准值）、`gear.validation.spec.ts`、`assembly.process.spec.ts`（工位节拍、状态机、在制品统计）；平键既有 66 项测试保持全绿。
- `npm run typecheck` 与 `npm run build` 通过。
- 浏览器验收：默认参数 3D 整机渲染、齿轮按 u 联动旋转、OrbitControls 缩放旋转、滑块改变后 d₁/a 驱动整机尺寸更新；装配流水线自动运行、在制品沿工位流转、工位可点击查看工艺说明、产线速度可调、当前设计参数联动到产线产品尺寸；六标签页切换无报错、平键子模块预填并校核、控制台无应用级错误。

## 9. 风险与对策

- **渐开线 ExtrudeGeometry 齿形失真**：逐点移植参考 `gearPath` 采样逻辑，先以默认参数出图截图核对；齿顶/齿根允许教学简化。
- **Three.js 包体积**：仅引入 three 本体，不加载 GLTF 等外部资源；gzip 后体积可接受，GitHub Pages 不限流量。
- **GPU 内存泄漏**：参数重建时统一 dispose；播放/暂停只切换旋转角累加。
- **参考 2D 动画与 3D 定位差异**：3D 整机为结构示意，2D 渐开线啮合动画不移植（避免双实现维护成本）。
- **平键子模块边界混淆**：文档明确平键为“减速器轴-毂-键连接校核”子模块，独立校核结论不改变齿轮主链路状态。
